const config = window.GOODDAY_SUPABASE;
let supabase = null;

const authPanel = document.querySelector("#auth-panel");
const adminPanel = document.querySelector("#admin-panel");
const signOutButton = document.querySelector("#sign-out-button");
const authMessage = document.querySelector("#auth-message");
const listingsContainer = document.querySelector("#admin-listings");
const listingDialog = document.querySelector("#listing-dialog");
const listingForm = document.querySelector("#listing-form");
const listingMessage = document.querySelector("#listing-message");

async function loadSession() {
  const { data: { session } } = await supabase.auth.getSession();
  showSession(session);
  supabase.auth.onAuthStateChange((_event, nextSession) => showSession(nextSession));
}

async function initialize() {
  try {
    if (!config?.url || !config?.anonKey) {
      throw new Error("Supabase URL or publishable key is missing from supabase-config.js.");
    }
    if (!window.gooddaySupabase?.createClient) {
      throw new Error("The local Supabase client did not load. Refresh the page and try again.");
    }
    supabase = window.gooddaySupabase.createClient(config.url, config.anonKey);
    await loadSession();
  } catch (error) {
    authPanel.hidden = false;
    authMessage.textContent = error.message;
    document.querySelector("#auth-form button[type=submit]").disabled = true;
  }
}

function showSession(session) {
  authPanel.hidden = Boolean(session);
  adminPanel.hidden = !session;
  signOutButton.hidden = !session;
  if (session) loadListings();
}

async function loadListings() {
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) {
    listingsContainer.textContent = error.message;
    return;
  }
  listingsContainer.innerHTML = data.map((item) => `
    <article class="admin-row">
      <img src="${item.image}" alt="" />
      <div><h3>${item.name}</h3><p>${item.category_label} · ${item.price_label} · ${item.is_active ? "Active" : "Hidden"}</p></div>
      <div class="admin-actions">
        <button class="admin-secondary" type="button" data-edit="${item.id}">Edit</button>
        <button class="admin-danger" type="button" data-delete="${item.id}">Delete</button>
      </div>
    </article>
  `).join("");
}

document.querySelector("#auth-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  authMessage.textContent = "Signing in...";
  const { error } = await supabase.auth.signInWithPassword({
    email: document.querySelector("#auth-email").value,
    password: document.querySelector("#auth-password").value,
  });
  authMessage.textContent = error ? error.message : "";
});

signOutButton.addEventListener("click", () => supabase?.auth.signOut());

document.querySelector("#new-listing-button").addEventListener("click", () => openListing());

function openListing(item = null) {
  listingForm.reset();
  listingMessage.textContent = "";
  document.querySelector("#listing-dialog-title").textContent = item ? "Edit listing" : "Add listing";
  const values = item || {
    id: "", name: "", category: "food", category_label: "", badge: "",
    description: "", price: 0, price_label: "", action: "Order food",
    image: "assets/juniper-table.svg", image_alt: "", rating: 5, reviews: 0,
    sort_order: 0, is_active: true,
  };
  Object.entries(values).forEach(([key, value]) => {
    const field = listingForm.elements[key];
    if (!field) return;
    if (field.type === "checkbox") field.checked = Boolean(value);
    else field.value = value;
  });
  listingDialog.showModal();
}

listingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabase) return;
  const formData = new FormData(listingForm);
  const imageFile = formData.get("image_upload");
  const data = Object.fromEntries(formData);
  delete data.image_upload;
  data.price = Number(data.price);
  data.rating = Number(data.rating);
  data.reviews = Number(data.reviews);
  data.sort_order = Number(data.sort_order);
  data.is_active = listingForm.elements.is_active.checked;
  if (!data.id) data.id = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const submitButton = listingForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  listingMessage.textContent = "Saving listing...";
  if (imageFile instanceof File && imageFile.size > 0) {
    if (!imageFile.type.startsWith("image/")) {
      listingMessage.textContent = "Choose an image file.";
      submitButton.disabled = false;
      return;
    }
    if (imageFile.size > 5 * 1024 * 1024) {
      listingMessage.textContent = "Image must be 5 MB or smaller.";
      submitButton.disabled = false;
      return;
    }
    const safeName = imageFile.name.replace(/[^\w.-]/g, "-");
    const imagePath = `${data.id}/${Date.now()}-${safeName}`;
    const storage = supabase.storage.from("listing-images");
    const { error: uploadError } = await storage.upload(imagePath, imageFile);
    if (uploadError) {
      listingMessage.textContent = uploadError.message || "Image upload failed.";
      submitButton.disabled = false;
      return;
    }
    data.image = storage.getPublicUrl(imagePath).data.publicUrl;
  }
  const { error } = await supabase.from("listings").upsert(data);
  submitButton.disabled = false;
  if (error) listingMessage.textContent = error.message;
  else {
    listingDialog.close();
    loadListings();
  }
});

listingsContainer.addEventListener("click", async (event) => {
  if (!supabase) return;
  const editButton = event.target.closest("[data-edit]");
  if (editButton) {
    const { data } = await supabase.from("listings").select("*").eq("id", editButton.dataset.edit).single();
    openListing(data);
  }
  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton && confirm("Delete this listing?")) {
    const { error } = await supabase.from("listings").delete().eq("id", deleteButton.dataset.delete);
    if (error) alert(error.message);
    else loadListings();
  }
});

initialize();
