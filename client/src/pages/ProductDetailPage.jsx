import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Minus,
  Plus,
  ShoppingCart,
  CheckCircle2,
  XCircle,
  Truck,
  Banknote,
} from 'lucide-react';
import { api, formatCurrency, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQuantity(1);

    api
      .get(`/products/${id}`)
      .then((data) => {
        if (active) setProduct(data.product);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Product not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleAdd = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.', 'info');
      navigate('/login');
      return;
    }

    setAdding(true);
    try {
      await addToCart(product.id, quantity);
    } catch (err) {
      showToast(err.message || 'Failed to add item to cart.', 'error');
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '48px 20px' }}>
        <div className="state-box">
          <div className="spinner" />
          <p>Loading product details...</p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container" style={{ padding: '48px 20px' }}>
        <div className="state-box">
          <h3>Product unavailable</h3>
          <p>{error || 'This product could not be found.'}</p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: 14 }}>
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const outOfStock = Number(product.stock) <= 0;

  return (
    <div className="container">
      <div className="breadcrumb">
        <Link to="/products" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={15} /> Back to Shop
        </Link>
        <span>/</span>
        <Link to={`/products?category=${product.category_slug}`}>{product.category_name}</Link>
        <span>/</span>
        <span style={{ color: 'var(--text)' }}>{product.name}</span>
      </div>

      <div className="detail-card">
        <div className="detail-image-box">
          <img
            src={resolveImageUrl(product.image_url)}
            alt={product.name}
            onError={(e) => {
              e.currentTarget.src = '/products/placeholder.svg';
            }}
          />
        </div>

        <div className="detail-info">
          <span className="product-category">{product.category_name}</span>
          <h1>{product.name}</h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {outOfStock ? (
              <span className="status-badge status-Cancelled">
                <XCircle size={14} /> Out of Stock
              </span>
            ) : (
              <span className="status-badge status-Delivered">
                <CheckCircle2 size={14} /> In Stock ({product.stock} available)
              </span>
            )}
          </div>

          <div className="detail-price">{formatCurrency(product.price)}</div>

          <p className="detail-description">{product.description}</p>

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, marginBottom: 24 }}>
            <div className="qty-control">
              <button
                type="button"
                aria-label="Decrease quantity"
                disabled={outOfStock || quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                <Minus size={16} />
              </button>
              <span>{quantity}</span>
              <button
                type="button"
                aria-label="Increase quantity"
                disabled={outOfStock || quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              >
                <Plus size={16} />
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={outOfStock || adding}
              onClick={handleAdd}
              style={{ flex: 1, minWidth: 200 }}
            >
              <ShoppingCart size={18} />
              {adding ? 'Adding to Cart...' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>
          </div>

          <div
            style={{
              borderTop: '1px solid var(--border)',
              paddingTop: 18,
              display: 'grid',
              gap: 10,
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Banknote size={18} color="var(--primary)" />
              <span>Cash on Delivery available at checkout</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Truck size={18} color="var(--primary)" />
              <span>Real-time order tracking from Pending to Delivered</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
