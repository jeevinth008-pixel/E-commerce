import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, AlertTriangle } from 'lucide-react';
import { formatCurrency, resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function CartPage() {
  const { items, totalItems, totalAmount, loading, updateQuantity, removeItem, clearCart } = useCart();
  const { showToast } = useToast();
  const [busyId, setBusyId] = useState(null);
  const [clearing, setClearing] = useState(false);

  const hasStockIssue = items.some((item) => item.stock <= 0 || item.quantity > item.stock);

  const handleQtyChange = async (item, nextQty) => {
    setBusyId(item.id);
    try {
      await updateQuantity(item.id, nextQty);
    } catch (err) {
      showToast(err.message || 'Could not update quantity.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (itemId) => {
    setBusyId(itemId);
    try {
      await removeItem(itemId);
    } catch (err) {
      showToast(err.message || 'Could not remove item.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearCart = async () => {
    if (!window.confirm('Clear all items from your shopping cart?')) return;
    setClearing(true);
    try {
      await clearCart();
      showToast('Cart cleared.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not clear cart.', 'error');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1>Shopping Cart</h1>
          <p className="section-subtitle">
            {totalItems} item{totalItems === 1 ? '' : 's'} in your cart
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={clearing}
            onClick={handleClearCart}
          >
            <Trash2 size={14} />
            {clearing ? 'Clearing...' : 'Clear Cart'}
          </button>
        )}
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" />
          <p>Loading your cart...</p>
        </div>
      ) : items.length === 0 ? (
        <div className="state-box" style={{ marginBottom: 48 }}>
          <ShoppingBag size={44} style={{ margin: '0 auto', color: 'var(--primary)' }} />
          <h3>Your cart is empty</h3>
          <p>Explore our catalog and add items to get started.</p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: 14 }}>
            Browse Products <ArrowRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="two-col-layout">
          <div className="card">
            {items.map((item) => {
              const isBusy = busyId === item.id;
              return (
                <div key={item.id} className="cart-item">
                  <img
                    src={resolveImageUrl(item.image_url)}
                    alt={item.name}
                    className="cart-thumb"
                    onError={(e) => {
                      e.currentTarget.src = '/products/placeholder.svg';
                    }}
                  />

                  <div>
                    <Link
                      to={`/products/${item.product_id}`}
                      style={{ fontWeight: 700, fontSize: '1.02rem' }}
                    >
                      {item.name}
                    </Link>
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
                      {item.category_name} &bull; {formatCurrency(item.price)} each
                    </div>
                    {(item.stock <= 0 || item.quantity > item.stock) && (
                      <div
                        style={{
                          marginTop: 8,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '5px 10px',
                          borderRadius: 8,
                          background: 'var(--danger-bg)',
                          color: 'var(--danger)',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                        }}
                      >
                        <AlertTriangle size={14} />
                        {item.stock <= 0
                          ? 'Currently out of stock — please remove this item'
                          : `Only ${item.stock} left in stock`}
                        {item.stock > 0 && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ padding: '2px 8px', fontSize: '0.76rem' }}
                            disabled={isBusy}
                            onClick={() => handleQtyChange(item, item.stock)}
                          >
                            Set to {item.stock}
                          </button>
                        )}
                      </div>
                    )}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
                      <div className="qty-control">
                        <button
                          type="button"
                          disabled={isBusy || item.quantity <= 1}
                          onClick={() => handleQtyChange(item, item.quantity - 1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={14} />
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          disabled={isBusy || item.quantity >= item.stock}
                          onClick={() => handleQtyChange(item, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={14} />
                        </button>
                      </div>

                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={isBusy}
                        onClick={() => handleRemove(item.id)}
                      >
                        <Trash2 size={14} />
                        Remove
                      </button>
                    </div>
                  </div>

                  <div style={{ textAlign: 'right', fontWeight: 800, fontSize: '1.05rem' }}>
                    {formatCurrency(item.subtotal)}
                  </div>
                </div>
              );
            })}
          </div>

          <aside className="card">
            <h2 style={{ margin: '0 0 18px', fontSize: '1.25rem' }}>Order Summary</h2>
            <div className="summary-row">
              <span>Items ({totalItems})</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
            <div className="summary-row">
              <span>Delivery</span>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>Free</span>
            </div>
            <div className="summary-row">
              <span>Payment Method</span>
              <span>Cash on Delivery</span>
            </div>

            <div className="summary-total">
              <span>Total</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>

            {hasStockIssue ? (
              <button type="button" className="btn btn-primary btn-lg btn-block" disabled style={{ marginTop: 20 }}>
                Resolve Stock Issues to Checkout
              </button>
            ) : (
              <Link to="/checkout" className="btn btn-primary btn-lg btn-block" style={{ marginTop: 20 }}>
                Proceed to Checkout <ArrowRight size={18} />
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
