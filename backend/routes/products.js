const express = require("express");
const router = express.Router();
const Product = require("../models/Product");
const { verifyFirebaseToken, requireSeller } = require("../middleware/auth");

/**
 * GET /api/products
 * Public. Supports: ?search=&category=&page=&limit=&sort=
 */
router.get("/", async (req, res) => {
  try {
    const { search, category, page = 1, limit = 20, sort = "createdAt" } = req.query;
    const query = { isAvailable: true };

    if (search) {
      query.$text = { $search: search };
    }
    if (category && Product.CATEGORIES.includes(category)) {
      query.category = category;
    }

    const sortMap = {
      createdAt: { createdAt: -1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      rating: { avgRating: -1 },
    };

    const products = await Product.find(query)
      .sort(sortMap[sort] || { createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .populate("seller", "displayName email");

    const total = await Product.countDocuments(query);

    res.json({
      products,
      pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / limit) },
      categories: Product.CATEGORIES,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * GET /api/products/categories
 * Return the list of 10 categories.
 */
router.get("/categories", (_req, res) => {
  res.json({ categories: Product.CATEGORIES });
});

/**
 * GET /api/products/seller/mine
 * Returns all products belonging to the authenticated seller.
 * MUST be defined before /:id so Express does not swallow "seller" as an id.
 */
router.get("/seller/mine", verifyFirebaseToken, requireSeller, async (req, res) => {
  try {
    const products = await Product.find({ seller: req.user._id }).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * GET /api/products/:id
 * Public. Single product detail.
 */
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate(
      "seller",
      "displayName email publicKey _id"
    );
    if (!product) return res.status(404).json({ message: "Product not found" });
    res.json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * POST /api/products
 * Seller only.
 */
router.post("/", verifyFirebaseToken, requireSeller, async (req, res) => {
  try {
    const { title, description, price, category, images, stock, tags } = req.body;

    if (!Product.CATEGORIES.includes(category)) {
      return res.status(400).json({
        message: `Invalid category. Must be one of: ${Product.CATEGORIES.join(", ")}`,
      });
    }

    const product = await Product.create({
      title,
      description,
      price,
      category,
      images: images || [],
      stock: stock || 0,
      tags: tags || [],
      seller: req.user._id,
      sellerName: req.user.displayName,
      sellerEmail: req.user.email,
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

/**
 * PATCH /api/products/:id
 * Seller only — own products.
 */
router.patch("/:id", verifyFirebaseToken, requireSeller, async (req, res) => {
  try {
    const product = await Product.findOne({ _id: req.params.id, seller: req.user._id });
    if (!product) return res.status(404).json({ message: "Product not found or not yours" });

    const fields = ["title", "description", "price", "category", "images", "stock", "tags", "isAvailable"];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) product[f] = req.body[f];
    });
    await product.save();
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

/**
 * DELETE /api/products/:id
 * Seller only — own products.
 */
router.delete("/:id", verifyFirebaseToken, requireSeller, async (req, res) => {
  try {
    const product = await Product.findOneAndDelete({ _id: req.params.id, seller: req.user._id });
    if (!product) return res.status(404).json({ message: "Product not found or not yours" });
    res.json({ message: "Product deleted" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
