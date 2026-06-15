const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    // Firebase UID — primary link between Firebase Auth and our DB
    firebaseUid: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true },
    displayName: { type: String, default: "" },
    photoURL: { type: String, default: "" },
    role: {
      type: String,
      enum: ["buyer", "seller", "admin"],
      default: "buyer",
    },
    // E2E Encryption: ECDH public key (JWK format, stored as string)
    // Private key stays ONLY on the client (never sent to server)
    publicKey: { type: String, default: null },
    address: {
      street: String,
      city: String,
      country: String,
      postalCode: String,
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
