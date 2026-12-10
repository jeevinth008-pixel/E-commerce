import { useState } from 'react';
import { Plus, Edit2, Trash2, X, Upload, Search } from 'lucide-react';
import { api, formatCurrency, resolveImageUrl } from '../../api/client';
import { useToast } from '../../context/ToastContext';

const EMPTY_FORM = {
  name: '',
  category_id: '',
  price: '',
  stock: '',
  image_url: '/products/placeholder.svg',
  description: '',
  is_featured: false,
};

export default function AdminProducts({ products, categories, onRefresh }) {
  const { showToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const normalizedSearch = search.trim().toLowerCase();
  const filteredProducts = products.filter(
    (p) =>
      !normalizedSearch ||
      p.name.toLowerCase().includes(normalizedSearch) ||
      (p.category_name || '').toLowerCase().includes(normalizedSearch)
  );

  const openAddModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      category_id: categories[0]?.id ? String(categories[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      category_id: String(product.category_id),
      price: String(product.price),
      stock: String(product.stock),
      image_url: product.image_url,
      description: product.description,
      is_featured: Boolean(product.is_featured),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);
    setUploading(true);
    try {
      const data = await api.post('/products/upload', formData);
      setForm((prev) => ({ ...prev, image_url: data.imageUrl }));
      showToast('Image uploaded successfully.', 'success');
    } catch (err) {
      showToast(err.message || 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        price: Number(form.price),
        stock: Number(form.stock),
      };

      if (editingId) {
        await api.put(`/products/${editingId}`, payload);
        showToast('Product updated successfully.', 'success');
      } else {
        await api.post('/products', payload);
        showToast('Product created successfully.', 'success');
      }

      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}"? This action cannot be undone.`)) return;
    try {
      await api.delete(`/products/${product.id}`);
      showToast('Product deleted.', 'info');
      await onRefresh();
    } catch (err) {
      showToast(err.message || 'Could not delete product.', 'error');
    }
  };

  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Products Management</h2>
          <p className="section-subtitle">Create, update, and monitor product inventory ({products.length} total).</p>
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
              placeholder="Filter products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            <Plus size={17} /> Add Product
          </button>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Featured</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--text-muted)' }}>
                    No products found.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <div className="table-product-cell">
                        <img
                          src={resolveImageUrl(product.image_url)}
                          alt={product.name}
                          className="table-thumb"
                          onError={(e) => {
                            e.currentTarget.src = '/products/placeholder.svg';
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 700 }}>{product.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>ID #{product.id}</div>
                        </div>
                      </div>
                    </td>
                    <td>{product.category_name}</td>
                    <td><strong>{formatCurrency(product.price)}</strong></td>
                    <td>
                      <span className={`status-badge ${product.stock === 0 ? 'status-Cancelled' : product.stock <= 10 ? 'status-Pending' : 'status-Delivered'}`}>
                        {product.stock}
                      </span>
                    </td>
                    <td>{product.is_featured ? 'Yes' : 'No'}</td>
                    <td>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEditModal(product)}
                        >
                          <Edit2 size={14} /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(product)}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div className="modal-header">
              <h2>{editingId ? 'Edit Product' : 'Add New Product'}</h2>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <div className="form-group full">
                  <label className="form-label" htmlFor="prod-name">Product Name</label>
                  <input
                    id="prod-name"
                    className="text-input"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="prod-cat">Category</label>
                  <select
                    id="prod-cat"
                    className="text-input"
                    value={form.category_id}
                    onChange={(e) => setForm((p) => ({ ...p, category_id: e.target.value }))}
                    required
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="prod-price">Price (₹)</label>
                  <input
                    id="prod-price"
                    type="number"
                    min="0"
                    step="0.01"
                    className="text-input"
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="prod-stock">Stock Quantity</label>
                  <input
                    id="prod-stock"
                    type="number"
                    min="0"
                    step="1"
                    className="text-input"
                    value={form.stock}
                    onChange={(e) => setForm((p) => ({ ...p, stock: e.target.value }))}
                    required
                  />
                </div>

                <div className="form-group" style={{ justifyContent: 'flex-end' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontWeight: 600 }}>
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) => setForm((p) => ({ ...p, is_featured: e.target.checked }))}
                    />
                    Mark as Featured Product
                  </label>
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="prod-img">Image URL or Upload</label>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                    <img
                      src={resolveImageUrl(form.image_url)}
                      alt="Product preview"
                      className="table-thumb"
                      onError={(e) => {
                        e.currentTarget.src = '/products/placeholder.svg';
                      }}
                    />
                    <input
                      id="prod-img"
                      className="text-input"
                      style={{ flex: 1, minWidth: 200 }}
                      value={form.image_url}
                      onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                      placeholder="/products/headphones.svg or https://..."
                      required
                    />
                    <label className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={15} />
                      {uploading ? 'Uploading...' : 'Upload'}
                      <input
                        type="file"
                        accept="image/*"
                        style={{ display: 'none' }}
                        onChange={handleImageUpload}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                </div>

                <div className="form-group full">
                  <label className="form-label" htmlFor="prod-desc">Description</label>
                  <textarea
                    id="prod-desc"
                    rows={4}
                    className="textarea-input"
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
