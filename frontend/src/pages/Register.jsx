import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Auth.css";

export default function Register() {
  const [form, setForm] = useState({ displayName: "", email: "", password: "", confirm: "", role: "buyer" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { register, upgradeToSeller } = useAuth();
  const navigate = useNavigate();

  const set = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await register(form.email, form.password, form.displayName);
      if (form.role === "seller") {
        await upgradeToSeller();
      }
      navigate("/");
    } catch (err) {
      setError(err.message.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page page-enter">
      <div className="auth-card card">
        <div className="auth-header">
          <div className="auth-logo">ＢＺ</div>
          <h2>Join Bazaar</h2>
          <p>Create your account</p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Full Name</label>
            <input type="text" className="input" placeholder="Ali Noor Hussain" value={form.displayName} onChange={set("displayName")} required />
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" className="input" placeholder="you@example.com" value={form.email} onChange={set("email")} required />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" className="input" placeholder="Min. 6 characters" value={form.password} onChange={set("password")} required />
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input type="password" className="input" placeholder="••••••••" value={form.confirm} onChange={set("confirm")} required />
          </div>
          <div className="form-group">
            <label>Account Type</label>
            <div className="role-toggle">
              {["buyer", "seller"].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`role-btn ${form.role === r ? "active" : ""}`}
                  onClick={() => setForm((p) => ({ ...p, role: r }))}
                >
                  {r === "buyer" ? "🛍 Buyer" : "🏪 Seller"}
                </button>
              ))}
            </div>
          </div>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary auth-btn" disabled={loading}>
            {loading ? "Creating account…" : "Create Account"}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
