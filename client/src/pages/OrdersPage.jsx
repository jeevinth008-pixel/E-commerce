import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, MapPin, Banknote, XCircle } from 'lucide-react';
import { api, formatCurrency, formatDate, resolveImageUrl } from '../api/client';
import OrderStatusTracker from '../components/OrderStatusTracker';
import { useToast } from '../context/ToastContext';

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);
  const { showToast } = useToast();

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.get('/orders');
      setOrders(data.orders || []);
    } catch (err) {
      setError(err.message || 'Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const data = await api.patch(`/orders/${orderId}/cancel`, {});
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast(data.message || 'Order cancelled.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not cancel order.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>My Orders</h1>
        <p className="section-subtitle">Track order status and review your purchase history.</p>
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" />
          <p>Loading your orders...</p>
        </div>
      ) : error ? (
        <div className="state-box">
          <h3>Could not load orders</h3>
          <p>{error}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="state-box" style={{ marginBottom: 48 }}>
          <Package size={44} style={{ margin: '0 auto', color: 'var(--primary)' }} />
          <h3>No orders yet</h3>
          <p>When you place an order, you can track every step right here.</p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: 14 }}>
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 20, marginBottom: 56 }}>
          {orders.map((order) => (
            <article key={order.id} className="card">
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  paddingBottom: 16,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>Order #{order.id}</div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                    Placed on {formatDate(order.created_at)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span className={`status-badge status-${order.status}`}>{order.status}</span>
                  <span style={{ fontWeight: 800, fontSize: '1.12rem' }}>
                    {formatCurrency(order.total_amount)}
                  </span>
                  {order.status === 'Pending' && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={cancellingId === order.id}
                      onClick={() => handleCancelOrder(order.id)}
                    >
                      <XCircle size={14} />
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  )}
                </div>
              </div>

              <OrderStatusTracker status={order.status} />

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: 18,
                  marginTop: 18,
                }}
              >
                <div>
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Items Ordered
                  </h4>
                  <div style={{ display: 'grid', gap: 10 }}>
                    {(order.items || []).map((item) => (
                      <div
                        key={item.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 12 }}
                      >
                        <img
                          src={resolveImageUrl(item.product_image)}
                          alt={item.product_name}
                          className="table-thumb"
                          onError={(e) => {
                            e.currentTarget.src = '/products/placeholder.svg';
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.product_name}</div>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {formatCurrency(item.unit_price)} &times; {item.quantity}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>
                          {formatCurrency(item.subtotal)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 style={{ margin: '0 0 10px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                    Delivery &amp; Payment
                  </h4>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'grid', gap: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                      <MapPin size={16} style={{ marginTop: 2, flexShrink: 0, color: 'var(--primary)' }} />
                      <div>
                        <strong>{order.customer_name}</strong> ({order.customer_phone})
                        <div>
                          {order.shipping_address}, {order.city}, {order.state} {order.postal_code},{' '}
                          {order.country}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Banknote size={16} color="var(--primary)" />
                      <span>{order.payment_method}</span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
