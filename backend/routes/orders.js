const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const Product = require("../models/Product");
const { verifyFirebaseToken, requireSeller } = require("../middleware/auth");

/**
 * POST /api/orders
 * Buyer places an order (mock payment — always succeeds).
 */
router.post("/", verifyFirebaseToken, async (req, res) => {
  try {
    const { items, shippingAddress } = req.body;
    if (!items?.length) return res.status(400).json({ message: "No items in cart" });

    // Validate each product and compute totals
    const resolvedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) return res.status(404).json({ message: `Product ${item.productId} not found` });
      if (!product.isAvailable || product.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for "${product.title}"` });
      }
      resolvedItems.push({
        product: product._id,
        title: product.title,
        price: product.price,
        quantity: item.quantity,
        image: product.images?.[0] || "",
        seller: product.seller,
      });
      totalAmount += product.price * item.quantity;

      // Decrement stock
      await Product.findByIdAndUpdate(product._id, {
        $inc: { stock: -item.quantity, totalSales: item.quantity },
      });
    }

    const order = await Order.create({
      buyer: req.user._id,
      items: resolvedItems,
      totalAmount,
      shippingAddress,
      payment: { status: "paid", transactionId: `TXN-${Date.now()}` },
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

/**
 * GET /api/orders/my
 * Buyer: all their orders.
 */
router.get("/my", verifyFirebaseToken, async (req, res) => {
  try {
    const orders = await Order.find({ buyer: req.user._id })
      .sort({ createdAt: -1 })
      .populate("items.product", "title images");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * GET /api/orders/seller
 * Seller: orders containing their products.
 */
router.get("/seller", verifyFirebaseToken, requireSeller, async (req, res) => {
  try {
    const orders = await Order.find({ "items.seller": req.user._id })
      .sort({ createdAt: -1 })
      .populate("buyer", "displayName email");
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * GET /api/orders/:id
 * Owner (buyer) or seller of item.
 */
router.get("/:id", verifyFirebaseToken, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("buyer", "displayName email")
      .populate("items.product", "title images");
    if (!order) return res.status(404).json({ message: "Order not found" });

    const isBuyer = order.buyer._id.toString() === req.user._id.toString();
    const isSeller = order.items.some((i) => i.seller?.toString() === req.user._id.toString());
    if (!isBuyer && !isSeller) {
      return res.status(403).json({ message: "Access denied" });
    }
    res.json(order);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * PATCH /api/orders/:id/status
 * Seller updates order status.
 */
router.patch("/:id/status", verifyFirebaseToken, requireSeller, async (req, res) => {
  try {
    const { status } = req.body;
    const order = await Order.findOne({
      _id: req.params.id,
      "items.seller": req.user._id,
    });
    if (!order) return res.status(404).json({ message: "Order not found" });
    order.status = status;
    await order.save();
    res.json(order);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
