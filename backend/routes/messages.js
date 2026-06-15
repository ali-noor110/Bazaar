const express = require("express");
const router = express.Router();
const Message = require("../models/Message");
const Product = require("../models/Product");
const User = require("../models/User");
const { verifyFirebaseToken } = require("../middleware/auth");

/**
 * GET /api/messages/seller/rooms
 * Returns all unique buyer conversations across all of a seller's products.
 * Each room entry includes: productId, productTitle, buyerId, buyerName,
 * buyerPublicKey, lastMessage (encrypted), lastMessageAt, unreadCount.
 */
router.get("/seller/rooms", verifyFirebaseToken, async (req, res) => {
  try {
    // Find all products owned by this seller
    const myProducts = await Product.find({ seller: req.user._id }).select("_id title");
    const myProductIds = myProducts.map((p) => p._id);

    if (!myProductIds.length) return res.json([]);

    // Aggregate: find all unique rooms across seller's products, excluding
    // rooms where the seller themselves is the only participant
    const rooms = await Message.aggregate([
      { $match: { productId: { $in: myProductIds } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: "$roomId",
          productId: { $first: "$productId" },
          lastMessage: { $first: "$ciphertext" },
          lastMessageAt: { $first: "$createdAt" },
          participants: { $addToSet: "$sender" },
          totalMessages: { $sum: 1 },
        },
      },
      { $sort: { lastMessageAt: -1 } },
    ]);

    // For each room, work out which participant is the buyer
    const myId = req.user._id.toString();
    const enriched = await Promise.all(
      rooms.map(async (room) => {
        const product = myProducts.find((p) => p._id.toString() === room.productId.toString());
        // The buyer is whoever is NOT the seller
        const buyerObjId = room.participants.find((p) => p.toString() !== myId);
        if (!buyerObjId) return null;

        const buyer = await User.findById(buyerObjId).select("displayName email publicKey");
        if (!buyer) return null;

        return {
          roomId: room._id,
          productId: room.productId,
          productTitle: product?.title || "Unknown product",
          buyerId: buyer._id,
          buyerName: buyer.displayName || buyer.email,
          buyerPublicKey: buyer.publicKey,
          lastMessageAt: room.lastMessageAt,
          totalMessages: room.totalMessages,
        };
      })
    );

    res.json(enriched.filter(Boolean));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * GET /api/messages/:productId/:otherUserId
 * Returns encrypted message history for a buyer↔seller room on a product.
 */
router.get("/:productId/:otherUserId", verifyFirebaseToken, async (req, res) => {
  try {
    const myId = req.user._id.toString();
    const otherId = req.params.otherUserId;
    const productId = req.params.productId;

    const participants = [myId, otherId].sort();
    const roomId = `${participants[0]}_${participants[1]}_${productId}`;

    const messages = await Message.find({ roomId })
      .sort({ createdAt: 1 })
      .limit(200)
      .populate("sender", "displayName photoURL");

    res.json({ roomId, messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
