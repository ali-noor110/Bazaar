import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import "./ProductCard.css";

const CATEGORY_ICONS = {
  "Electronics": "⚡",
  "Clothing & Fashion": "👗",
  "Books & Stationery": "📚",
  "Home & Garden": "🏡",
  "Sports & Outdoors": "⚽",
  "Beauty & Personal Care": "✨",
  "Toys & Games": "🎮",
  "Food & Groceries": "🛒",
  "Automotive": "🚗",
  "Health & Wellness": "💊",
};

export default function ProductCard({ product }) {
  const { addItem } = useCart();

  const image = product.images?.[0] || null;
  const icon = CATEGORY_ICONS[product.category] || "📦";

  return (
    <div className="product-card card">
      <Link to={`/products/${product._id}`} className="product-img-wrap">
        {image ? (
          <img src={image} alt={product.title} className="product-img" loading="lazy" />
        ) : (
          <div className="product-img-placeholder">
            <span style={{ fontSize: 48 }}>{icon}</span>
          </div>
        )}
        <span className="product-category-chip">{product.category}</span>
      </Link>

      <div className="product-body">
        <Link to={`/products/${product._id}`} className="product-title">
          {product.title}
        </Link>
        <p className="product-seller">by {product.sellerName || "Seller"}</p>

        <div className="product-footer">
          <span className="price">${product.price.toFixed(2)}</span>
          <button
            className="btn btn-primary add-cart-btn"
            onClick={() => addItem(product)}
            disabled={product.stock === 0}
          >
            {product.stock === 0 ? "Out of stock" : "+ Cart"}
          </button>
        </div>
      </div>
    </div>
  );
}
