const express = require("express");
const jwt = require("jsonwebtoken");
const Booking = require("../models/Booking");
const User = require("../models/User");

const router = express.Router();

const SECRET = process.env.JWT_SECRET || "servicehub_secret";

const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Access denied" });
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

router.post("/", verifyToken, async (req, res) => {
  try {
    const { serviceName, category, price, date, time, address, notes } = req.body;

    const bestVendor = await User.findOne({
      role: "pro",
      service: { $regex: category, $options: "i" }
    }).sort({ rating: -1 });

    const booking = await Booking.create({
      userId: req.user.id,
      vendorId: bestVendor ? bestVendor._id : null,
      serviceName,
      category,
      price,
      date,
      time,
      address,
      notes
    });

    res.json({
      message: "Booking confirmed",
      booking
    });
  } catch (err) {
    res.status(500).json({ error: "Booking failed" });
  }
});

router.get("/user", verifyToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ userId: req.user.id })
      .populate("vendorId", "name email rating service")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

router.get("/vendor", verifyToken, async (req, res) => {
  try {
    const bookings = await Booking.find({ vendorId: req.user.id })
      .populate("userId", "name email")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch vendor bookings" });
  }
});

router.patch("/:id/status", verifyToken, async (req, res) => {
  try {
    const { status } = req.body;

    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    res.json({
      message: "Booking updated",
      booking
    });
  } catch (err) {
    res.status(500).json({ error: "Status update failed" });
  }
});

router.patch("/:id/cancel", verifyToken, async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user.id
      },
      {
        status: "cancelled"
      },
      {
        new: true
      }
    );

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    res.json({
      message: "Booking cancelled successfully",
      booking
    });
  } catch (err) {
    res.status(500).json({ error: "Cancel booking failed" });
  }
});

module.exports = router;