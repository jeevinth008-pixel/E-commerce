import { IndianRupee, ShoppingBag, Package, Users, AlertTriangle } from 'lucide-react';
import { formatCurrency, formatDate } from '../../api/client';

export default function AdminOverview({ data, onNavigateTab }) {
  const stats = data?.stats || { totalSales: 0, totalOrders: 0, totalProducts: 0, totalUsers: 0 };
  const recentOrders = data?.recentOrders || [];
  const lowStockProducts = data?.lowStockProducts || [];

  return (
    <div>
      <div className="section-header" style={{ marginBottom: 24 }}>
        <div>
          <h2>Dashboard Overview</h2>
          <p className="section-subtitle">Real-time store performance, orders, and inventory health.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Sales</span>
            <div className="stat-icon"><IndianRupee size={20} /></div>
          </div>
          <div className="stat-value">{formatCurrency(stats.totalSales)}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Orders</span>
            <div className="stat-icon"><ShoppingBag size={20} /></div>
          </div>
          <div className="stat-value">{stats.totalOrders}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Total Products</span>
            <div className="stat-icon"><Package size={20} /></div>
          </div>
          <div className="stat-value">{stats.totalProducts}</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-top">
            <span className="stat-label">Registered Users</span>
            <div className="stat-icon"><Users size={20} /></div>
          </div>
          <div className="stat-value">{stats.totalUsers}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 22 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.08rem' }}>Recent Orders</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('orders')}>
              View All
            </button>
          </div>
          {recentOrders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>No orders placed yet.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Status</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order) => (
                    <tr key={order.id}>
                      <td><strong>#{order.id}</strong></td>
                      <td>
                        <div>{order.customer_name}</div>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {formatDate(order.created_at)}
                        </div>
                      </td>
                      <td>
                        <span className={`status-badge status-${order.status}`}>{order.status}</span>
                      </td>
                      <td><strong>{formatCurrency(order.total_amount)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ margin: 0, fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} color="var(--warning)" /> Low Stock Watch
            </h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigateTab('products')}>
              Manage
            </button>
          </div>
          {lowStockProducts.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>All products have healthy inventory.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Stock</th>
                  </tr>
                </thead>
                <tbody>
                  {lowStockProducts.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.category_name}</td>
                      <td>
                        <span className={`status-badge ${p.stock <= 5 ? 'status-Cancelled' : 'status-Pending'}`}>
                          {p.stock} left
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
