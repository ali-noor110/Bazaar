const mongoose = require("mongoose");

// ── 10 Required Product Categories (as per proposal annotation) ──────────────
const CATEGORIES = [
  "Electronics",
  "Clothing & Fashion",
  "Books & Stationery",
  "Home & Garden",
  "Sports & Outdoors",
  "Beauty & Personal Care",
  "Toys & Games",
  "Food & Groceries",
  "Automotive",
  "Health & Wellness",
];

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    category: {
      type: String,
      required: true,
      enum: CATEGORIES,
    },
    images: [{ type: String }], // Array of image URLs
    stock: { type: Number, required: true, min: 0, default: 0 },
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Denormalised seller info for fast listing queries
    sellerName: { type: String },
    sellerEmail: { type: String },
    tags: [{ type: String }],
    isAvailable: { type: Boolean, default: true },
    ratings: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        value: { type: Number, min: 1, max: 5 },
      },
    ],
    avgRating: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Full-text search index on title + description
productSchema.index({ title: "text", description: "text", tags: "text" });
productSchema.index({ category: 1 });
productSchema.index({ seller: 1 });

productSchema.statics.CATEGORIES = CATEGORIES;

module.exports = mongoose.model("Product", productSchema);
