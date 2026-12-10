import { useCallback, useEffect, useState } from 'react';
import { LayoutDashboard, Package, Tags, ClipboardList, Users } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import AdminOverview from '../components/admin/AdminOverview';
import AdminProducts from '../components/admin/AdminProducts';
import AdminCategories from '../components/admin/AdminCategories';
import AdminOrders from '../components/admin/AdminOrders';
import AdminUsers from '../components/admin/AdminUsers';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Products', icon: Package },
  { id: 'categories', label: 'Categories', icon: Tags },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'users', label: 'Users', icon: Users },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [statsData, setStatsData] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [statsRes, productsRes, categoriesRes, ordersRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/products'),
        api.get('/categories'),
        api.get('/admin/orders'),
        api.get('/admin/users'),
      ]);
      setStatsData(statsRes);
      setProducts(productsRes.products || []);
      setCategories(categoriesRes.categories || []);
      setOrders(ordersRes.orders || []);
      setUsers(usersRes.users || []);
    } catch (err) {
      showToast(err.message || 'Failed to load admin dashboard data.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-sidebar-title">Admin Panel</div>
        {TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              className={`admin-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={18} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </aside>

      <section className="admin-content">
        {loading && !statsData ? (
          <div className="state-box">
            <div className="spinner" />
            <p>Loading admin workspace...</p>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <AdminOverview data={statsData} onNavigateTab={setActiveTab} />
            )}
            {activeTab === 'products' && (
              <AdminProducts
                products={products}
                categories={categories}
                onRefresh={loadAllAdminData}
              />
            )}
            {activeTab === 'categories' && (
              <AdminCategories categories={categories} onRefresh={loadAllAdminData} />
            )}
            {activeTab === 'orders' && (
              <AdminOrders orders={orders} onRefresh={loadAllAdminData} />
            )}
            {activeTab === 'users' && <AdminUsers users={users} />}
          </>
        )}
      </section>
    </div>
  );
}
