import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { api } from "../utils/api";
import "./Checkout.css";

export default function Checkout() {
  const { items, totalPrice, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    fullName: user?.displayName || "",
    street: "",
    city: "",
    country: "Pakistan",
    postalCode: "",
    // Mock payment fields
    cardNumber: "4242 4242 4242 4242",
    expiry: "12/28",
    cvv: "123",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!items.length) return;
    setError("");
    setLoading(true);
    try {
      const order = await api.post("/api/orders", {
        items: items.map((i) => ({ productId: i._id, quantity: i.quantity })),
        shippingAddress: {
          fullName: form.fullName,
          street: form.street,
          city: form.city,
          country: form.country,
          postalCode: form.postalCode,
        },
      });
      clearCart();
      navigate(`/orders?placed=${order._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (!items.length) {
    navigate("/cart");
    return null;
  }

  return (
    <div className="checkout-page page-enter">
      <div className="container">
        <h2 style={{ marginBottom: 32 }}>Checkout</h2>
        <form className="checkout-layout" onSubmit={handleSubmit}>
          <div className="checkout-left">
            {/* Shipping */}
            <div className="checkout-section card">
              <h3>📦 Shipping Address</h3>
              <div className="form-group">
                <label>Full Name</label>
                <input className="input" value={form.fullName} onChange={set("fullName")} required />
              </div>
              <div className="form-group">
                <label>Street Address</label>
                <input className="input" placeholder="123 Main Street" value={form.street} onChange={set("street")} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input className="input" placeholder="Karachi" value={form.city} onChange={set("city")} required />
                </div>
                <div className="form-group">
                  <label>Postal Code</label>
                  <input className="input" placeholder="75500" value={form.postalCode} onChange={set("postalCode")} required />
                </div>
              </div>
              <div className="form-group">
                <label>Country</label>
                <input className="input" value={form.country} onChange={set("country")} required />
              </div>
            </div>

            {/* Mock Payment */}
            <div className="checkout-section card">
              <h3>💳 Payment (Mock)</h3>
              <div className="mock-payment-note">
                <span>⚠️</span> This is a demonstration. No real payment is processed.
              </div>
              <div className="form-group">
                <label>Card Number</label>
                <input className="input" value={form.cardNumber} onChange={set("cardNumber")} placeholder="4242 4242 4242 4242" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Expiry</label>
                  <input className="input" value={form.expiry} onChange={set("expiry")} placeholder="MM/YY" />
                </div>
                <div className="form-group">
                  <label>CVV</label>
                  <input className="input" value={form.cvv} onChange={set("cvv")} placeholder="123" />
                </div>
              </div>
            </div>
          </div>

          {/* Order summary */}
          <div className="checkout-right">
            <div className="card" style={{ padding: 24 }}>
              <h3>Order Summary</h3>
              <div className="co-items">
                {items.map((item) => (
                  <div key={item._id} className="co-item">
                    <span>{item.title} × {item.quantity}</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div style={{ borderTop: "1px solid var(--border-soft)", marginTop: 16, paddingTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <strong style={{ fontFamily: "var(--font-display)" }}>Total</strong>
                  <span className="price" style={{ fontSize: "1.3rem" }}>${totalPrice.toFixed(2)}</span>
                </div>
              </div>
              {error && <p className="form-error">{error}</p>}
              <button type="submit" className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 20, padding: 14, fontSize: 15 }} disabled={loading}>
                {loading ? "Placing Order…" : "Place Order"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
