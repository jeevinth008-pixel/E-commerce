import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      setTotalItems(0);
      setTotalAmount(0);
      return;
    }
    setLoading(true);
    try {
      const data = await api.get('/cart');
      setItems(data.items || []);
      setTotalItems(data.totalItems || 0);
      setTotalAmount(data.totalAmount || 0);
    } catch (err) {
      showToast(err.message || 'Failed to load cart.', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showToast]);

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  const applyCartResponse = (data) => {
    setItems(data.items || []);
    setTotalItems(data.totalItems || 0);
    setTotalAmount(data.totalAmount || 0);
  };

  const addToCart = async (productId, quantity = 1) => {
    const data = await api.post('/cart', { product_id: productId, quantity });
    applyCartResponse(data);
    showToast(data.message || 'Added to cart!', 'success');
    return data;
  };

  const updateQuantity = async (itemId, quantity) => {
    const data = await api.put(`/cart/${itemId}`, { quantity });
    applyCartResponse(data);
    return data;
  };

  const removeItem = async (itemId) => {
    const data = await api.delete(`/cart/${itemId}`);
    applyCartResponse(data);
    showToast('Item removed from cart.', 'info');
    return data;
  };

  const clearCart = async () => {
    const data = await api.delete('/cart/clear');
    applyCartResponse(data);
    return data;
  };

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalAmount,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
