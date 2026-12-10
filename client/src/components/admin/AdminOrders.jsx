import { useState } from 'react';
import { Eye, Search, X } from 'lucide-react';
import { api, formatCurrency, formatDate } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const ORDER_STATUSES = ['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

export default function AdminOrders({ orders, onRefresh }) {
  const { showToast } = useToast();
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const normalizedSearch = search.trim().toLowerCase();
  const filtered = orders.filter((o) => {
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchesSearch =
      !normalizedSearch ||
      String(o.id) === normalizedSearch ||
      (o.customer_name || '').toLowerCase().includes(normalizedSearch) ||
      (o.customer_email || '').toLowerCase().includes(normalizedSearch);
    return matchesStatus && matchesSearch;
  });

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    try {
      const data = await api.patch(`/admin/orders/${orderId}/status`, { status: nextStatus });
      showToast(data.message || 'Order status updated.', 'success');
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(data.order);
      }
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Failed to update status.', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Customer Orders</h2>
          <p className="section-subtitle">View order details and update fulfillment statuses.</p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', minWidth: 220 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="search"
              className="text-input"
              style={{ paddingLeft: 34 }}
              placeholder="Search order # or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter orders by status"
          >
            <option value="all">All Statuses ({orders.length})</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Customer</th>
                <th>Date</th>
                <th>Items</th>
                <th>Total</th>
                <th>Status</th>
                <th>Update Status</th>
                <th style={{ textAlign: 'right' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No orders match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((order) => (
                  <tr key={order.id}>
                    <td><strong>#{order.id}</strong></td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{order.customer_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{order.customer_email}</div>
                    </td>
                    <td>{formatDate(order.created_at)}</td>
                    <td>{(order.items || []).reduce((sum, i) => sum + Number(i.quantity), 0)}</td>
                    <td><strong>{formatCurrency(order.total_amount)}</strong></td>
                    <td>
                      <span className={`status-badge status-${order.status}`}>{order.status}</span>
                    </td>
                    <td>
                      <select
                        className="select-input"
                        style={{ minWidth: 135, padding: '6px 10px', fontSize: '0.84rem' }}
                        value={order.status}
                        disabled={updatingId === order.id}
                        onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setSelectedOrder(order)}
                      >
                        <Eye size={14} /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedOrder && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div className="modal-header">
              <h2>Order #{selectedOrder.id} Details</h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setSelectedOrder(null)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 14, fontSize: '0.92rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`status-badge status-${selectedOrder.status}`}>{selectedOrder.status}</span>
                <strong>{formatCurrency(selectedOrder.total_amount)}</strong>
              </div>

              <div style={{ padding: 14, borderRadius: 12, background: 'var(--surface-muted)' }}>
                <div><strong>Customer:</strong> {selectedOrder.customer_name} ({selectedOrder.customer_email})</div>
                <div><strong>Phone:</strong> {selectedOrder.customer_phone}</div>
                <div>
                  <strong>Address:</strong> {selectedOrder.shipping_address}, {selectedOrder.city},{' '}
                  {selectedOrder.state} {selectedOrder.postal_code}, {selectedOrder.country}
                </div>
                <div><strong>Payment:</strong> {selectedOrder.payment_method}</div>
              </div>

              <div>
                <h4 style={{ margin: '0 0 8px' }}>Order Items</h4>
                {(selectedOrder.items || []).map((item) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 0',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <span>{item.product_name} &times; {item.quantity}</span>
                    <strong>{formatCurrency(item.subtotal)}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
