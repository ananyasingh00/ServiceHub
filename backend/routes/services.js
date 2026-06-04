const express = require("express");
const User = require("../models/User");

const router = express.Router();

const services = [
  {
    id: 1,
    name: "AC Service & Repair",
    category: "HVAC",
    price: 1120,
    rating: 4.7,
    reviews: 211,
    description: "Maintenance, gas refill, and AC troubleshooting.",
    image: "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?auto=format&fit=crop&w=1000&q=80",
    keywords: ["ac", "cooling", "hvac", "gas", "air conditioner"]
  },
  {
    id: 2,
    name: "Appliance Repair",
    category: "Appliance",
    price: 800,
    rating: 4.5,
    reviews: 572,
    description: "Repair washing machines, refrigerators, microwaves.",
    image: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?auto=format&fit=crop&w=1000&q=80",
    keywords: ["appliance", "washing machine", "fridge", "refrigerator", "microwave", "kitchen"]
  },
  {
    id: 3,
    name: "Deep Home Cleaning",
    category: "Cleaning",
    price: 890,
    rating: 4.6,
    reviews: 93,
    description: "Top-to-bottom cleaning of your entire home by certified pros.",
    image: "https://images.unsplash.com/photo-1758272422155-d898efd14f81?q=80&w=1331&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    keywords: ["cleaning", "home", "deep clean", "dust", "water leak cleanup"]
  },
  {
    id: 4,
    name: "Electrical Work",
    category: "Electrical",
    price: 595,
    rating: 4.6,
    reviews: 184,
    description: "Wiring, outlet installs, and safety inspections.",
    image: "https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=1000&q=80",
    keywords: ["electric", "wiring", "switch", "fan", "light", "socket"]
  },
  {
    id: 5,
    name: "Painting Services",
    category: "Painting",
    price: 950,
    rating: 4.8,
    reviews: 321,
    description: "Interior and exterior painting with premium finishes.",
    image: "https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=1000&q=80",
    keywords: ["paint", "wall", "color", "room", "home painting"]
  },
  {
    id: 6,
    name: "Pest Control",
    category: "Pest Control",
    price: 510,
    rating: 4.7,
    reviews: 246,
    description: "Eco-safe treatment for cockroaches, ants, and rodents.",
    image: "https://plus.unsplash.com/premium_photo-1682126104327-ef7d5f260cf7?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
    keywords: ["pest", "cockroach", "ants", "rodent", "insects"]
  },
  {
    id: 7,
    name: "Plumbing Repair",
    category: "Plumbing",
    price: 575,
    rating: 4.8,
    reviews: 362,
    description: "Fix leaks, clogged drains, and pipe issues — fast.",
    image: "https://images.unsplash.com/photo-1581092919535-7146ff1a590b?auto=format&fit=crop&w=1000&q=80",
    keywords: ["plumbing", "leak", "faucet", "tap", "pipe", "kitchen faucet", "bathroom"]
  },
  {
    id: 8,
    name: "Salon at Home",
    category: "Beauty",
    price: 350,
    rating: 4.9,
    reviews: 498,
    description: "Haircut, facial, and grooming in the comfort of home.",
    image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1000&q=80",
    keywords: ["beauty", "salon", "haircut", "facial", "grooming"]
  }
];

router.get("/", (req, res) => {
  const { search, category } = req.query;

  let result = services;

  if (search) {
    result = result.filter(
      (s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        s.category.toLowerCase().includes(search.toLowerCase()) ||
        s.keywords.some((k) => k.includes(search.toLowerCase()))
    );
  }

  if (category && category !== "All") {
    result = result.filter((s) => s.category === category);
  }

  result = result.sort((a, b) => b.rating - a.rating);

  res.json(result);
});

router.post("/recommend", async (req, res) => {
  const { query } = req.body;

  if (!query) {
    return res.status(400).json({ error: "Please enter what you need" });
  }

  const text = query.toLowerCase();

  const scored = services.map((service) => {
    let score = service.rating * 10 + service.reviews / 100;

    service.keywords.forEach((keyword) => {
      if (text.includes(keyword)) score += 30;
    });

    if (text.includes(service.category.toLowerCase())) score += 25;
    if (text.includes(service.name.toLowerCase())) score += 40;

    return {
      ...service,
      score,
      reason:
        service.category === "Plumbing"
          ? "This service specifically targets fixing leaks and plumbing issues with a very high rating and high review count."
          : service.category === "Appliance"
          ? "This service is helpful for kitchen and household fixture maintenance."
          : service.category === "Cleaning"
          ? "General home maintenance professionals often handle cleanup associated with minor leaks."
          : "This service matches your request based on rating, reviews, and service category."
    };
  });

  const recommendations = scored.sort((a, b) => b.score - a.score).slice(0, 3);

  res.json(recommendations);
});

router.get("/recommendations", async (req, res) => {
  const vendors = await User.find({ role: "pro" })
    .select("-password")
    .sort({ rating: -1 })
    .limit(4);

  res.json({
    topServices: [...services].sort((a, b) => b.rating - a.rating).slice(0, 4),
    bestVendors: vendors
  });
});

module.exports = router;