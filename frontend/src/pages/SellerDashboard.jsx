import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useAuth } from "../context/AuthContext";
import ChatBox from "../components/ChatBox";
import "./SellerDashboard.css";

const CATEGORIES = [
  "Electronics", "Clothing & Fashion", "Books & Stationery",
  "Home & Garden", "Sports & Outdoors", "Beauty & Personal Care",
  "Toys & Games", "Food & Groceries", "Automotive", "Health & Wellness",
];

const EMPTY_FORM = {
  title: "", description: "", price: "", category: CATEGORIES[0],
  images: "", stock: "", tags: "", isAvailable: true,
};

const STATUS_OPTIONS = ["pending", "confirmed", "shipped", "delivered", "cancelled"];

export default function SellerDashboard() {
  const { user, isSeller } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState("products");
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null); // { roomId, productId, productTitle, buyerId, buyerName, buyerPublicKey }
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editing, setEditing] = useState(null); // product _id being edited
  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (!isSeller) { navigate("/"); return; }
    fetchAll();
  }, [isSeller]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      // Fetch products and orders together — these must succeed
      const [prods, ords] = await Promise.all([
        api.get("/api/products/seller/mine"),
        api.get("/api/orders/seller"),
      ]);
      setProducts(prods);
      setOrders(ords);
    } catch (e) {
      console.error("Dashboard load error:", e);
    } finally {
      setLoading(false);
    }

    // Fetch chats separately — failure here doesn't break the dashboard
    try {
      const chatRooms = await api.get("/api/messages/seller/rooms");
      console.log("Chat rooms loaded:", chatRooms); // debug
      setChats(chatRooms);
    } catch (e) {
      console.error("Chats load error:", e.message);
    }
  };

  const set = (k) => (e) => setForm((p) => ({
    ...p, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
  }));

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setFormOpen(true); setError(""); };
  const openEdit = (p) => {
    setEditing(p._id);
    setForm({
      title: p.title, description: p.description, price: p.price,
      category: p.category, images: p.images?.join(", ") || "",
      stock: p.stock, tags: p.tags?.join(", ") || "",
      isAvailable: p.isAvailable,
    });
    setFormOpen(true);
    setError("");
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true); setError("");
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        stock: Number(form.stock),
        images: form.images ? form.images.split(",").map((s) => s.trim()).filter(Boolean) : [],
        tags: form.tags ? form.tags.split(",").map((s) => s.trim()).filter(Boolean) : [],
      };
      if (editing) {
        const updated = await api.patch(`/api/products/${editing}`, payload);
        setProducts((prev) => prev.map((p) => p._id === editing ? updated : p));
        setSuccess("Product updated!");
      } else {
        const created = await api.post("/api/products", payload);
        setProducts((prev) => [created, ...prev]);
        setSuccess("Product created!");
      }
      setFormOpen(false);
      setEditing(null);
    } catch (err) { setError(err.message); }
    finally { setSaving(false); setTimeout(() => setSuccess(""), 3000); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this product?")) return;
    try {
      await api.delete(`/api/products/${id}`);
      setProducts((prev) => prev.filter((p) => p._id !== id));
      setSuccess("Deleted.");
      setTimeout(() => setSuccess(""), 2000);
    } catch (err) { setError(err.message); }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      const updated = await api.patch(`/api/orders/${orderId}/status`, { status });
      setOrders((prev) => prev.map((o) => o._id === orderId ? updated : o));
    } catch (err) { setError(err.message); }
  };

  const totalRevenue = orders.reduce((s, o) => {
    const mine = o.items.filter((i) => i.seller?.toString() === user?._id?.toString());
    return s + mine.reduce((ss, i) => ss + i.price * i.quantity, 0);
  }, 0);

  if (loading) return <div className="loading-center" style={{ minHeight: "60vh" }}><div className="spinner" /></div>;

  return (
    <div className="seller-page page-enter">
      <div className="container">
        <div className="seller-header">
          <div>
            <h2>Seller Dashboard</h2>
            <p className="seller-sub">Welcome back, <strong>{user?.displayName}</strong></p>
          </div>
          <button className="btn btn-primary" onClick={openCreate}>+ Add Product</button>
        </div>

        {/* ── Stats — Bootstrap grid ── */}
        <div className="row g-3 mb-4">
          {[
            { label: "Total Products", value: products.length, icon: "📦" },
            { label: "Total Orders", value: orders.length, icon: "🛒" },
            { label: "Revenue", value: `$${totalRevenue.toFixed(2)}`, icon: "💰" },
            { label: "Active Listings", value: products.filter((p) => p.isAvailable).length, icon: "✅" },
          ].map((s) => (
            <div key={s.label} className="col-6 col-md-3">
              <div className="stat-card card h-100">
                <span className="stat-icon">{s.icon}</span>
                <div>
                  <p className="stat-value">{s.value}</p>
                  <p className="stat-label">{s.label}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* ── Tabs ── */}
        <div className="dash-tabs">
          {["products", "orders", "chats"].map((t) => (
            <button key={t} className={`dash-tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {t === "products" ? `📦 Products (${products.length})`
                : t === "orders" ? `🛒 Orders (${orders.length})`
                  : `💬 Chats (${chats.length})`}
            </button>
          ))}
        </div>

        {success && <div className="success-toast">{success}</div>}
        {error && <p className="form-error" style={{ marginBottom: 16 }}>{error}</p>}

        {/* ── Products Tab ── */}
        {tab === "products" && (
          <div className="products-table-wrap">
            {products.length === 0 ? (
              <div className="empty-state">
                <span>📦</span>
                <p>No products yet</p>
                <button className="btn btn-primary" onClick={openCreate}>Add your first product</button>
              </div>
            ) : (
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Product</th><th>Category</th><th>Price</th>
                    <th>Stock</th><th>Status</th><th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        <div className="table-product">
                          <div className="table-product-img">
                            {p.images?.[0] ? <img src={p.images[0]} alt="" /> : "📦"}
                          </div>
                          <span>{p.title}</span>
                        </div>
                      </td>
                      <td><span className="badge badge-amber">{p.category}</span></td>
                      <td className="price">${p.price.toFixed(2)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <span className={`badge ${p.isAvailable ? "badge-success" : "badge-danger"}`}>
                          {p.isAvailable ? "Live" : "Hidden"}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="btn btn-ghost" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => openEdit(p)}>Edit</button>
                          <button className="btn btn-danger" style={{ padding: "5px 12px", fontSize: 12 }} onClick={() => handleDelete(p._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* ── Orders Tab ── */}
        {tab === "orders" && (
          <div className="orders-list">
            {orders.length === 0 ? (
              <div className="empty-state"><span>🛒</span><p>No orders yet</p></div>
            ) : orders.map((order) => (
              <div key={order._id} className="order-card card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12, gap: 12 }}>
                  <div>
                    <p style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 14 }}>
                      #{order._id.slice(-8).toUpperCase()}
                    </p>
                    <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 2 }}>
                      {new Date(order.createdAt).toLocaleDateString()} — {order.buyer?.displayName || order.buyer?.email}
                    </p>
                  </div>
                  <select
                    className="select"
                    value={order.status}
                    onChange={(e) => handleStatusChange(order._id, e.target.value)}
                    style={{ width: "auto", minWidth: 130, fontSize: 13 }}
                  >
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
                  </select>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {order.items.filter((i) => i.seller?.toString() === user?._id?.toString()).map((item, i) => (
                    <div key={i} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "var(--text-secondary)" }}>
                      <span>{item.title} × {item.quantity}</span>
                      <span className="price" style={{ fontSize: 13 }}>${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── Chats Tab ── */}
        {tab === "chats" && (
          <div className="chats-layout">
            {/* Conversation list */}
            <div className="chat-rooms-list">
              {chats.length === 0 ? (
                <div className="empty-state">
                  <span>💬</span>
                  <p>No buyer messages yet</p>
                  <small style={{ color: "var(--text-muted)", fontSize: 13 }}>
                    Buyers can message you from any product page
                  </small>
                </div>
              ) : chats.map((room) => (
                <div
                  key={room.roomId}
                  className={`chat-room-item ${activeChat?.roomId === room.roomId ? "active" : ""}`}
                  onClick={() => setActiveChat(room)}
                >
                  <div className="room-avatar">
                    {room.buyerName?.[0]?.toUpperCase() || "B"}
                  </div>
                  <div className="room-info">
                    <p className="room-buyer">{room.buyerName}</p>
                    <p className="room-product">re: {room.productTitle}</p>
                    <p className="room-time">
                      {new Date(room.lastMessageAt).toLocaleDateString([], {
                        day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"
                      })}
                    </p>
                  </div>
                  <span className="room-count">{room.totalMessages}</span>
                </div>
              ))}
            </div>

            {/* Chat window */}
            <div className="chat-window">
              {!activeChat ? (
                <div className="chat-window-empty">
                  <span>💬</span>
                  <p>Select a conversation to reply</p>
                </div>
              ) : (
                <>
                  <div className="chat-window-header">
                    <div>
                      <strong>{activeChat.buyerName}</strong>
                      <p>asking about: <em>{activeChat.productTitle}</em></p>
                    </div>
                    <button className="btn btn-ghost" style={{ fontSize: 12, padding: "5px 12px" }}
                      onClick={() => setActiveChat(null)}>
                      ✕ Close
                    </button>
                  </div>
                  <ChatBox
                    product={{ _id: activeChat.productId }}
                    otherUserId={activeChat.buyerId}
                    otherUserPublicKey={activeChat.buyerPublicKey}
                  />
                </>
              )}
            </div>
          </div>
        )}

        {/* ── Product Form Modal ── */}
        {formOpen && (
          <div className="modal-overlay" onClick={() => setFormOpen(false)}>
            <div className="modal-content card" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3>{editing ? "Edit Product" : "Add New Product"}</h3>
                <button className="modal-close" onClick={() => setFormOpen(false)}>✕</button>
              </div>
              <form onSubmit={handleSave} className="product-form">
                <div className="form-group">
                  <label>Title *</label>
                  <input className="input" value={form.title} onChange={set("title")} required />
                </div>
                <div className="form-group">
                  <label>Description *</label>
                  <textarea className="input" rows={3} value={form.description} onChange={set("description")} required />
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label>Price (USD) *</label>
                    <input className="input" type="number" min="0" step="0.01" value={form.price} onChange={set("price")} required />
                  </div>
                  <div className="form-group">
                    <label>Stock *</label>
                    <input className="input" type="number" min="0" value={form.stock} onChange={set("stock")} required />
                  </div>
                </div>
                <div className="form-group">
                  <label>Category *</label>
                  <select className="select" value={form.category} onChange={set("category")}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Image URLs (comma-separated)</label>
                  <input className="input" placeholder="https://…, https://…" value={form.images} onChange={set("images")} />
                </div>
                <div className="form-group">
                  <label>Tags (comma-separated)</label>
                  <input className="input" placeholder="wireless, sale, new" value={form.tags} onChange={set("tags")} />
                </div>
                <div className="form-group" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input type="checkbox" id="available" checked={form.isAvailable} onChange={set("isAvailable")} style={{ width: "auto" }} />
                  <label htmlFor="available" style={{ margin: 0, textTransform: "none", fontSize: 14 }}>Listed (visible to buyers)</label>
                </div>
                {error && <p className="form-error">{error}</p>}
                <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                  <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save Changes" : "Create Product"}</button>
                  <button type="button" className="btn btn-ghost" onClick={() => setFormOpen(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
