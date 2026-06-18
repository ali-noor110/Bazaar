require("dotenv").config();
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const connectDB = require("./config/db");
const initFirebase = require("./config/firebase");
const chatHandler = require("./socket/chatHandler");

// Routes
const authRoutes = require("./routes/auth");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const messageRoutes = require("./routes/messages");

// ── Init ─────────────────────────────────────────────────────────────────────
connectDB();
initFirebase();

const app = express();
const httpServer = http.createServer(app);

// ── CORS Helper ───────────────────────────────────────────────────────────────
const allowedOrigins = ["http://localhost:5173", process.env.CLIENT_URL].filter(Boolean);
const checkOrigin = (origin, callback) => {
  // Allow requests with no origin (like mobile apps or curl)
  if (!origin) return callback(null, true);
  
  const isAllowed = 
    allowedOrigins.includes(origin) || 
    origin.endsWith(".vercel.app") || 
    origin.startsWith("http://localhost:");
    
  if (isAllowed) {
    callback(null, true);
  } else {
    callback(new Error(`Origin ${origin} not allowed by CORS`));
  }
};

// ── Socket.io ─────────────────────────────────────────────────────────────────
const io = new Server(httpServer, {
  cors: {
    origin: checkOrigin,
    methods: ["GET", "POST"],
    credentials: true,
  },
});
chatHandler(io);

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: checkOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));

// ── REST Routes ───────────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/messages", messageRoutes);

// Health check
app.get("/api/health", (_req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
);

// 404 fallback
app.use((_req, res) => res.status(404).json({ message: "Route not found" }));

// Global error handler — catches anything thrown inside route handlers
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

// Catch unhandled promise rejections so the server doesn't crash silently
process.on("unhandledRejection", (reason) => {
  console.error("⚠️  Unhandled rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("💥 Uncaught exception:", err);
  process.exit(1);
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`\n🚀 Bazaar Server running on http://localhost:${PORT}`);
  console.log(`   WebSocket (socket.io) active on same port\n`);
});
