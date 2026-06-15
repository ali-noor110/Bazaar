# Bazaar — Chat-enabled Online Shopping System
**Computer Networks (BCY-4A) | Ali Noor Hussain (24i-2073) · Gotam Lal (24k-2047)**

---

## Project Overview

Bazaar is a full-stack e-commerce marketplace that allows buyers to browse products and **chat with sellers in real time**. The chat is fully **End-to-End Encrypted (E2EE)** using ECDH key exchange + AES-GCM — the server never sees plaintext messages.

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite, React Router, Socket.io-client |
| Backend | Node.js + Express |
| Database | MongoDB Atlas (Mongoose ODM) |
| Authentication | Firebase Auth (email/password) → verified by backend |
| Real-time Chat | Socket.io (WebSockets) |
| E2E Encryption | Web Crypto API — ECDH P-256 + AES-GCM 256-bit |
| Styling | Custom CSS (no framework), Syne + DM Sans fonts |

---

## Features

### Core (Proposal Requirements)

| # | Feature | Status |
|---|---------|--------|
| 1 | Firebase email/password sign-up & sign-in with backend token verification | ✅ |
| 2 | Product listing, search, and product detail pages | ✅ |
| 3 | Shopping cart and order placement flow (mock payment) | ✅ |
| 4 | Seller dashboard to add/manage products and view orders | ✅ |
| 5 | Real-time chat using socket.io with message persistence in MongoDB | ✅ |

### Proposal Annotation Requirements

| Annotation | Implementation |
|-----------|----------------|
| **End-to-end encryption** | ECDH P-256 key exchange + AES-GCM 256-bit encryption. Server stores only ciphertext + IV. |
| **10 categories of products** | Electronics, Clothing & Fashion, Books & Stationery, Home & Garden, Sports & Outdoors, Beauty & Personal Care, Toys & Games, Food & Groceries, Automotive, Health & Wellness |

---

## Project Structure

```
bazaar/
├── backend/
│   ├── config/
│   │   ├── db.js               # MongoDB connection
│   │   └── firebase.js         # Firebase Admin SDK init
│   ├── middleware/
│   │   └── auth.js             # verifyFirebaseToken + requireSeller
│   ├── models/
│   │   ├── User.js             # firebaseUid, role, publicKey (E2EE)
│   │   ├── Product.js          # 10 categories, full-text index
│   │   ├── Order.js            # items[], shippingAddress, mock payment
│   │   └── Message.js          # ciphertext, iv, senderPublicKey (E2EE)
│   ├── routes/
│   │   ├── auth.js             # /verify, /profile, /publickey
│   │   ├── products.js         # CRUD + seller-only guards
│   │   ├── orders.js           # place, view, update status
│   │   └── messages.js         # fetch encrypted history
│   ├── socket/
│   │   └── chatHandler.js      # Socket.io events (authenticate, join_room, send_message, typing)
│   ├── .env.example
│   ├── package.json
│   └── server.js               # Express + Socket.io entry point
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx / .css
    │   │   ├── ProductCard.jsx / .css
    │   │   ├── ChatBox.jsx / .css      # E2EE real-time chat UI
    │   │   └── ProtectedRoute.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx         # Firebase auth + DB user state
    │   │   └── CartContext.jsx         # Cart with localStorage persistence
    │   ├── pages/
    │   │   ├── Home.jsx / .css         # Shop with search + 10 category filters
    │   │   ├── Login.jsx / .css
    │   │   ├── Register.jsx            # Buyer or Seller registration
    │   │   ├── ProductDetail.jsx / .css # Product info + ChatBox
    │   │   ├── Cart.jsx / .css
    │   │   ├── Checkout.jsx / .css     # Shipping + mock payment
    │   │   ├── Orders.jsx / .css       # Buyer order history
    │   │   └── SellerDashboard.jsx / .css # Product CRUD + order management
    │   ├── utils/
    │   │   ├── api.js                  # Fetch wrapper with auto Auth header
    │   │   └── crypto.js               # ECDH + AES-GCM E2EE utilities
    │   ├── firebase.js
    │   ├── App.jsx
    │   ├── main.jsx
    │   └── index.css                   # Design system (dark luxury theme)
    ├── index.html
    ├── vite.config.js
    └── .env.example
```

---

## Setup Instructions

### Prerequisites
- Node.js v18+
- A free [MongoDB Atlas](https://cloud.mongodb.com) account
- A free [Firebase](https://firebase.google.com) project

---

### Step 1 — Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/) → Create project.
2. Enable **Authentication → Email/Password**.
3. Go to **Project Settings → General** → Add a Web App → copy the config values.
4. Go to **Project Settings → Service Accounts** → Generate new private key → download JSON.

---

### Step 2 — MongoDB Atlas Setup

1. Create a free cluster on [MongoDB Atlas](https://cloud.mongodb.com).
2. Create a database user with read/write access.
3. Whitelist your IP (or `0.0.0.0/0` for development).
4. Copy the connection string: `mongodb+srv://<user>:<pass>@cluster0.xxxxx.mongodb.net/bazaar`

---

### Step 3 — Backend Configuration

```bash
cd bazaar/backend
cp .env.example .env
```

Edit `.env`:

```env
MONGODB_URI=mongodb+srv://...your connection string...
PORT=5000
CLIENT_URL=http://localhost:5173

FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxx@your-project.iam.gserviceaccount.com
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...paste from downloaded JSON...\n-----END PRIVATE KEY-----\n"
```

> **Tip:** Copy `private_key`, `client_email`, and `project_id` from the downloaded Firebase service account JSON.

Install and run:

```bash
npm install
npm run dev        # uses nodemon — hot reload
# or
npm start          # production
```

Server starts on `http://localhost:5000`.

---

### Step 4 — Frontend Configuration

```bash
cd bazaar/frontend
cp .env.example .env
```

Edit `.env` with your Firebase Web App config:

```env
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abcdef

VITE_API_URL=http://localhost:5000
```

Install and run:

```bash
npm install
npm run dev
```

Frontend starts on `http://localhost:5173`.

---

## How It Works — Architecture

### Authentication Flow

```
Browser                      Backend (Node/Express)             Firebase Auth
  │                                  │                               │
  │── register(email, pass) ────────────────────────────────────────►│
  │◄── Firebase ID token ───────────────────────────────────────────│
  │── POST /api/auth/verify  ────────►│                              │
  │   {Authorization: Bearer token}   │── verifyIdToken() ──────────►│
  │                                  │◄── decoded UID ─────────────│
  │                                  │── findOrCreate User in MongoDB
  │◄── { _id, role, publicKey } ─────│
```

### E2E Encrypted Chat Flow

```
Buyer Browser                     Server (Socket.io)              Seller Browser
     │                                   │                               │
     │──── authenticate(token) ─────────►│ (verifies Firebase token)     │
     │──── join_room(productId, ...) ────►│                              │
     │                                   │◄─── join_room(...) ──────────│
     │                                   │                               │
     │  [ECDH key exchange via server]:  │                               │
     │  buyer fetches seller public key  │                               │
     │  derives shared AES-GCM key      │                               │
     │                                   │                               │
     │── send_message {                  │                               │
     │     ciphertext (AES-GCM),         │ stores encrypted              │
     │     iv, senderPublicKey           │──── receive_message ─────────►│
     │   } ─────────────────────────────►│ (server NEVER sees plaintext) │
     │                                   │                               │
     │                                   │ Seller derives same key using │
     │                                   │ buyer's public key + own      │
     │                                   │ private key → decrypts        │
```

**Key Derivation:** ECDH P-256 → shared secret → AES-GCM-256 key  
**Encryption:** AES-GCM with a fresh random 96-bit IV per message  
**Private keys:** Stored in `localStorage` only — never transmitted

---

## API Endpoints

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/verify` | Token | Verify Firebase token, create/link MongoDB user |
| PATCH | `/api/auth/profile` | Token | Update name, address, role |
| PATCH | `/api/auth/publickey` | Token | Register ECDH public key |
| GET | `/api/auth/user/:id` | Token | Get user public profile + public key |

### Products
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/products` | — | List/search products (`?search=&category=&sort=&page=`) |
| GET | `/api/products/categories` | — | Get all 10 categories |
| GET | `/api/products/:id` | — | Product detail |
| POST | `/api/products` | Seller | Create product |
| PATCH | `/api/products/:id` | Seller | Update own product |
| DELETE | `/api/products/:id` | Seller | Delete own product |
| GET | `/api/products/seller/mine` | Seller | My products |

### Orders
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/orders` | Buyer | Place order (mock payment) |
| GET | `/api/orders/my` | Buyer | My orders |
| GET | `/api/orders/seller` | Seller | Orders containing my products |
| GET | `/api/orders/:id` | Owner | Order detail |
| PATCH | `/api/orders/:id/status` | Seller | Update order status |

### Messages
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/messages/:productId/:otherUserId` | Token | Encrypted chat history |

### Socket.io Events

| Event (emit) | Payload | Description |
|---|---|---|
| `authenticate` | `{ token }` | Verify Firebase token on socket |
| `join_room` | `{ productId, otherUserId }` | Join buyer↔seller room |
| `send_message` | `{ roomId, productId, ciphertext, iv, senderPublicKey }` | Send encrypted msg |
| `typing` | `{ roomId, isTyping }` | Typing indicator |
| `mark_read` | `{ messageIds }` | Mark messages read |

| Event (on) | Description |
|---|---|
| `authenticated` | Socket auth success |
| `room_joined` | Room join success + roomId |
| `receive_message` | New encrypted message |
| `user_typing` | Other user typing state |
| `auth_error` / `error` | Error events |

---

## Work Contributions

### Member A — Ali Noor Hussain (Backend & WebSockets)
- Express APIs and MongoDB schemas (`User`, `Product`, `Order`, `Message`)
- Firebase token verification endpoint and user linking
- Socket.io server: `authenticate`, `join_room`, `send_message`, `typing`, `mark_read`
- E2EE: Message model storing only ciphertext/IV, server-side encryption contract

### Member B — Gotam Lal (Frontend & Firebase)
- Firebase Auth integration on frontend: sign-in, sign-up, token passing
- `AuthContext` + `CartContext` React state management
- Product pages, cart UI, seller dashboard, chat UI
- `crypto.js`: ECDH key generation/import, shared key derivation, AES-GCM encrypt/decrypt
- Responsive dark-theme design system

### Both
- Testing workflows: auth flows, order placement, chat E2EE
- Integration of frontend ↔ backend ↔ socket

---

## CN Concepts Demonstrated

| Concept | Where |
|---------|-------|
| **WebSockets (TCP persistent)** | Socket.io — `chatHandler.js`, `ChatBox.jsx` |
| **End-to-End Encryption** | ECDH + AES-GCM — `crypto.js`, `Message.js` |
| **Client-Server Architecture** | Express REST API + React SPA |
| **Token-based Auth (Bearer)** | Firebase JWT in `Authorization` header |
| **Room-based Multicast** | Socket.io rooms: `productId_buyerId_sellerId` |
| **Message Persistence** | Encrypted messages stored in MongoDB |
| **Real-time Bidirectional** | Socket.io duplex channel for chat + typing |

---

## References

1. **Socket.IO Documentation** — Real-time bidirectional event-based communication.  
   https://socket.io/docs/v4/

2. **Web Cryptography API (W3C)** — `SubtleCrypto` interface: ECDH key agreement, AES-GCM encryption.  
   https://www.w3.org/TR/WebCryptoAPI/

3. **Firebase Authentication Documentation** — Email/password sign-in, ID token verification.  
   https://firebase.google.com/docs/auth

4. **Mongoose v8 Documentation** — MongoDB object modeling for Node.js.  
   https://mongoosejs.com/docs/

5. **RFC 7748** — Elliptic Curves for Diffie-Hellman Key Agreement (ECDH, Curve P-256).  
   https://datatracker.ietf.org/doc/html/rfc7748

6. **NIST SP 800-38D** — Recommendation for Block Cipher Modes of Operation: GCM and GMAC (AES-GCM).  
   https://csrc.nist.gov/publications/detail/sp/800-38d/final

7. **Express.js Documentation** — Fast, unopinionated, minimalist web framework for Node.js.  
   https://expressjs.com/

8. **React Documentation** — The library for web and native user interfaces.  
   https://react.dev/

9. **Vite Documentation** — Next generation frontend tooling.  
   https://vitejs.dev/

10. **MongoDB Atlas Documentation** — Cloud-hosted MongoDB service.  
    https://www.mongodb.com/docs/atlas/
