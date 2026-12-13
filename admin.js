const config = window.GOODDAY_SUPABASE;
const supabase = config.url && config.anonKey
  ? window.supabase.createClient(config.url, config.anonKey)
  : null;

const authPanel = document.querySelector("#auth-panel");
const adminPanel = document.querySelector("#admin-panel");
const signOutButton = document.querySelector("#sign-out-button");
const authMessage = document.querySelector("#auth-message");
const listingsContainer = document.querySelector("#admin-listings");
const listingDialog = document.querySelector("#listing-dialog");
const listingForm = document.querySelector("#listing-form");

async function loadSession() {
  if (!supabase) {
    authMessage.textContent = "Add your Supabase URL and anon key in supabase-config.js.";
    return;
  }
  const { data: { session } } = await supabase.auth.getSession();
  showSession(session);
  supabase.auth.onAuthStateChange((_event, nextSession) => showSession(nextSession));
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
  authMessage.textContent = "Signing in...";
  const { error } = await supabase.auth.signInWithPassword({
    email: document.querySelector("#auth-email").value,
    password: document.querySelector("#auth-password").value,
  });
  authMessage.textContent = error ? error.message : "";
});

signOutButton.addEventListener("click", () => supabase.auth.signOut());

document.querySelector("#new-listing-button").addEventListener("click", () => openListing());

function openListing(item = null) {
  listingForm.reset();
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
  const data = Object.fromEntries(new FormData(listingForm));
  data.price = Number(data.price);
  data.rating = Number(data.rating);
  data.reviews = Number(data.reviews);
  data.sort_order = Number(data.sort_order);
  data.is_active = listingForm.elements.is_active.checked;
  if (!data.id) data.id = data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const { error } = await supabase.from("listings").upsert(data);
  if (error) alert(error.message);
  else {
    listingDialog.close();
    loadListings();
  }
});

listingsContainer.addEventListener("click", async (event) => {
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

loadSession();
