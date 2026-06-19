import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  items: [],
  totalQuantity: 0,
  totalPrice: 0,
  totalAmount: 0,
  totalDiscount: 0,
  grandTotal: 0,
  loading: false,
  error: null,
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    // ✅ Set Cart - FIXED
    setCart: (state, action) => {
      const data = action.payload;
      
      // ✅ Handle different data structures
      if (data && data.items && Array.isArray(data.items)) {
        state.items = data.items;
        state.totalQuantity = data.totalQuantity || data.items.length || 0;
        state.totalPrice = data.totalPrice || data.totalAmount || 0;
        state.totalAmount = data.totalAmount || data.totalPrice || 0;
        state.totalDiscount = data.totalDiscount || 0;
        state.grandTotal = data.grandTotal || data.totalAmount || 0;
      } else if (Array.isArray(data)) {
        state.items = data;
        state.totalQuantity = data.length;
        state.totalPrice = data.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 0), 0);
      } else {
        state.items = [];
        state.totalQuantity = 0;
        state.totalPrice = 0;
      }
      state.error = null;
    },
    
    // ✅ Add Item - FIXED
    addItem: (state, action) => {
      const product = action.payload;
      const existing = state.items.find(
        (item) => String(item.productId) === String(product._id || product.productId)
      );
      
      if (existing) {
        existing.quantity += 1;
      } else {
        state.items.push({
          productId: product._id || product.productId,
          productName: product.name?.english || product.productName || product.name,
          price: product.discountPrice || product.price || 0,
          quantity: 1,
          image: product.images?.[0]?.secure_url || product.image || null,
          unitPrice: product.price || 0,
          discountPrice: product.discountPrice || 0,
          finalPrice: product.discountPrice || product.price || 0,
          stock: product.stock || 0,
          isAvailable: product.isActive !== false,
        });
      }
      state.totalQuantity += 1;
      state.totalPrice += (product.discountPrice || product.price || 0);
    },
    
    // ✅ Update Quantity - FIXED
    updateQuantity: (state, action) => {
      const { productId, quantity } = action.payload;
      const item = state.items.find(
        (i) => String(i.productId) === String(productId)
      );
      
      if (item) {
        const pricePerItem = item.finalPrice || item.price || item.unitPrice || 0;
        state.totalQuantity += quantity - item.quantity;
        state.totalPrice += (quantity - item.quantity) * pricePerItem;
        item.quantity = quantity;
      }
    },
    
    // ✅ Remove Item - FIXED
    removeItem: (state, action) => {
      const productId = action.payload;
      const itemIndex = state.items.findIndex(
        (i) => String(i.productId) === String(productId)
      );
      
      if (itemIndex !== -1) {
        const item = state.items[itemIndex];
        const pricePerItem = item.finalPrice || item.price || item.unitPrice || 0;
        state.totalQuantity -= item.quantity || 0;
        state.totalPrice -= (item.quantity || 0) * pricePerItem;
        state.items.splice(itemIndex, 1);
      }
    },
    
    // ✅ Clear Cart - FIXED
    clearCart: (state) => {
      state.items = [];
      state.totalQuantity = 0;
      state.totalPrice = 0;
      state.totalAmount = 0;
      state.totalDiscount = 0;
      state.grandTotal = 0;
      state.error = null;
    },
    
    setError: (state, action) => {
      state.error = action.payload;
    },
    
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
  },
});

export const {
  setCart,
  addItem,
  updateQuantity,
  removeItem,
  clearCart,
  setError,
  setLoading,
} = cartSlice.actions;

export default cartSlice.reducer;