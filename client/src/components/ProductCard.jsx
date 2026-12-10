import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart } from 'lucide-react';
import { formatCurrency, resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function ProductCard({ product }) {
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);

  const outOfStock = Number(product.stock) <= 0;

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart.', 'info');
      navigate('/login');
      return;
    }

    setAdding(true);
    try {
      await addToCart(product.id, 1);
    } catch (err) {
      showToast(err.message || 'Could not add item to cart.', 'error');
    } finally {
      setAdding(false);
    }
  };

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image-wrap">
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.name}
          onError={(e) => {
            e.currentTarget.src = '/products/placeholder.svg';
          }}
        />
        {outOfStock ? (
          <span className="product-badge out">Out of Stock</span>
        ) : product.is_featured ? (
          <span className="product-badge">Featured</span>
        ) : null}
      </Link>

      <div className="product-card-body">
        <span className="product-category">{product.category_name}</span>
        <Link to={`/products/${product.id}`} className="product-title">
          {product.name}
        </Link>
        <p className="product-desc">{product.description}</p>

        <div className="product-card-footer">
          <div>
            <span className="product-price">{formatCurrency(product.price)}</span>
            <span className="stock-note">
              {outOfStock ? 'Unavailable' : `${product.stock} in stock`}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={outOfStock || adding}
            onClick={handleAddToCart}
          >
            <ShoppingCart size={15} />
            {adding ? 'Adding...' : outOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
