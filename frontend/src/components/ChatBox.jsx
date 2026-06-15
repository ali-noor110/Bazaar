import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { useAuth } from "../context/AuthContext";
import { encryptMessage, decryptMessage } from "../utils/crypto";
import { api } from "../utils/api";
import "./ChatBox.css";

// Module-level singleton — one socket connection for the whole app lifetime
let socketInstance = null;
let isSocketAuthenticated = false;

function getSocket() {
  if (!socketInstance) {
    socketInstance = io(import.meta.env.VITE_API_URL || "", { autoConnect: false });
    socketInstance.on("disconnect", () => { isSocketAuthenticated = false; });
  }
  return socketInstance;
}

/**
 * ChatBox works for BOTH buyers and sellers.
 *
 * Buyer on product page:
 *   otherUserId       = seller._id
 *   otherUserPublicKey = seller.publicKey
 *
 * Seller in dashboard viewing a buyer conversation:
 *   otherUserId       = buyer._id
 *   otherUserPublicKey = buyer.publicKey
 */
export default function ChatBox({ product, otherUserId, otherUserPublicKey }) {
  const { user, firebaseUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [otherTyping, setOtherTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeout = useRef(null);
  const roomIdRef = useRef(null);
  const socket = getSocket();

  // ── Load History ─────────────────────────────────────────────────────────────
  const loadHistory = useCallback(async () => {
    if (!user || !otherUserId) return;
    try {
      const [otherUser, data] = await Promise.all([
        api.get(`/api/auth/user/${otherUserId}`),
        api.get(`/api/messages/${product._id}/${otherUserId}`),
      ]);
      roomIdRef.current = data.roomId;
      const otherPublicKey = otherUser.publicKey ? JSON.parse(otherUser.publicKey) : null;

      const decrypted = await Promise.all(
        data.messages.map(async (msg) => {
          try {
            const senderId = msg.sender?._id || msg.sender;
            const isMe = senderId?.toString() === user._id?.toString();
            // ECDH: my sent messages → decrypt with recipient's public key
            //       their messages   → decrypt with sender's public key (stored in msg)
            const pubKey = isMe ? otherPublicKey : JSON.parse(msg.senderPublicKey);
            if (!pubKey) throw new Error("Missing public key");
            const text = await decryptMessage(msg.ciphertext, msg.iv, pubKey);
            return { ...msg, text, decrypted: true };
          } catch {
            return { ...msg, text: "[Encrypted message — key unavailable]", decrypted: false };
          }
        })
      );
      setMessages(decrypted);
    } catch (e) {
      console.error("Failed to load chat history:", e.message);
    } finally {
      setLoading(false);
    }
  }, [product._id, user, otherUserId]);

  // ── Socket Setup ─────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user || !firebaseUser) return;

    const joinRoom = () => {
      socket.emit("join_room", { productId: product._id, otherUserId });
    };

    const authenticate = async () => {
      const token = await firebaseUser.getIdToken();
      socket.emit("authenticate", { token });
    };

    socket.off("connect");
    socket.off("authenticated");
    socket.off("room_joined");
    socket.off("receive_message");
    socket.off("user_typing");
    socket.off("chat_disconnect");

    socket.on("connect", async () => {
      setConnected(true);
      isSocketAuthenticated = false;
      await authenticate();
    });

    socket.on("authenticated", () => {
      isSocketAuthenticated = true;
      joinRoom();
    });

    socket.on("room_joined", ({ roomId }) => {
      roomIdRef.current = roomId;
      loadHistory();
    });

    socket.on("receive_message", async (msg) => {
      try {
        const senderId = msg.sender?._id || msg.sender;
        const isMe = senderId?.toString() === user._id?.toString();
        // My echoed message → use otherUserPublicKey (recipient's key was used to encrypt)
        // Their message     → use senderPublicKey stored in the message
        const pubKey = isMe
          ? JSON.parse(otherUserPublicKey)
          : JSON.parse(msg.senderPublicKey);
        const text = await decryptMessage(msg.ciphertext, msg.iv, pubKey);
        setMessages((prev) => {
          if (prev.find((m) => m._id?.toString() === msg._id?.toString())) return prev;
          return [...prev, { ...msg, text, decrypted: true }];
        });
      } catch {
        setMessages((prev) => {
          if (prev.find((m) => m._id?.toString() === msg._id?.toString())) return prev;
          return [...prev, { ...msg, text: "[Encrypted]", decrypted: false }];
        });
      }
    });

    socket.on("user_typing", ({ isTyping }) => setOtherTyping(isTyping));
    socket.on("chat_disconnect", () => setConnected(false));

    if (socket.connected && isSocketAuthenticated) {
      setConnected(true);
      joinRoom();
    } else if (socket.connected && !isSocketAuthenticated) {
      setConnected(true);
      authenticate();
    } else {
      socket.connect();
    }

    return () => {
      if (roomIdRef.current) socket.emit("leave_room", { roomId: roomIdRef.current });
      clearTimeout(typingTimeout.current);
      socket.off("connect");
      socket.off("authenticated");
      socket.off("room_joined");
      socket.off("receive_message");
      socket.off("user_typing");
      socket.off("chat_disconnect");
    };
  }, [user, firebaseUser, product._id, otherUserId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, otherTyping]);

  // ── Send ────────────────────────────────────────────────────────────────────
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !otherUserPublicKey || !connected) return;

    const plaintext = input.trim();
    setInput("");

    try {
      const recipientPubKey = JSON.parse(otherUserPublicKey);
      const { ciphertext, iv, senderPublicKey } = await encryptMessage(plaintext, recipientPubKey);
      socket.emit("send_message", {
        roomId: roomIdRef.current,
        productId: product._id,
        ciphertext,
        iv,
        senderPublicKey,
        receiverId: otherUserId,
      });
    } catch (err) {
      console.error("Encrypt/send error:", err.message);
    }
  };

  // ── Typing indicator ────────────────────────────────────────────────────────
  const handleInputChange = (e) => {
    setInput(e.target.value);
    if (!roomIdRef.current) return;
    socket.emit("typing", { roomId: roomIdRef.current, isTyping: true });
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      socket.emit("typing", { roomId: roomIdRef.current, isTyping: false });
    }, 1500);
  };

  if (!user) {
    return (
      <div className="chat-login-prompt">
        <p>Sign in to chat with the seller.</p>
      </div>
    );
  }

  if (!otherUserPublicKey) {
    return (
      <div className="chat-login-prompt">
        <p>The other user has not set up E2E encryption yet.</p>
      </div>
    );
  }

  return (
    <div className="chatbox">
      <div className="chatbox-header">
        <div className="chatbox-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          </svg>
          Chat with Seller
        </div>
        <span className="e2e-badge">End-to-End Encrypted</span>
        <span className={`chat-status ${connected ? "online" : "offline"}`}>
          {connected ? "● Live" : "○ Offline"}
        </span>
      </div>

      <div className="chatbox-messages">
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : messages.length === 0 ? (
          <div className="chat-empty">
            <span>🔒</span>
            <p>Start a secure conversation about this product</p>
            <small>Messages are end-to-end encrypted</small>
          </div>
        ) : (
          messages.map((msg, i) => {
            const isMe = (msg.sender?._id?.toString() || msg.sender?.toString()) === user._id?.toString();
            return (
              <div key={msg._id || i} className={`chat-msg ${isMe ? "me" : "them"}`}>
                {!isMe && (
                  <div className="msg-avatar">
                    {(msg.sender?.displayName || msg.senderName || "S")[0].toUpperCase()}
                  </div>
                )}
                <div className="msg-bubble">
                  <p>{msg.text}</p>
                  <span className="msg-time">
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    {!msg.decrypted && " 🔴"}
                  </span>
                </div>
              </div>
            );
          })
        )}
        {otherTyping && (
          <div className="chat-msg them">
            <div className="msg-avatar">S</div>
            <div className="msg-bubble typing-dots">
              <span /><span /><span />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chatbox-input" onSubmit={sendMessage}>
        <input
          type="text"
          className="input"
          placeholder="Type a message… (E2E encrypted)"
          value={input}
          onChange={handleInputChange}
          disabled={!connected}
          style={{ borderRadius: "8px 0 0 8px", borderRight: "none" }}
        />
        <button
          type="submit"
          className="btn btn-primary"
          disabled={!input.trim() || !connected}
          style={{ borderRadius: "0 8px 8px 0", padding: "0 18px" }}
        >
          Send
        </button>
      </form>
    </div>
  );
}
