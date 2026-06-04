const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },

    email: {
      type: String,
      required: true,
      unique: true
    },

    password: {
      type: String,
      required: true
    },

    role: {
      type: String,
      enum: ["customer", "pro"],
      default: "customer"
    },

    service: {
      type: String,
      default: ""
    },

    rating: {
      type: Number,
      default: 4.5
    },

    city: {
      type: String,
      default: "Meerut"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);