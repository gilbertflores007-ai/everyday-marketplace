(() => {
  const sessionKey = "goodday-supabase-session";

  class RestQuery {
    constructor(client, table) {
      this.client = client;
      this.table = table;
      this.method = "GET";
      this.params = new URLSearchParams();
      this.body = undefined;
      this.prefer = "";
      this.singleResult = false;
    }

    select(columns = "*") {
      this.params.set("select", columns);
      return this;
    }

    eq(column, value) {
      this.params.set(column, `eq.${value}`);
      return this;
    }

    order(column, { ascending = true } = {}) {
      this.params.set("order", `${column}.${ascending ? "asc" : "desc"}`);
      return this;
    }

    insert(body) {
      this.method = "POST";
      this.body = body;
      this.prefer = "return=representation";
      return this;
    }

    upsert(body) {
      this.method = "POST";
      this.body = body;
      this.prefer = "resolution=merge-duplicates,return=representation";
      return this;
    }

    delete() {
      this.method = "DELETE";
      return this;
    }

    single() {
      this.singleResult = true;
      return this;
    }

    async execute() {
      const query = this.params.toString();
      const path = `/rest/v1/${encodeURIComponent(this.table)}${query ? `?${query}` : ""}`;
      const result = await this.client.request(path, {
        method: this.method,
        body: this.body,
        prefer: this.prefer,
      });
      if (this.singleResult && Array.isArray(result)) {
        return result.length
          ? { data: result[0], error: null }
          : { data: null, error: { message: "No matching row found" } };
      }
      return { data: result, error: null };
    }

    then(resolve, reject) {
      return this.execute()
        .catch((error) => ({ data: null, error }))
        .then(resolve, reject);
    }
  }

  class GooddaySupabaseClient {
    constructor(url, key) {
      this.url = url.replace(/\/+$/, "");
      this.key = key;
      this.listeners = new Set();
      this.storage = {
        from: (bucket) => ({
          upload: (path, file) => this.uploadStorageObject(bucket, path, file),
          getPublicUrl: (path) => ({
            data: { publicUrl: this.publicStorageUrl(bucket, path) },
          }),
        }),
      };
      this.auth = {
        getSession: () => this.getSession(),
        onAuthStateChange: (callback) => {
          this.listeners.add(callback);
          return {
            data: {
              subscription: {
                unsubscribe: () => this.listeners.delete(callback),
              },
            },
          };
        },
        signInWithPassword: ({ email, password }) => this.signIn(email, password),
        signOut: () => this.signOut(),
      };
    }

    from(table) {
      return new RestQuery(this, table);
    }

    async rpc(functionName, parameters) {
      try {
        const data = await this.request(`/rest/v1/rpc/${encodeURIComponent(functionName)}`, {
          method: "POST",
          body: parameters,
        });
        return { data, error: null };
      } catch (error) {
        return { data: null, error };
      }
    }

    readStoredSession() {
      try {
        const stored = localStorage.getItem(sessionKey);
        return stored ? JSON.parse(stored) : null;
      } catch {
        localStorage.removeItem(sessionKey);
        return null;
      }
    }

    saveSession(session) {
      localStorage.setItem(sessionKey, JSON.stringify(session));
    }

    emitAuthChange(event, session) {
      this.listeners.forEach((callback) => callback(event, session));
    }

    async authRequest(path, body) {
      const response = await fetch(`${this.url}/auth/v1/${path}`, {
        method: "POST",
        headers: {
          apikey: this.key,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const result = await this.parseResponse(response);
      if (!response.ok) throw result;
      return result;
    }

    async signIn(email, password) {
      try {
        const session = await this.authRequest("token?grant_type=password", { email, password });
        session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
        this.saveSession(session);
        this.emitAuthChange("SIGNED_IN", session);
        return { data: { session, user: session.user }, error: null };
      } catch (error) {
        return { data: { session: null, user: null }, error };
      }
    }

    async getSession() {
      let session = this.readStoredSession();
      if (session?.refresh_token && session.expires_at <= Math.floor(Date.now() / 1000) + 30) {
        try {
          session = await this.authRequest("token?grant_type=refresh_token", {
            refresh_token: session.refresh_token,
          });
          session.expires_at = Math.floor(Date.now() / 1000) + session.expires_in;
          this.saveSession(session);
          this.emitAuthChange("TOKEN_REFRESHED", session);
        } catch {
          localStorage.removeItem(sessionKey);
          session = null;
          this.emitAuthChange("SIGNED_OUT", null);
        }
      }
      return { data: { session }, error: null };
    }

    async signOut() {
      const session = this.readStoredSession();
      if (session?.access_token) {
        try {
          await fetch(`${this.url}/auth/v1/logout?scope=local`, {
            method: "POST",
            headers: {
              apikey: this.key,
              Authorization: `Bearer ${session.access_token}`,
            },
          });
        } finally {
          localStorage.removeItem(sessionKey);
          this.emitAuthChange("SIGNED_OUT", null);
        }
      } else {
        localStorage.removeItem(sessionKey);
        this.emitAuthChange("SIGNED_OUT", null);
      }
      return { error: null };
    }

    async parseResponse(response) {
      const text = await response.text();
      if (!text) return null;
      try {
        return JSON.parse(text);
      } catch {
        return { message: text };
      }
    }

    async request(path, { method = "GET", body, prefer = "" } = {}) {
      const { data: { session } } = await this.getSession();
      const headers = {
        apikey: this.key,
        Authorization: `Bearer ${session?.access_token || this.key}`,
      };
      if (body !== undefined) headers["Content-Type"] = "application/json";
      if (prefer) headers.Prefer = prefer;
      const response = await fetch(`${this.url}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const result = await this.parseResponse(response);
      if (!response.ok) throw result;
      return result;
    }

    async uploadStorageObject(bucket, path, file) {
      try {
        const { data: { session } } = await this.getSession();
        const encodedPath = path.split("/").map(encodeURIComponent).join("/");
        const response = await fetch(
          `${this.url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodedPath}`,
          {
            method: "POST",
            headers: {
              apikey: this.key,
              Authorization: `Bearer ${session?.access_token || this.key}`,
              "Content-Type": file.type || "application/octet-stream",
            },
            body: file,
          },
        );
        const result = await this.parseResponse(response);
        if (!response.ok) return { data: null, error: result };
        return { data: result, error: null };
      } catch (error) {
        return { data: null, error };
      }
    }

    publicStorageUrl(bucket, path) {
      const encodedPath = path.split("/").map(encodeURIComponent).join("/");
      return `${this.url}/storage/v1/object/public/${encodeURIComponent(bucket)}/${encodedPath}`;
    }
  }

  window.gooddaySupabase = {
    createClient: (url, key) => new GooddaySupabaseClient(url, key),
  };
})();
