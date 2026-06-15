const mongoose = require("mongoose");

/**
 * Message Model — End-to-End Encrypted Chat
 *
 * The server NEVER sees plaintext. Each message document stores:
 *  - ciphertext  : AES-GCM encrypted payload (base64)
 *  - iv          : Initialisation vector (base64), unique per message
 *  - senderPublicKey : JWK public key of sender (for key exchange replay on load)
 *
 * Decryption happens exclusively on the client using the recipient's private key
 * + sender's public key to re-derive the ECDH shared secret.
 */
const messageSchema = new mongoose.Schema(
  {
    // The product whose page this chat belongs to
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    // Participants: [buyerId, sellerId]
    roomId: {
      type: String,
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderName: { type: String },
    ciphertext: { type: String, required: true },
    iv: { type: String, required: true },
    senderPublicKey: { type: String, required: true },
    readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

messageSchema.index({ productId: 1, createdAt: 1 });
messageSchema.index({ roomId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
