import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { api } from "../utils/api";
import "./Orders.css";

const STATUS_STYLES = {
  pending:   { cls: "badge-amber",   label: "Pending" },
  confirmed: { cls: "badge-info",    label: "Confirmed" },
  shipped:   { cls: "badge-info",    label: "Shipped" },
  delivered: { cls: "badge-success", label: "Delivered" },
  cancelled: { cls: "badge-danger",  label: "Cancelled" },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchParams] = useSearchParams();
  const placedId = searchParams.get("placed");

  useEffect(() => {
    api.get("/api/orders/my")
      .then((data) => setOrders(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="orders-page page-enter">
      <div className="container">
        {placedId && (
          <div className="order-success">
            <span>🎉</span>
            <div>
              <strong>Order Placed Successfully!</strong>
              <p>Your order has been confirmed and payment processed.</p>
            </div>
          </div>
        )}

        <h2 style={{ marginBottom: 28 }}>My Orders</h2>

        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <span>📦</span>
            <p>No orders yet</p>
            <Link to="/" className="btn btn-primary">Start Shopping</Link>
          </div>
        ) : (
          <div className="orders-list">
            {orders.map((order) => {
              const st = STATUS_STYLES[order.status] || STATUS_STYLES.pending;
              const isNew = order._id === placedId;
              return (
                <div key={order._id} className={`order-card card ${isNew ? "new" : ""}`}>
                  <div className="order-header">
                    <div>
                      <p className="order-id">Order #{order._id.slice(-8).toUpperCase()}</p>
                      <p className="order-date">{new Date(order.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                      <span className="price">${order.totalAmount.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="order-items">
                    {order.items.map((item, i) => (
                      <div key={i} className="order-item">
                        <div className="order-item-img">
                          {item.image ? (
                            <img src={item.image} alt={item.title} />
                          ) : (
                            <span>📦</span>
                          )}
                        </div>
                        <div className="order-item-info">
                          <span className="order-item-title">{item.title}</span>
                          <span className="order-item-qty">× {item.quantity}</span>
                        </div>
                        <span className="order-item-price">${(item.price * item.quantity).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="order-footer">
                    <div className="shipping-info">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>
                      </svg>
                      {order.shippingAddress.city}, {order.shippingAddress.country}
                    </div>
                    <div className="payment-info">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>
                      </svg>
                      {order.payment.transactionId}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
