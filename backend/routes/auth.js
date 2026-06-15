const express = require("express");
const router = express.Router();
const User = require("../models/User");
const { verifyFirebaseToken } = require("../middleware/auth");

/**
 * POST /api/auth/verify
 * Called by frontend after Firebase sign-in.
 * Verifies the token, upserts a MongoDB user, returns profile + MongoDB _id.
 */
router.post("/verify", verifyFirebaseToken, async (req, res) => {
  try {
    res.json({
      success: true,
      user: {
        _id: req.user._id,
        email: req.user.email,
        displayName: req.user.displayName,
        role: req.user.role,
        photoURL: req.user.photoURL,
        publicKey: req.user.publicKey,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * PATCH /api/auth/profile
 * Update display name, address, role (buyer → seller).
 */
router.patch("/profile", verifyFirebaseToken, async (req, res) => {
  try {
    const { displayName, address, role } = req.body;
    const allowed = {};
    if (displayName) allowed.displayName = displayName;
    if (address) allowed.address = address;
    // Only allow upgrading to seller (not to admin)
    if (role === "seller") allowed.role = "seller";

    const updated = await User.findByIdAndUpdate(req.user._id, allowed, {
      new: true,
      runValidators: true,
    });
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * PATCH /api/auth/publickey
 * Store the user's ECDH public key for E2E encryption.
 * The private key is NEVER sent here — it stays on the client.
 */
router.patch("/publickey", verifyFirebaseToken, async (req, res) => {
  try {
    const { publicKey } = req.body;
    if (!publicKey) return res.status(400).json({ message: "publicKey required" });

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { publicKey },
      { new: true }
    );
    res.json({ success: true, publicKey: user.publicKey });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * GET /api/auth/user/:userId
 * Fetch another user's public profile + public key (for E2E key exchange).
 */
router.get("/user/:userId", verifyFirebaseToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).select(
      "displayName photoURL email publicKey role"
    );
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
