import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, PackageOpen } from 'lucide-react';
import { api } from '../api/client';
import ProductCard from '../components/ProductCard';

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const selectedCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('search') || '';
  const sort = searchParams.get('sort') || 'newest';
  const featuredOnly = searchParams.get('featured') === 'true';

  const [localSearch, setLocalSearch] = useState(searchQuery);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    api
      .get('/categories')
      .then((data) => setCategories(data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (selectedCategory && selectedCategory !== 'all') params.set('category', selectedCategory);
    if (searchQuery) params.set('search', searchQuery);
    if (sort) params.set('sort', sort);
    if (featuredOnly) params.set('featured', 'true');

    api
      .get(`/products?${params.toString()}`)
      .then((data) => {
        if (active) setProducts(data.products || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Failed to load catalog.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, searchQuery, sort, featuredOnly]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'all') {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    setSearchParams(next);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam('search', localSearch.trim());
  };

  return (
    <div className="container">
      <div className="page-header">
        <h1>{featuredOnly ? 'Featured Products' : 'Product Catalog'}</h1>
        <p className="section-subtitle">
          {products.length} item{products.length === 1 ? '' : 's'} available
        </p>
      </div>

      <div className="filter-bar">
        <div className="category-pills">
          <button
            type="button"
            className={`pill-btn ${selectedCategory === 'all' && !featuredOnly ? 'active' : ''}`}
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('category');
              next.delete('featured');
              setSearchParams(next);
            }}
          >
            All Categories
          </button>
          <button
            type="button"
            className={`pill-btn ${featuredOnly ? 'active' : ''}`}
            onClick={() => updateParam('featured', featuredOnly ? '' : 'true')}
          >
            Featured
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`pill-btn ${selectedCategory === cat.slug ? 'active' : ''}`}
              onClick={() => updateParam('category', cat.slug)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="filter-controls" style={{ flexWrap: 'wrap' }}>
          <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 8 }}>
            <div style={{ position: 'relative' }}>
              <Search
                size={16}
                style={{
                  position: 'absolute',
                  left: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--text-muted)',
                }}
              />
              <input
                type="search"
                className="text-input"
                style={{ paddingLeft: 36, minWidth: 210 }}
                placeholder="Search products..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary btn-sm">
              Search
            </button>
          </form>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <SlidersHorizontal size={16} color="var(--text-muted)" />
            <select
              className="select-input"
              value={sort}
              onChange={(e) => updateParam('sort', e.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="state-box">
          <div className="spinner" />
          <p>Loading catalog...</p>
        </div>
      ) : error ? (
        <div className="state-box">
          <h3>Error loading catalog</h3>
          <p>{error}</p>
        </div>
      ) : products.length === 0 ? (
        <div className="state-box">
          <PackageOpen size={40} style={{ margin: '0 auto', color: 'var(--primary)' }} />
          <h3>No products matched your filters</h3>
          <p>Try a different keyword or reset your filters.</p>
          <button
            type="button"
            className="btn btn-secondary"
            style={{ marginTop: 12 }}
            onClick={() => setSearchParams({})}
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="products-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
