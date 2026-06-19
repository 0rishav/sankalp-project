import axiosInstance from "../utils/axiosInstance";
import {
  clearCart,
  setCart,
  setError,
  setLoading,
  updateQuantity,
  removeItem,
  addItem,
} from "./cartSlice";

// ✅ Map function - FIXED
const mapCartItems = (items) => {
  if (!items || !Array.isArray(items)) return [];
  
  return items.map((item) => ({
    productId: item.productId || item.product?._id || item._id,
    productName: item.productName || item.name || item.product?.name?.english || "Unknown",
    quantity: item.quantity || 1,
    unitPrice: item.unitPrice || item.price || 0,
    discountPrice: item.discountPrice || 0,
    finalPrice: item.finalPrice || item.discountPrice || item.unitPrice || item.price || 0,
    totalPrice: (item.finalPrice || item.discountPrice || item.unitPrice || item.price || 0) * (item.quantity || 1),
    media: item.media || (item.image ? [item.image] : []),
    image: item.image || item.media?.[0] || null,
    stock: item.stock || 0,
    isAvailable: item.isAvailable !== false,
    category: item.category || null,
    brand: item.brand || null,
  }));
};

// ✅ FETCH CART - FIXED
export const fetchCart = () => async (dispatch) => {
  try {
    dispatch(setLoading(true));
    const { data } = await axiosInstance.get("/cart/my-cart");
    
    console.log('📦 Cart API Response:', data);

    if (data.success) {
      const cartData = data.data || data;
      
      // ✅ Properly map items
      const items = mapCartItems(cartData.items || []);
      
      dispatch(
        setCart({
          items: items,
          totalQuantity: cartData.totalQuantity || items.length || 0,
          totalPrice: cartData.totalPrice || cartData.grandTotal || 0,
          totalAmount: cartData.totalAmount || 0,
          totalDiscount: cartData.totalDiscount || 0,
          grandTotal: cartData.grandTotal || 0,
        })
      );
    } else {
      dispatch(setError(data.message || "Failed to fetch cart"));
    }

    dispatch(setLoading(false));
  } catch (err) {
    console.error('❌ Fetch Cart Error:', err);
    dispatch(setError(err?.response?.data?.message || "Failed to fetch cart"));
    dispatch(setLoading(false));
  }
};

// ✅ ADD TO CART - FIXED
export const addToCartAsync = (productId, quantity = 1) => async (dispatch) => {
  try {
    dispatch(setLoading(true));
    
    console.log('➕ Adding to cart:', { productId, quantity });
    
    const { data } = await axiosInstance.post("/cart/add", {
      productId,
      quantity,
    });

    console.log('✅ Add to Cart Response:', data);

    if (data.success) {
      // ✅ Fetch fresh cart after adding
      await dispatch(fetchCart());
    } else {
      dispatch(setError(data.message || "Failed to add to cart"));
    }

    dispatch(setLoading(false));
  } catch (err) {
    console.error('❌ Add to Cart Error:', err);
    dispatch(setError(err?.response?.data?.message || "Failed to add to cart"));
    dispatch(setLoading(false));
  }
};

// ✅ UPDATE QUANTITY - FIXED
export const updateCartQuantity = (productId, quantity) => async (dispatch) => {
  try {
    dispatch(setLoading(true));
    
    const { data } = await axiosInstance.put("/cart/update", {
      productId,
      quantity,
    });

    console.log('🔄 Update Quantity Response:', data);

    if (data.success) {
      dispatch(updateQuantity({ productId: String(productId), quantity }));
      // ✅ Refresh cart to get updated totals
      await dispatch(fetchCart());
    } else {
      dispatch(setError(data.message || "Failed to update quantity"));
    }

    dispatch(setLoading(false));
  } catch (err) {
    console.error('❌ Update Quantity Error:', err);
    dispatch(setError(err?.response?.data?.message || "Failed to update quantity"));
    dispatch(setLoading(false));
  }
};

// ✅ REMOVE FROM CART - FIXED (Changed to DELETE)
export const removeFromCartAPI = (productId) => async (dispatch) => {
  try {
    dispatch(setLoading(true));
    
    console.log('🗑️ Removing from cart:', productId);
    
    // ✅ Changed to DELETE
    const { data } = await axiosInstance.delete(`/cart/remove/${productId}`);

    console.log('✅ Remove Response:', data);

    if (data.success) {
      dispatch(removeItem(String(productId)));
      // ✅ Refresh cart
      await dispatch(fetchCart());
    } else {
      dispatch(setError(data.message || "Failed to remove item"));
    }

    dispatch(setLoading(false));
  } catch (err) {
    console.error('❌ Remove Error:', err);
    dispatch(setError(err?.response?.data?.message || "Failed to remove item"));
    dispatch(setLoading(false));
  }
};

// ✅ CLEAR CART - FIXED (Changed endpoint)
export const clearCartAPI = () => async (dispatch) => {
  try {
    dispatch(setLoading(true));
    
    console.log('🧹 Clearing cart...');
    
    // ✅ Changed to match backend route
    const { data } = await axiosInstance.delete("/cart/clear");

    console.log('✅ Clear Cart Response:', data);

    if (data.success) {
      dispatch(clearCart());
      // ✅ Refresh cart
      await dispatch(fetchCart());
    } else {
      dispatch(setError(data.message || "Failed to clear cart"));
    }

    dispatch(setLoading(false));
  } catch (err) {
    console.error('❌ Clear Cart Error:', err);
    dispatch(setError(err?.response?.data?.message || "Failed to clear cart"));
    dispatch(setLoading(false));
  }
};