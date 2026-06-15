import { useEffect, useState, useCallback } from "react";
import { api } from "../utils/api";
import ProductCard from "../components/ProductCard";
import "./Home.css";

const CATEGORIES = [
  "Electronics", "Clothing & Fashion", "Books & Stationery",
  "Home & Garden", "Sports & Outdoors", "Beauty & Personal Care",
  "Toys & Games", "Food & Groceries", "Automotive", "Health & Wellness",
];

const CATEGORY_ICONS = {
  "Electronics": "⚡", "Clothing & Fashion": "👗", "Books & Stationery": "📚",
  "Home & Garden": "🏡", "Sports & Outdoors": "⚽", "Beauty & Personal Care": "✨",
  "Toys & Games": "🎮", "Food & Groceries": "🛒", "Automotive": "🚗", "Health & Wellness": "💊",
};

export default function Home() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const [sort, setSort] = useState("createdAt");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [searchInput, setSearchInput] = useState("");

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page,
        limit: 16,
        sort,
        ...(search && { search }),
        ...(activeCategory && { category: activeCategory }),
      });
      const data = await api.get(`/api/products?${params}`);
      setProducts(data.products);
      setPagination(data.pagination);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, activeCategory, sort, page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleCategory = (cat) => {
    setActiveCategory((prev) => (prev === cat ? "" : cat));
    setPage(1);
  };

  return (
    <div className="home-page page-enter">
      {/* ── Hero ── */}
      <div className="hero">
        <div className="container hero-inner">
          <h1 className="hero-title">
            Discover & Buy<br/>
            <span className="accent-text">Anything You Need</span>
          </h1>
          <p className="hero-sub">
            Secure marketplace with end-to-end encrypted seller chat
          </p>
          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              className="input search-input"
              placeholder="Search products, brands, categories…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
      </div>

      <div className="container shop-body">
        {/* ── Categories ── */}
        <section className="categories-section">
          <h3 className="section-label">10 Categories</h3>
          <div className="categories-grid">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`category-chip ${activeCategory === cat ? "active" : ""}`}
                onClick={() => handleCategory(cat)}
              >
                <span className="cat-icon">{CATEGORY_ICONS[cat]}</span>
                <span className="cat-name">{cat}</span>
              </button>
            ))}
          </div>
        </section>

        {/* ── Controls ── */}
        <div className="shop-controls">
          <div className="results-info">
            {loading ? "Loading…" : `${pagination.total || 0} products`}
            {activeCategory && (
              <span className="filter-tag">
                {activeCategory}
                <button onClick={() => setActiveCategory("")}>×</button>
              </span>
            )}
            {search && (
              <span className="filter-tag">
                "{search}"
                <button onClick={() => { setSearch(""); setSearchInput(""); }}>×</button>
              </span>
            )}
          </div>
          <select
            className="select sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
          >
            <option value="createdAt">Newest</option>
            <option value="price_asc">Price: Low → High</option>
            <option value="price_desc">Price: High → Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {/* ── Grid ── */}
        {loading ? (
          <div className="loading-center"><div className="spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <span>🔍</span>
            <p>No products found</p>
            <button className="btn btn-ghost" onClick={() => { setSearch(""); setSearchInput(""); setActiveCategory(""); }}>
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid-products">
            {products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}

        {/* ── Pagination ── */}
        {pagination.pages > 1 && (
          <div className="pagination">
            {Array.from({ length: pagination.pages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                className={`page-btn ${page === p ? "active" : ""}`}
                onClick={() => setPage(p)}
              >
                {p}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
