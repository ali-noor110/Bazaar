const admin = require("firebase-admin");
const User = require("../models/User");

/**
 * verifyFirebaseToken
 * Extracts the Bearer token from the Authorization header,
 * verifies it with Firebase Admin, then attaches (or creates)
 * the corresponding MongoDB User record to req.user.
 */
const verifyFirebaseToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "No token provided" });
    }

    const idToken = authHeader.split("Bearer ")[1];
    const decoded = await admin.auth().verifyIdToken(idToken);

    // Find or create user in MongoDB
    let user = await User.findOne({ firebaseUid: decoded.uid });
    if (!user) {
      user = await User.create({
        firebaseUid: decoded.uid,
        email: decoded.email || "",
        displayName: decoded.name || decoded.email?.split("@")[0] || "User",
        photoURL: decoded.picture || "",
      });
    }

    req.user = user;
    req.firebaseUid = decoded.uid;
    next();
  } catch (error) {
    console.error("Token verification error:", error.message);
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

/**
 * requireSeller
 * Must be used AFTER verifyFirebaseToken.
 */
const requireSeller = (req, res, next) => {
  if (req.user.role !== "seller" && req.user.role !== "admin") {
    return res.status(403).json({ message: "Seller access required" });
  }
  next();
};

module.exports = { verifyFirebaseToken, requireSeller };
