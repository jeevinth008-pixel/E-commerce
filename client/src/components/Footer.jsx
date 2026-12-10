import { Link } from 'react-router-dom';
import { ShoppingBag, ShieldCheck, Truck, Banknote } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand" style={{ marginBottom: 10 }}>
              <span className="brand-icon">
                <ShoppingBag size={18} />
              </span>
              <span>ShopEase</span>
            </Link>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: 340, margin: '8px 0 0' }}>
              Curated everyday essentials across electronics, fashion, home living, and active gear.
              Built for fast browsing, seamless checkout, and reliable Cash on Delivery.
            </p>
          </div>

          <div>
            <h4>Shop</h4>
            <ul className="footer-links">
              <li><Link to="/products">All Products</Link></li>
              <li><Link to="/products?category=electronics">Electronics</Link></li>
              <li><Link to="/products?category=fashion">Fashion</Link></li>
              <li><Link to="/products?category=home-living">Home &amp; Living</Link></li>
            </ul>
          </div>

          <div>
            <h4>Account &amp; Support</h4>
            <ul className="footer-links">
              <li><Link to="/cart">Shopping Cart</Link></li>
              <li><Link to="/orders">Track Orders</Link></li>
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Create Account</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>&copy; {new Date().getFullYear()} ShopEase. All rights reserved.</span>
          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Truck size={15} /> Express Delivery
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Banknote size={15} /> Cash on Delivery
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={15} /> Secure Checkout
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
