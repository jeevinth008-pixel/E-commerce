import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Banknote, CheckCircle2, ShoppingBag, ArrowLeft } from 'lucide-react';
import { api, formatCurrency } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, totalItems, totalAmount, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    customer_name: user?.name || '',
    customer_email: user?.email || '',
    customer_phone: '',
    shipping_address: '',
    city: '',
    state: '',
    postal_code: '',
    country: 'India',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = await api.post('/orders', form);
      await refreshCart();
      showToast(data.message || 'Order placed successfully!', 'success');
      navigate('/orders');
    } catch (err) {
      showToast(err.message || 'Failed to place order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="container" style={{ padding: '48px 20px' }}>
        <div className="state-box">
          <ShoppingBag size={42} style={{ margin: '0 auto', color: 'var(--primary)' }} />
          <h3>Nothing to check out</h3>
          <p>Add products to your cart before proceeding to checkout.</p>
          <Link to="/products" className="btn btn-primary" style={{ marginTop: 14 }}>
            Explore Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <Link
          to="/cart"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 8 }}
        >
          <ArrowLeft size={15} /> Back to Cart
        </Link>
        <h1>Checkout</h1>
        <p className="section-subtitle">Enter your delivery details and confirm Cash on Delivery.</p>
      </div>

      <div className="two-col-layout">
        <form className="card" onSubmit={handleSubmit}>
          <h2 style={{ margin: '0 0 18px', fontSize: '1.2rem' }}>Customer &amp; Delivery Address</h2>

          <div className="form-grid">
            <div className="form-group">
              <label className="form-label" htmlFor="customer_name">Full Name</label>
              <input
                id="customer_name"
                name="customer_name"
                className="text-input"
                value={form.customer_name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="customer_email">Email Address</label>
              <input
                id="customer_email"
                name="customer_email"
                type="email"
                className="text-input"
                value={form.customer_email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="customer_phone">Phone Number</label>
              <input
                id="customer_phone"
                name="customer_phone"
                type="tel"
                className="text-input"
                placeholder="+91 98765 43210"
                value={form.customer_phone}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group full">
              <label className="form-label" htmlFor="shipping_address">Street Address</label>
              <input
                id="shipping_address"
                name="shipping_address"
                className="text-input"
                placeholder="House/Flat No, Street, Landmark"
                value={form.shipping_address}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="city">City</label>
              <input
                id="city"
                name="city"
                className="text-input"
                value={form.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="state">State / Province</label>
              <input
                id="state"
                name="state"
                className="text-input"
                value={form.state}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="postal_code">Postal Code</label>
              <input
                id="postal_code"
                name="postal_code"
                className="text-input"
                value={form.postal_code}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="country">Country</label>
              <input
                id="country"
                name="country"
                className="text-input"
                value={form.country}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 8,
              padding: 16,
              borderRadius: 12,
              background: 'var(--primary-light)',
              border: '1px solid #c7d2fe',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <Banknote size={24} color="var(--primary)" />
            <div>
              <div style={{ fontWeight: 700, color: 'var(--text)' }}>Payment: Cash on Delivery (COD)</div>
              <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Pay in cash or UPI when your order arrives at your doorstep.
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg btn-block"
            disabled={submitting}
            style={{ marginTop: 22 }}
          >
            <CheckCircle2 size={18} />
            {submitting ? 'Placing Order...' : `Place Order (${formatCurrency(totalAmount)})`}
          </button>
        </form>

        <aside className="card">
          <h2 style={{ margin: '0 0 16px', fontSize: '1.2rem' }}>Items ({totalItems})</h2>
          <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
            {items.map((item) => (
              <div
                key={item.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  fontSize: '0.92rem',
                }}
              >
                <span>
                  {item.name} <strong>&times; {item.quantity}</strong>
                </span>
                <span style={{ fontWeight: 600 }}>{formatCurrency(item.subtotal)}</span>
              </div>
            ))}
          </div>

          <div className="summary-row">
            <span>Delivery Fee</span>
            <span style={{ color: 'var(--success)', fontWeight: 600 }}>Free</span>
          </div>
          <div className="summary-total">
            <span>Total Due on Delivery</span>
            <span>{formatCurrency(totalAmount)}</span>
          </div>
        </aside>
      </div>
    </div>
  );
}
