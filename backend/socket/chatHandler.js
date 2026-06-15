const Message = require("../models/Message");
const User = require("../models/User");
const admin = require("firebase-admin");

const chatHandler = (io) => {
  const socketUsers = new Map();

  io.on("connection", (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // ── 1. Authenticate ───────────────────────────────────────────────
    socket.on("authenticate", async ({ token }) => {
      try {
        const decoded = await admin.auth().verifyIdToken(token);
        const user = await User.findOne({ firebaseUid: decoded.uid });
        if (!user) {
          socket.emit("auth_error", { message: "User not found" });
          return;
        }
        socketUsers.set(socket.id, user);
        socket.emit("authenticated", {
          userId: user._id.toString(),
          displayName: user.displayName,
        });
        console.log(`✅ Socket authenticated: ${user.displayName}`);
      } catch (err) {
        socket.emit("auth_error", { message: "Invalid token" });
      }
    });

    // ── 2. Join a product-specific buyer↔seller room ──────────────────
    socket.on("join_room", async ({ productId, otherUserId }) => {
      const user = socketUsers.get(socket.id);
      if (!user) {
        socket.emit("error", { message: "Authenticate first" });
        return;
      }

      const myId = user._id.toString();
      const participants = [myId, otherUserId].sort();
      const roomId = `${participants[0]}_${participants[1]}_${productId}`;

      socket.join(roomId);
      socket.currentRoom = roomId;
      socket.emit("room_joined", { roomId });
      console.log(`📦 ${user.displayName} joined room ${roomId}`);
    });

    // ── 3. Send encrypted message ──────────────────────────────────────
    socket.on("send_message", async (payload) => {
      const user = socketUsers.get(socket.id);
      if (!user) {
        socket.emit("error", { message: "Not authenticated" });
        return;
      }

      const { roomId, productId, ciphertext, iv, senderPublicKey, receiverId } = payload;

      // Basic validation
      if (!roomId || !productId || !ciphertext || !iv || !senderPublicKey) {
        socket.emit("error", { message: "Missing required fields" });
        return;
      }

      // Verify socket is in the claimed room
      if (!socket.rooms.has(roomId)) {
        socket.emit("error", { message: "Not in this room" });
        return;
      }

      try {
        // Persist encrypted message to MongoDB
        const message = await Message.create({
          productId,
          roomId,
          sender: user._id,
          senderName: user.displayName,
          ciphertext,
          iv,
          senderPublicKey,
        });

        const outbound = {
          _id: message._id,
          roomId,
          sender: {
            _id: user._id,
            displayName: user.displayName,
            photoURL: user.photoURL,
          },
          ciphertext,
          iv,
          senderPublicKey,
          createdAt: message.createdAt,
        };

        // Broadcast to all in room (including sender for confirmation)
        io.to(roomId).emit("receive_message", outbound);
      } catch (err) {
        console.error("Message save error:", err.message);
        socket.emit("error", { message: "Failed to deliver message" });
      }
    });

    // ── 4. Typing indicators ──────────────────────────────────────────
    socket.on("typing", ({ roomId, isTyping }) => {
      const user = socketUsers.get(socket.id);
      if (!user || !socket.rooms.has(roomId)) return;
      socket.to(roomId).emit("user_typing", {
        userId: user._id,
        displayName: user.displayName,
        isTyping,
      });
    });

    // ── 5. Read receipts ──────────────────────────────────────────────
    socket.on("mark_read", async ({ messageIds }) => {
      const user = socketUsers.get(socket.id);
      if (!user) return;
      await Message.updateMany(
        { _id: { $in: messageIds } },
        { $addToSet: { readBy: user._id } }
      );
    });

    // ── 6. Leave room (client navigates away from product page) ──────
    socket.on("leave_room", ({ roomId }) => {
      if (roomId) {
        socket.leave(roomId);
        const u = socketUsers.get(socket.id);
        console.log(`🚪 ${u?.displayName || "Socket"} left room ${roomId}`);
      }
    });

    // ── 7. Disconnect ────────────────────────────────────────────────
    socket.on("disconnect", () => {
      const user = socketUsers.get(socket.id);
      if (user) console.log(`🔌 Disconnected: ${user.displayName}`);
      socketUsers.delete(socket.id);
    });
  });
};

module.exports = chatHandler;
