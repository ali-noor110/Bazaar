import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../utils/api";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import ChatBox from "../components/ChatBox";
import "./ProductDetail.css";

export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const { user } = useAuth();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    api.get(`/api/products/${id}`)
      .then((data) => { setProduct(data); setLoading(false); })
      .catch(() => { navigate("/"); });
  }, [id]);

  if (loading) return <div className="loading-center" style={{ minHeight: "60vh" }}><div className="spinner" /></div>;
  if (!product) return null;

  const isOwnProduct = user && product.seller?._id?.toString() === user._id?.toString();

  const handleAddToCart = () => {
    addItem(product, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="product-detail-page page-enter">
      <div className="container">
        <button className="btn btn-ghost back-btn" onClick={() => navigate(-1)}>
          ← Back
        </button>

        <div className="detail-grid">
          {/* ── Images ── */}
          <div className="detail-images">
            <div className="main-img-wrap">
              {product.images?.[activeImg] ? (
                <img src={product.images[activeImg]} alt={product.title} className="main-img" />
              ) : (
                <div className="img-placeholder">📦</div>
              )}
            </div>
            {product.images?.length > 1 && (
              <div className="img-thumbs">
                {product.images.map((img, i) => (
                  <img
                    key={i}
                    src={img}
                    className={`img-thumb ${i === activeImg ? "active" : ""}`}
                    onClick={() => setActiveImg(i)}
                    alt=""
                  />
                ))}
              </div>
            )}
          </div>

          {/* ── Info ── */}
          <div className="detail-info">
            <span className="badge badge-amber">{product.category}</span>
            <h1 style={{ marginTop: 12, fontSize: "1.75rem" }}>{product.title}</h1>
            <p className="detail-seller">
              Sold by <strong>{product.seller?.displayName || product.sellerName}</strong>
            </p>

            <div className="detail-price">
              <span className="price" style={{ fontSize: "2rem" }}>${product.price.toFixed(2)}</span>
              <span className={`stock-tag ${product.stock === 0 ? "out" : ""}`}>
                {product.stock === 0 ? "Out of Stock" : `${product.stock} in stock`}
              </span>
            </div>

            <p className="detail-desc">{product.description}</p>

            {product.tags?.length > 0 && (
              <div className="detail-tags">
                {product.tags.map((t) => (
                  <span key={t} className="tag-chip">{t}</span>
                ))}
              </div>
            )}

            {!isOwnProduct && product.stock > 0 && (
              <div className="add-to-cart-section">
                <div className="qty-control">
                  <button onClick={() => setQty(Math.max(1, qty - 1))} className="qty-btn">−</button>
                  <span className="qty-val">{qty}</span>
                  <button onClick={() => setQty(Math.min(product.stock, qty + 1))} className="qty-btn">+</button>
                </div>
                <button className="btn btn-primary add-btn" onClick={handleAddToCart}>
                  {added ? "✓ Added!" : "Add to Cart"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ── Chat ── */}
        {!isOwnProduct && (
          <div className="chat-section">
            <h3>💬 Chat with Seller</h3>
            <p className="chat-desc">
              Ask questions about this product directly — all messages are{" "}
              <span className="e2e-badge">End-to-End Encrypted</span>
            </p>
            <ChatBox
              product={product}
              otherUserId={product.seller?._id}
              otherUserPublicKey={product.seller?.publicKey}
            />
          </div>
        )}
      </div>
    </div>
  );
}
