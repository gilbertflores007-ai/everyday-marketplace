const fallbackListings = [
  {
    id: "juniper-table",
    name: "Juniper Table",
    category: "food",
    categoryLabel: "Cafe · New American",
    badge: "NEIGHBORHOOD PICK",
    rating: "4.9",
    reviews: "248",
    description: "Seasonal plates and the kind of brunch you linger over.",
    price: 18,
    priceLabel: "From $18",
    action: "Order food",
    image: "assets/juniper-table.svg",
    imageAlt: "A colorful table of freshly prepared food",
  },
  {
    id: "stillwater-studio",
    name: "Stillwater Studio",
    category: "wellness",
    categoryLabel: "Massage · Wellness",
    badge: "AVAILABLE TODAY",
    rating: "5.0",
    reviews: "96",
    description: "A little reset with thoughtful, restorative bodywork.",
    price: 75,
    priceLabel: "From $75",
    action: "Book a time",
    image: "assets/stillwater-studio.svg",
    imageAlt: "A calm wellness studio with soft natural light",
  },
  {
    id: "goodhands-home",
    name: "Goodhands Home",
    category: "home",
    categoryLabel: "Home · Cleaning",
    badge: "TRUSTED LOCAL PRO",
    rating: "4.8",
    reviews: "174",
    description: "Reliable home cleaning, with care in every detail.",
    price: 65,
    priceLabel: "From $65",
    action: "Book a service",
    image: "assets/goodhands-home.svg",
    imageAlt: "A bright, freshly cleaned living space",
  },
  {
    id: "clay-and-co",
    name: "Clay & Co.",
    category: "experiences",
    categoryLabel: "Workshop · Creative",
    badge: "SMALL GROUPS",
    rating: "4.9",
    reviews: "62",
    description: "Make something with your hands and meet lovely people.",
    price: 42,
    priceLabel: "From $42",
    action: "Book a spot",
    image: "assets/clay-and-co.svg",
    imageAlt: "Handmade pottery arranged in a ceramics studio",
  },
  {
    id: "corner-bloom",
    name: "Corner Bloom",
    category: "appointments",
    categoryLabel: "Florist · Appointments",
    badge: "LOCAL FAVORITE",
    rating: "4.9",
    reviews: "113",
    description: "Seasonal flowers, wrapped by hand and made to brighten a day.",
    price: 35,
    priceLabel: "From $35",
    action: "Book a visit",
    image: "assets/corner-bloom.svg",
    imageAlt: "A fresh bouquet of seasonal flowers",
  },
  {
    id: "morning-ritual",
    name: "Morning Ritual",
    category: "food",
    categoryLabel: "Coffee · Bakery",
    badge: "JUST AROUND THE CORNER",
    rating: "4.8",
    reviews: "189",
    description: "Really good coffee and a pastry for the walk home.",
    price: 6,
    priceLabel: "From $6",
    action: "Order food",
    image: "assets/morning-ritual.svg",
    imageAlt: "Fresh coffee and pastries on a cafe counter",
  },
  {
    id: "petal-and-pour",
    name: "Petal & Pour",
    category: "experiences",
    categoryLabel: "Experience · Social",
    badge: "WEEKEND FAVORITE",
    rating: "4.9",
    reviews: "84",
    description: "Sip something lovely and learn to make your own bouquet.",
    price: 55,
    priceLabel: "From $55",
    action: "Book a spot",
    image: "assets/petal-and-pour.svg",
    imageAlt: "A warmly set table ready for a small gathering",
  },
  {
    id: "the-good-cut",
    name: "The Good Cut",
    category: "appointments",
    categoryLabel: "Barber · Appointments",
    badge: "OPEN THIS WEEK",
    rating: "4.9",
    reviews: "137",
    description: "A great cut, a good chat, and a little time for yourself.",
    price: 38,
    priceLabel: "From $38",
    action: "Book a time",
    image: "assets/the-good-cut.svg",
    imageAlt: "A welcoming neighborhood barbershop",
  },
];
let listings = [...fallbackListings];

const supabaseConfig = window.GOODDAY_SUPABASE;
const supabase = supabaseConfig?.url && supabaseConfig?.anonKey
  && window.gooddaySupabase?.createClient
  ? window.gooddaySupabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;

const listingGrid = document.querySelector("#listing-grid");
const searchInput = document.querySelector("#search-input");
const emptyState = document.querySelector("#empty-state");
const categoryButtons = [...document.querySelectorAll(".category-chip")];
const bookingDialog = document.querySelector("#booking-dialog");
const bookingForm = document.querySelector("#booking-form");
const cartDialog = document.querySelector("#cart-dialog");
const cartCount = document.querySelector("#cart-count");
const toast = document.querySelector("#toast");
const cart = new Map();
let activeCategory = "all";
let activeQuery = "";
let toastTimer;

function renderListings() {
  const query = activeQuery.trim().toLowerCase();
  const filtered = listings.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const matchesQuery = !query || [item.name, item.categoryLabel, item.description, item.badge]
      .join(" ").toLowerCase().includes(query);
    return matchesCategory && matchesQuery;
  });

  listingGrid.innerHTML = filtered.map((item) => `
    <article class="listing-card">
      <div class="card-image">
        <img src="${item.image}" alt="${item.imageAlt}" loading="lazy" />
        <span class="card-badge">${item.badge}</span>
        <button class="favorite-button" type="button" aria-label="Save ${item.name}" aria-pressed="false" data-favorite="${item.id}">♡</button>
      </div>
      <div class="card-content">
        <div class="card-meta"><span>${item.categoryLabel}</span><span class="rating">★ ${item.rating} <span style="color:#9ba194;font-weight:400">(${item.reviews})</span></span></div>
        <h3>${item.name}</h3>
        <p>${item.description}</p>
        <div class="card-bottom"><span class="price">${item.priceLabel}</span><button class="card-action" type="button" data-action="${item.id}">${item.action}</button></div>
      </div>
    </article>
  `).join("");
  emptyState.hidden = filtered.length !== 0;
  listingGrid.hidden = filtered.length === 0;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function updateCartCount() {
  const count = [...cart.values()].reduce((total, item) => total + item.quantity, 0);
  cartCount.textContent = count;
}

function addToCart(listing) {
  const current = cart.get(listing.id);
  cart.set(listing.id, { listing, quantity: current ? current.quantity + 1 : 1 });
  updateCartCount();
  showToast(`${listing.name} added to your basket`);
}

function renderCart() {
  const rows = [...cart.values()];
  const cartItems = document.querySelector("#cart-items");
  const cartTotal = document.querySelector("#cart-total");
  const checkoutButton = document.querySelector("#checkout-button");
  if (rows.length === 0) {
    cartItems.innerHTML = '<div class="cart-empty">Your basket is taking a little break. Add something lovely!</div>';
    cartTotal.innerHTML = "";
    checkoutButton.disabled = true;
    checkoutButton.style.opacity = ".55";
    return;
  }
  const total = rows.reduce((sum, item) => sum + item.listing.price * item.quantity, 0);
  cartItems.innerHTML = rows.map(({ listing, quantity }) => `
    <div class="cart-row">
      <div><strong>${listing.name}</strong><small>${listing.priceLabel}</small></div>
      <div class="cart-qty">
        <button type="button" aria-label="Remove one ${listing.name}" data-cart-change="${listing.id}" data-delta="-1">−</button>
        <span>${quantity}</span>
        <button type="button" aria-label="Add one ${listing.name}" data-cart-change="${listing.id}" data-delta="1">+</button>
      </div>
    </div>
  `).join("");
  cartTotal.innerHTML = `<span>Subtotal</span><span>$${total.toFixed(2)}</span>`;
  checkoutButton.disabled = false;
  checkoutButton.style.opacity = "1";
}

async function loadListings() {
  if (!supabase) {
    listings = [...fallbackListings];
    renderListings();
    return;
  }
  const { data, error } = await supabase
    .from("listings")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });
  if (error) {
    console.error("Could not load listings:", error);
    listings = [...fallbackListings];
    showToast("Showing sample listings because live listings could not be loaded");
  } else if (data) {
    listings = data.map((item) => ({
      id: item.id,
      name: item.name,
      category: item.category,
      categoryLabel: item.category_label,
      badge: item.badge,
      rating: String(item.rating),
      reviews: String(item.reviews),
      description: item.description,
      price: Number(item.price),
      priceLabel: item.price_label,
      action: item.action,
      image: item.image,
      imageAlt: item.image_alt,
    }));
  }
  renderListings();
}

categoryButtons.forEach((button) => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    categoryButtons.forEach((chip) => chip.classList.toggle("active", chip === button));
    renderListings();
  });
});

function applySearch() {
  activeQuery = searchInput.value;
  renderListings();
  document.querySelector("#listings-title").textContent = activeQuery.trim()
    ? `Results for “${activeQuery.trim()}”`
    : "Local favorites, just for you";
  document.querySelector("#listing-kicker").textContent = activeQuery.trim()
    ? "GOOD THINGS NEARBY"
    : "HANDPICKED AROUND YOU";
  document.querySelector("#listings").scrollIntoView({ behavior: "smooth", block: "start" });
}

document.querySelector("#search-button").addEventListener("click", applySearch);
searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") applySearch();
});
document.querySelectorAll("[data-search]").forEach((button) => {
  button.addEventListener("click", () => {
    searchInput.value = button.dataset.search;
    applySearch();
  });
});

listingGrid.addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  if (favoriteButton) {
    const saved = favoriteButton.getAttribute("aria-pressed") !== "true";
    favoriteButton.setAttribute("aria-pressed", String(saved));
    favoriteButton.classList.toggle("saved", saved);
    favoriteButton.textContent = saved ? "♥" : "♡";
    showToast(saved ? "Saved to your favorites" : "Removed from your favorites");
    return;
  }

  const actionButton = event.target.closest("[data-action]");
  if (!actionButton) return;
  const listing = listings.find((item) => item.id === actionButton.dataset.action);
  if (!listing) return;
  if (listing.category === "food") {
    addToCart(listing);
    return;
  }

  document.querySelector("#dialog-title").textContent = listing.action;
  document.querySelector("#dialog-description").textContent = `${listing.name} · ${listing.priceLabel}. Choose a date and time that works for you.`;
  document.querySelector("#dialog-icon").textContent = listing.category === "wellness" ? "✿" : listing.category === "home" ? "⌂" : "✧";
  bookingForm.dataset.listing = listing.id;
  document.querySelector("#booking-message").textContent = "";
  updateBookingTimes();
  bookingDialog.showModal();
});

bookingForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  updateBookingTimes();
  if (!bookingForm.reportValidity()) return;
  const message = document.querySelector("#booking-message");
  const submitButton = bookingForm.querySelector('button[type="submit"]');
  if (!supabase) {
    message.textContent = "Live requests need Supabase configured and the latest supabase/schema.sql applied.";
    return;
  }
  const formData = new FormData(bookingForm);
  submitButton.disabled = true;
  message.textContent = "Sending your booking request...";
  try {
    const { error } = await supabase.rpc("create_booking", {
      p_listing_id: bookingForm.dataset.listing,
      p_booking_date: formData.get("date"),
      p_booking_time: formData.get("time"),
      p_customer_email: formData.get("email"),
    });
    if (error) {
      console.error("Could not create booking:", error);
      if (error.message.includes("no longer available")) {
        message.textContent = "That time slot is no longer available. Please choose another time.";
      } else if (error.message.includes("future time")) {
        message.textContent = "Choose a time later than now.";
      } else {
        message.textContent = "Could not save your request. Check the Supabase connection and schema, then try again.";
      }
      return;
    }
    const listing = listings.find((item) => item.id === bookingForm.dataset.listing);
    bookingDialog.close();
    bookingForm.reset();
    dateInput.value = getManilaNow().date;
    updateBookingTimes();
    showToast(`Booking request sent for ${listing?.name || "the business"}. The business will confirm by email.`);
  } catch (error) {
    console.error("Could not create booking:", error);
    message.textContent = "Could not reach the server. Check your connection and try again.";
  } finally {
    submitButton.disabled = false;
  }
});

document.querySelector("#cart-button").addEventListener("click", () => {
  document.querySelector("#checkout-message").textContent = "";
  renderCart();
  cartDialog.showModal();
});
document.querySelector("#cart-items").addEventListener("click", (event) => {
  const button = event.target.closest("[data-cart-change]");
  if (!button) return;
  const item = cart.get(button.dataset.cartChange);
  if (!item) return;
  item.quantity += Number(button.dataset.delta);
  if (item.quantity <= 0) cart.delete(button.dataset.cartChange);
  updateCartCount();
  renderCart();
});
const checkoutForm = document.querySelector("#checkout-form");
checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (cart.size === 0) return;
  const message = document.querySelector("#checkout-message");
  const submitButton = document.querySelector("#checkout-button");
  if (!supabase) {
    message.textContent = "Live requests need Supabase configured and the latest supabase/schema.sql applied.";
    return;
  }
  const items = [...cart.values()].map(({ listing, quantity }) => ({
    id: listing.id,
    quantity,
  }));
  const formData = new FormData(checkoutForm);
  submitButton.disabled = true;
  message.textContent = "Sending your order request...";
  try {
    const { error } = await supabase.rpc("create_order", {
      p_items: items,
      p_customer_email: formData.get("email"),
    });
    if (error) {
      console.error("Could not create order:", error);
      message.textContent = "Could not save your request. Check the Supabase connection and schema, then try again.";
      return;
    }
    cart.clear();
    checkoutForm.reset();
    updateCartCount();
    cartDialog.close();
    showToast("Order request sent. The local business will follow up by email.");
  } catch (error) {
    console.error("Could not create order:", error);
    message.textContent = "Could not reach the server. Check your connection and try again.";
  } finally {
    submitButton.disabled = false;
  }
});
document.querySelector("#clear-filters").addEventListener("click", () => {
  activeCategory = "all";
  activeQuery = "";
  searchInput.value = "";
  categoryButtons.forEach((button) => button.classList.toggle("active", button.dataset.category === "all"));
  document.querySelector("#listings-title").textContent = "Local favorites, just for you";
  document.querySelector("#listing-kicker").textContent = "HANDPICKED AROUND YOU";
  renderListings();
});
document.querySelector("#profile-button").addEventListener("click", () => showToast("Sign-in is ready to connect to your authentication provider"));
document.querySelector("#location-button").addEventListener("click", () => showToast("Location settings are coming soon"));
document.querySelector("#sort-button").addEventListener("click", () => showToast("Showing our neighborhood recommendations"));

const dateInput = document.querySelector("#booking-date");
const timeInput = document.querySelector("#booking-time");

function getManilaNow() {
  const now = new Date();
  const dateParts = Object.fromEntries(new Intl.DateTimeFormat("en", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  const timeParts = Object.fromEntries(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Manila",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now).map(({ type, value }) => [type, value]));
  return {
    date: `${dateParts.year}-${dateParts.month}-${dateParts.day}`,
    minutes: Number(timeParts.hour) * 60 + Number(timeParts.minute),
  };
}

function updateBookingTimes() {
  const manilaNow = getManilaNow();
  timeInput.querySelectorAll("option").forEach((option) => {
    if (!option.value) return;
    const [clock, period] = option.value.split(" ");
    const [hour, minute] = clock.split(":").map(Number);
    const hour24 = (hour % 12) + (period === "PM" ? 12 : 0);
    option.disabled = dateInput.value === manilaNow.date
      && hour24 * 60 + minute <= manilaNow.minutes;
  });
  if (timeInput.selectedOptions[0]?.disabled) timeInput.value = "";
}

dateInput.min = getManilaNow().date;
dateInput.value = dateInput.min;
dateInput.addEventListener("change", updateBookingTimes);
updateBookingTimes();

renderListings();
loadListings();
