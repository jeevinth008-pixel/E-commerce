import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Truck,
  Banknote,
  ShieldCheck,
  Headphones,
  Search,
  PackageOpen,
} from 'lucide-react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function HomePage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/categories')
      .then((data) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (search.trim()) params.set('search', search.trim());
    if (sort) params.set('sort', sort);

    api
      .get(`/products?${params.toString()}`)
      .then((data) => {
        if (active) setProducts(data.products || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, search, sort]);

  return (
    <div className="container">
      {/* Promotional Hero Banner */}
      <section className="hero">
        <div className="hero-grid">
          <div>
            <div className="hero-badge">
              <Sparkles size={15} />
              <span>Season Spotlight &bull; New Arrivals Live</span>
            </div>
            <h1>Smart Everyday Essentials, Delivered to Your Door.</h1>
            <p>
              Discover curated tech, minimalist fashion, home workspace upgrades, and outdoor gear—all
              backed by real-time stock tracking and hassle-free Cash on Delivery.
            </p>
            <div className="hero-actions">
              <a href="#catalog" className="btn btn-lg btn-hero-white">
                Explore Catalog <ArrowRight size={18} />
              </a>
              <Link to="/products?featured=true" className="btn btn-lg btn-hero-ghost">
                Featured Picks
              </Link>
            </div>
          </div>

          <div className="hero-feature-card">
            <div className="hero-stat-row">
              <Truck size={22} />
              <div>
                <div style={{ fontWeight: 700 }}>Fast Dispatch</div>
                <div style={{ fontSize: '0.84rem', color: '#e0e7ff' }}>
                  Track every step from Pending to Delivered
                </div>
              </div>
            </div>
            <div className="hero-stat-row">
              <Banknote size={22} />
              <div>
                <div style={{ fontWeight: 700 }}>Cash on Delivery</div>
                <div style={{ fontSize: '0.84rem', color: '#e0e7ff' }}>
                  Zero upfront card fees—pay smoothly at delivery
                </div>
              </div>
            </div>
            <div className="hero-stat-row">
              <ShieldCheck size={22} />
              <div>
                <div style={{ fontWeight: 700 }}>Verified Inventory</div>
                <div style={{ fontSize: '0.84rem', color: '#e0e7ff' }}>
                  Live stock protection on every single order
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Value Propositions */}
      <section className="highlights-grid">
        <div className="highlight-card">
          <div className="highlight-icon"><Truck size={20} /></div>
          <div>
            <h3>Reliable Shipping</h3>
            <p>Live order status tracking from confirmation to doorstep.</p>
          </div>
        </div>
        <div className="highlight-card">
          <div className="highlight-icon"><Banknote size={20} /></div>
          <div>
            <h3>Cash on Delivery</h3>
            <p>Simple pay-on-arrival checkout with instant order confirmation.</p>
          </div>
        </div>
        <div className="highlight-card">
          <div className="highlight-icon"><ShieldCheck size={20} /></div>
          <div>
            <h3>Protected Accounts</h3>
            <p>Encrypted passwords and private user-scoped carts &amp; orders.</p>
          </div>
        </div>
        <div className="highlight-card">
          <div className="highlight-icon"><Headphones size={20} /></div>
          <div>
            <h3>Curated Quality</h3>
            <p>Handpicked electronics, fashion, home, and fitness gear.</p>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog">
        <div className="section-header">
          <div>
            <h2>Shop Our Collection</h2>
            <p className="section-subtitle">
              Browse {products.length} product{products.length === 1 ? '' : 's'} across our curated categories
            </p>
          </div>
          <Link to="/products" className="btn btn-secondary btn-sm">
            Full Catalog View <ArrowRight size={15} />
          </Link>
        </div>

        <div className="filter-bar">
          <div className="category-pills">
            <button
              type="button"
              className={`pill-btn ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`pill-btn ${selectedCategory === cat.slug ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="filter-controls" style={{ flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', minWidth: 210 }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="search"
                className="text-input"
                style={{ paddingLeft: 36 }}
                placeholder="Filter by name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select-input"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Newest Arrivals</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <p>Loading products...</p>
          </div>
        ) : error ? (
          <div className="state-box">
            <h3>Could not load products</h3>
            <p>{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="state-box">
            <PackageOpen size={40} style={{ margin: '0 auto', color: 'var(--primary)' }} />
            <h3>No matching products found</h3>
            <p>Try clearing your search or choosing another category.</p>
            <button
              type="button"
              className="btn btn-secondary"
              style={{ marginTop: 12 }}
              onClick={() => {
                setSelectedCategory('all');
                setSearch('');
              }}
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
