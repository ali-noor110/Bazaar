import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import "./Cart.css";

export default function Cart() {
  const { items, removeItem, updateQty, totalPrice, totalItems, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  if (items.length === 0) {
    return (
      <div className="cart-page page-enter">
        <div className="container">
          <div className="empty-cart">
            <span>🛒</span>
            <h2>Your cart is empty</h2>
            <p>Browse our marketplace and find something you love.</p>
            <Link to="/" className="btn btn-primary">Start Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page page-enter">
      <div className="container">
        <h2 style={{ marginBottom: 32 }}>Your Cart ({totalItems} items)</h2>

        <div className="cart-layout">
          <div className="cart-items">
            {items.map((item) => (
              <div key={item._id} className="cart-item card">
                <div className="cart-item-img">
                  {item.images?.[0] ? (
                    <img src={item.images[0]} alt={item.title} />
                  ) : (
                    <span>📦</span>
                  )}
                </div>
                <div className="cart-item-info">
                  <Link to={`/products/${item._id}`} className="cart-item-title">{item.title}</Link>
                  <p className="cart-item-cat">{item.category}</p>
                  <span className="price">${item.price.toFixed(2)}</span>
                </div>
                <div className="cart-item-controls">
                  <div className="qty-control" style={{ borderRadius: "8px" }}>
                    <button className="qty-btn" onClick={() => updateQty(item._id, item.quantity - 1)}>−</button>
                    <span className="qty-val">{item.quantity}</span>
                    <button className="qty-btn" onClick={() => updateQty(item._id, item.quantity + 1)}>+</button>
                  </div>
                  <span className="cart-item-subtotal">${(item.price * item.quantity).toFixed(2)}</span>
                  <button className="btn btn-ghost remove-btn" onClick={() => removeItem(item._id)}>✕</button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-summary card">
            <h3>Order Summary</h3>
            <div className="summary-rows">
              {items.map((item) => (
                <div key={item._id} className="summary-row">
                  <span>{item.title} × {item.quantity}</span>
                  <span>${(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="summary-divider" />
            <div className="summary-total">
              <span>Total</span>
              <span className="price">${totalPrice.toFixed(2)}</span>
            </div>
            <button
              className="btn btn-primary checkout-btn"
              onClick={() => {
                if (!user) { navigate("/login"); return; }
                navigate("/checkout");
              }}
            >
              Proceed to Checkout
            </button>
            <button className="btn btn-ghost" style={{ width: "100%", justifyContent: "center", marginTop: 10 }} onClick={clearCart}>
              Clear Cart
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
