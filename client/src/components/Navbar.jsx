import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  ShoppingCart,
  Package,
  Shield,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [searchTerm, setSearchTerm] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    setMobileOpen(false);
    navigate(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : '/products');
  };

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    showToast('Signed out successfully.', 'info');
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setMobileOpen(false)}>
          <span className="brand-icon">
            <ShoppingBag size={20} />
          </span>
          <span>ShopEase</span>
        </Link>

        <form className="nav-search" onSubmit={handleSearch}>
          <Search size={17} className="nav-search-icon" />
          <input
            type="search"
            placeholder="Search products, categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            aria-label="Search products"
          />
        </form>

        <nav className="nav-links">
          <NavLink to="/products" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Shop
          </NavLink>

          {isAuthenticated && (
            <NavLink to="/orders" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Package size={16} />
              Orders
            </NavLink>
          )}

          {isAdmin && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Shield size={16} />
              Admin
            </NavLink>
          )}

          <NavLink
            to="/cart"
            className={({ isActive }) => `nav-link nav-cart-btn ${isActive ? 'active' : ''}`}
            aria-label="Shopping cart"
          >
            <ShoppingCart size={18} />
            <span>Cart</span>
            {totalItems > 0 && <span className="cart-badge">{totalItems}</span>}
          </NavLink>

          {isAuthenticated ? (
            <>
              <span className="nav-user-pill">
                <User size={15} />
                <span>{user.name.split(' ')[0]}</span>
                {isAdmin && <span className="role-pill">Admin</span>}
              </span>
              <button type="button" className="nav-link" onClick={handleLogout}>
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                <LogIn size={16} />
                Login
              </NavLink>
              <Link to="/register" className="btn btn-primary btn-sm">
                <UserPlus size={15} />
                Sign Up
              </Link>
            </>
          )}
        </nav>

        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <div className={`mobile-drawer ${mobileOpen ? 'open' : ''}`}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <input
            type="search"
            className="text-input"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            Go
          </button>
        </form>

        <Link to="/products" className="nav-link" onClick={() => setMobileOpen(false)}>
          Shop Catalog
        </Link>
        <Link to="/cart" className="nav-link" onClick={() => setMobileOpen(false)}>
          <ShoppingCart size={16} />
          Cart ({totalItems})
        </Link>
        {isAuthenticated ? (
          <>
            <Link to="/orders" className="nav-link" onClick={() => setMobileOpen(false)}>
              <Package size={16} />
              My Orders
            </Link>
            {isAdmin && (
              <Link to="/admin" className="nav-link" onClick={() => setMobileOpen(false)}>
                <Shield size={16} />
                Admin Dashboard
              </Link>
            )}
            <button type="button" className="nav-link" onClick={handleLogout}>
              <LogOut size={16} />
              Logout ({user.name})
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link" onClick={() => setMobileOpen(false)}>
              <LogIn size={16} />
              Login
            </Link>
            <Link to="/register" className="btn btn-primary" onClick={() => setMobileOpen(false)}>
              Create Account
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
