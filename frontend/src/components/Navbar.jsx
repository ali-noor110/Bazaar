import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import "./Navbar.css";

export default function Navbar() {
  const { user, logout, isSeller } = useAuth();
  const { totalItems } = useCart();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">ＢＺ</span>
          <span className="logo-text">Bazaar</span>
        </Link>

        <div className="navbar-links">
          <Link to="/" className="nav-link">Shop</Link>
          {isSeller && <Link to="/seller" className="nav-link">Dashboard</Link>}
          {user && <Link to="/orders" className="nav-link">Orders</Link>}
        </div>

        <div className="navbar-right">
          <Link to="/cart" className="cart-btn">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
            </svg>
            {totalItems > 0 && <span className="cart-count">{totalItems}</span>}
          </Link>

          {user ? (
            <div className="user-menu">
              <div className="user-avatar">
                {user.displayName?.[0]?.toUpperCase() || "U"}
              </div>
              <div className="user-dropdown">
                <div className="user-info">
                  <strong>{user.displayName}</strong>
                  <span>{user.email}</span>
                  <span className="badge badge-amber">{user.role}</span>
                </div>
                <hr />
                <button onClick={handleLogout} className="dropdown-item">Sign out</button>
              </div>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary" style={{ padding: "8px 18px", fontSize: 13 }}>
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
