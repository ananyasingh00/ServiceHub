const API = "http://localhost:3001/api";

function getToken() {
  return localStorage.getItem("token");
}

function getUser() {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
}

function setAuth(token, user) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}

function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "index.html";
}

function updateNavbar() {
  const auth = document.querySelector(".auth-links");
  const user = getUser();

  if (!auth) return;

  if (user) {
    auth.innerHTML = `
      <a href="dashboard.html" class="user-chip">
        <span class="avatar">${user.name.charAt(0).toUpperCase()}</span>
        ${user.name}
      </a>
      <button onclick="logout()" class="btn btn-light">Logout</button>
    `;
  } else {
    auth.innerHTML = `
      <a href="login.html">Login</a>
      <a href="register.html" class="btn">Register</a>
    `;
  }
}

async function registerUser(e) {
  e.preventDefault();

  const role = document.querySelector(".role-tabs button.active").dataset.role;

  const body = {
    name: document.getElementById("name").value,
    email: document.getElementById("email").value,
    password: document.getElementById("password").value,
    role,
    service: document.getElementById("service")?.value || "",
    city: document.getElementById("city")?.value || "Meerut"
  };

  const res = await fetch(`${API}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error);
    return;
  }

  setAuth(data.token, data.user);
  window.location.href = "dashboard.html";
}

async function loginUser(e) {
  e.preventDefault();

  const body = {
    email: document.getElementById("email").value,
    password: document.getElementById("password").value
  };

  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error);
    return;
  }

  setAuth(data.token, data.user);
  window.location.href = "dashboard.html";
}

let selectedCategory = "All";
let selectedService = null;

async function loadServices() {
  const grid = document.getElementById("servicesGrid");
  if (!grid) return;

  const search = document.getElementById("serviceSearch")?.value || "";

  const res = await fetch(
    `${API}/services?search=${encodeURIComponent(search)}&category=${encodeURIComponent(selectedCategory)}`
  );

  const services = await res.json();

  grid.innerHTML = services
    .map(
      (s) => `
      <div class="card service-card">
        <span class="category-pill">${s.category}</span>

        <div class="image-wrap">
          <img class="service-img" src="${s.image}" alt="${s.name}">
        </div>

        <div class="service-body">
          <div class="service-title-row">
            <h3>${s.name}</h3>
            <span>⭐ ${s.rating}</span>
          </div>

          <p>${s.description}</p>

          <div class="service-meta">
            <div>
              <small>Starting at</small>
              <div class="price">$${s.price}</div>
            </div>

            <button class="btn small-btn" onclick='openBooking(${JSON.stringify(s)})'>
              Book now
            </button>
          </div>
        </div>
      </div>
    `
    )
    .join("");
}

function setupFilters() {
  const buttons = document.querySelectorAll(".filter-btn");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      selectedCategory = btn.innerText;
      loadServices();
    });
  });
}

function openBooking(service) {
  if (!getUser()) {
    alert("Please login first");
    window.location.href = "login.html";
    return;
  }

  selectedService = service;

  document.getElementById("bookingTitle").innerText = `Book ${service.name}`;
  document.getElementById("bookingPrice").innerText = `Starting at $${service.price}`;
  document.getElementById("bookingModal").classList.add("active");
}

function closeBooking() {
  document.getElementById("bookingModal").classList.remove("active");
}

async function confirmBooking(e) {
  e.preventDefault();

  const body = {
    serviceName: selectedService.name,
    category: selectedService.category,
    price: selectedService.price,
    date: document.getElementById("bookingDate").value,
    time: document.getElementById("bookingTime").value,
    address: document.getElementById("bookingAddress").value,
    notes: document.getElementById("bookingNotes").value
  };

  const res = await fetch(`${API}/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`
    },
    body: JSON.stringify(body)
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error);
    return;
  }

  alert("Booking confirmed");
  closeBooking();
  window.location.href = "dashboard.html";
}

async function cancelBooking(id) {
  const confirmCancel = confirm("Are you sure you want to cancel this booking?");

  if (!confirmCancel) return;

  const res = await fetch(`${API}/bookings/${id}/cancel`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error || "Failed to cancel booking");
    return;
  }

  alert("Booking cancelled successfully");
  loadDashboard();
}

async function loadDashboard() {
  const user = getUser();

  if (!document.getElementById("dashboardName")) return;

  if (!user) {
    window.location.href = "login.html";
    return;
  }

  document.getElementById("dashboardName").innerText = user.name;

  const url = user.role === "pro" ? `${API}/bookings/vendor` : `${API}/bookings/user`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${getToken()}`
    }
  });

  const bookings = await res.json();

  const total = bookings.length;
  const upcoming = bookings.filter((b) => b.status === "upcoming").length;
  const completed = bookings.filter((b) => b.status === "completed").length;

  document.getElementById("totalBookings").innerText = total;
  document.getElementById("upcomingBookings").innerText = upcoming;
  document.getElementById("completedBookings").innerText = completed;

  const upcomingBox = document.getElementById("upcomingList");
  const historyBox = document.getElementById("historyList");

  const upcomingBookings = bookings.filter((b) => b.status === "upcoming");
  const historyBookings = bookings.filter((b) => b.status !== "upcoming");

  upcomingBox.innerHTML = upcomingBookings.length
    ? upcomingBookings.map(bookingHTML).join("")
    : `
      <div class="card" style="padding:45px;text-align:center;">
        <p>No upcoming bookings yet.</p>
        <br>
        <a href="services.html" class="btn">Book a service</a>
      </div>
    `;

  historyBox.innerHTML = historyBookings.length
    ? historyBookings.map(bookingHTML).join("")
    : `<p>No history yet.</p>`;
}

function bookingHTML(b) {
  const user = getUser();

  return `
    <div class="booking-item">
      <div>
        <h3>${b.serviceName} <span class="status">${b.status}</span></h3>
        <p>📅 ${b.date} at ${b.time} &nbsp; 📍 ${b.address}</p>

        ${
          b.vendorId
            ? `<p>Assigned Pro: ${b.vendorId.name} ⭐ ${b.vendorId.rating || ""}</p>`
            : ""
        }

        ${
          b.status === "upcoming" && user.role === "customer"
            ? `<button class="cancel-btn" onclick="cancelBooking('${b._id}')">Cancel Booking</button>`
            : ""
        }
      </div>

      <h3>$${b.price}</h3>
    </div>
  `;
}

async function sendContact(e) {
  e.preventDefault();

  const body = {
    name: document.getElementById("contactName").value,
    email: document.getElementById("contactEmail").value,
    message: document.getElementById("contactMessage").value
  };

  const res = await fetch(`${API}/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error);
    return;
  }

  alert("Message sent successfully");
  e.target.reset();
}

const serviceKnowledge = [
  {
    name: "Plumbing Repair",
    category: "Plumbing",
    price: 75,
    rating: 4.8,
    words: ["plumbing", "plumber", "leak", "tap", "faucet", "pipe", "drain", "water", "sink", "bathroom", "kitchen"]
  },
  {
    name: "Deep Home Cleaning",
    category: "Cleaning",
    price: 89,
    rating: 4.6,
    words: ["clean", "cleaning", "dust", "deep", "home", "room", "kitchen", "bathroom", "sofa", "floor"]
  },
  {
    name: "Electrical Work",
    category: "Electrical",
    price: 95,
    rating: 4.6,
    words: ["electric", "electrical", "wire", "wiring", "switch", "socket", "fan", "light", "mcb", "power"]
  },
  {
    name: "AC Service & Repair",
    category: "HVAC",
    price: 120,
    rating: 4.7,
    words: ["ac", "air", "cooling", "conditioner", "hvac", "gas", "refill", "not cooling"]
  },
  {
    name: "Appliance Repair",
    category: "Appliance",
    price: 85,
    rating: 4.5,
    words: ["appliance", "fridge", "refrigerator", "washing", "machine", "microwave", "oven", "repair"]
  },
  {
    name: "Painting Services",
    category: "Painting",
    price: 150,
    rating: 4.8,
    words: ["paint", "painting", "wall", "color", "room", "house", "interior", "exterior"]
  },
  {
    name: "Pest Control",
    category: "Pest Control",
    price: 110,
    rating: 4.7,
    words: ["pest", "cockroach", "ant", "ants", "rat", "rodent", "insect", "mosquito", "termite"]
  },
  {
    name: "Salon at Home",
    category: "Beauty",
    price: 65,
    rating: 4.9,
    words: ["salon", "beauty", "hair", "haircut", "facial", "makeup", "grooming", "spa"]
  }
];

function toggleChat() {
  document.querySelector(".chat-panel").classList.toggle("active");
}

function cleanText(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
}

function levenshtein(a, b) {
  const dp = Array.from({ length: a.length + 1 }, () => []);

  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]) + 1;
    }
  }

  return dp[a.length][b.length];
}

function isSimilar(word, target) {
  return (
    word.includes(target) ||
    target.includes(word) ||
    levenshtein(word, target) <= 2
  );
}

function findBestService(message) {
  const words = cleanText(message).split(/\s+/);

  let best = null;
  let bestScore = 0;

  serviceKnowledge.forEach(service => {
    let score = 0;

    words.forEach(word => {
      service.words.forEach(target => {
        if (isSimilar(word, target)) score += 1;
      });
    });

    if (score > bestScore) {
      bestScore = score;
      best = service;
    }
  });

  return bestScore > 0 ? best : null;
}

function getBotReply(message) {
  const msg = cleanText(message);

  if (msg.includes("hi") || msg.includes("hello") || msg.includes("hey")) {
    return "Hi 👋 Tell me your problem, like 'my tap is leaking', 'AC not cooling', or 'need room cleaning'.";
  }

  if (msg.includes("how") && msg.includes("book")) {
    return "Go to Services page → select a service → click Book now → choose date, time and address.";
  }

  if (msg.includes("cancel") || msg.includes("cancle")) {
    return "You can manage or cancel your bookings from the Dashboard page.";
  }

  if (msg.includes("login") || msg.includes("register") || msg.includes("signup")) {
    return "Use the Login or Register button in the navbar. After login, you can book services.";
  }

  const service = findBestService(message);

  if (service) {
    if (msg.includes("price") || msg.includes("cost") || msg.includes("charge") || msg.includes("rate")) {
      return `${service.name} starts at $${service.price}. It has a ${service.rating}⭐ rating.`;
    }

    if (msg.includes("best") || msg.includes("recommend") || msg.includes("suggest")) {
      return `I recommend ${service.name}. It is best for ${service.category.toLowerCase()} related problems. Starting price is $${service.price}.`;
    }

    return `For this problem, you should book ${service.name}. It starts at $${service.price} and has a ${service.rating}⭐ rating.`;
  }

  return "I can help with plumbing, cleaning, electrical, AC, appliances, painting, pest control, salon, booking, pricing, login and cancellation. Try describing your issue in simple words.";
}

function sendChat() {
  const input = document.getElementById("chatInput");
  const box = document.getElementById("chatMessages");

  if (!input.value.trim()) return;

  const userMessage = input.value;

  box.innerHTML += `
    <div class="chat-msg user-msg">
      <b>You:</b> ${userMessage}
    </div>
  `;

  input.value = "";

  box.innerHTML += `
    <div class="chat-msg bot-msg typing-msg">
      <b>Bot:</b> typing...
    </div>
  `;

  box.scrollTop = box.scrollHeight;

  setTimeout(() => {
    const typing = document.querySelector(".typing-msg");
    if (typing) typing.remove();

    const reply = getBotReply(userMessage);

    box.innerHTML += `
      <div class="chat-msg bot-msg">
        <b>Bot:</b> ${reply}
      </div>
    `;

    box.scrollTop = box.scrollHeight;
  }, 500);
}

async function getAIRecommendations() {
  const input = document.getElementById("aiInput");
  const results = document.getElementById("aiResults");

  if (!input || !results) return;

  const query = input.value.trim();

  if (!query) {
    alert("Please tell us what service you need");
    return;
  }

  results.innerHTML = `<p class="loading-text">Finding best services...</p>`;

  const res = await fetch(`${API}/services/recommend`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ query })
  });

  const data = await res.json();

  if (!res.ok) {
    alert(data.error);
    return;
  }

  results.innerHTML = data
    .map(
      (s) => `
      <div class="ai-card">
        <div class="ai-card-top">
          <span class="ai-category">${s.category}</span>
          <span class="ai-rating">⭐ ${s.rating} <small>(${s.reviews})</small></span>
        </div>

        <h3>${s.name}</h3>

        <p class="ai-reason">"${s.reason}"</p>

        <div class="ai-card-bottom">
          <strong>$${s.price}</strong>
          <button class="btn small-btn" onclick='openBooking(${JSON.stringify(s)})'>
            Book →
          </button>
        </div>
      </div>
    `
    )
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  updateNavbar();
  loadServices();
  setupFilters();
  loadDashboard();

  const search = document.getElementById("serviceSearch");
  if (search) search.addEventListener("input", loadServices);

  const registerForm = document.getElementById("registerForm");
  if (registerForm) registerForm.addEventListener("submit", registerUser);

  const loginForm = document.getElementById("loginForm");
  if (loginForm) loginForm.addEventListener("submit", loginUser);

  const bookingForm = document.getElementById("bookingForm");
  if (bookingForm) bookingForm.addEventListener("submit", confirmBooking);

  const contactForm = document.getElementById("contactForm");
  if (contactForm) contactForm.addEventListener("submit", sendContact);
  
  const chatInput = document.getElementById("chatInput");

if (chatInput) {
  chatInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      sendChat();
    }
  });
}
  document.querySelectorAll(".role-tabs button").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".role-tabs button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");

      const proFields = document.getElementById("proFields");
      if (proFields) {
        proFields.style.display = btn.dataset.role === "pro" ? "block" : "none";
      }
    });
  });
});