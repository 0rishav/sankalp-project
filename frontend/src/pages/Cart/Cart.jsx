import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  clearCartAPI,
  fetchCart,
  removeFromCartAPI,
  updateCartQuantity,
} from "../../redux/cartAction";

const Cart = () => {
  const dispatch = useDispatch();
  
  // ✅ Get cart from Redux
  const { items, loading, error, totalQuantity } = useSelector((state) => ({
    items: state.cart?.items || [],
    loading: state.cart?.loading || false,
    error: state.cart?.error || null,
    totalQuantity: state.cart?.totalQuantity || 0,
  }));

  const TAX_RATE = 0.18;

  // ✅ Load cart on mount
  useEffect(() => {
    console.log('🔄 Cart Component Mounted - Loading Cart...');
    dispatch(fetchCart());
  }, [dispatch]);

  // ✅ Log when items change
  useEffect(() => {
    console.log('📦 Cart Items Updated:', items);
    console.log('📊 Total Items:', items.length);
  }, [items]);

  // Handle quantity change
  const handleQuantityChange = (productId, newQty) => {
    if (newQty < 1) return;
    dispatch(updateCartQuantity(productId, newQty));
  };

  // Handle remove
  const handleRemove = (productId) => {
    if (window.confirm('Remove this item from cart?')) {
      dispatch(removeFromCartAPI(productId));
    }
  };

  // Handle clear
  const handleClearCart = () => {
    if (window.confirm('Clear your entire cart?')) {
      dispatch(clearCartAPI());
    }
  };

  // Calculate totals
  const subtotal = items.reduce(
    (acc, item) => acc + (item.finalPrice || item.unitPrice || 0) * (item.quantity || 0),
    0
  );
  const tax = subtotal * TAX_RATE;
  const grandTotal = subtotal + tax;

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen flex justify-center items-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-600"></div>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-24 flex flex-col items-center">
        <h1 className="text-4xl font-bold mb-2 text-red-600">Error</h1>
        <p className="text-gray-600 mb-6">{error}</p>
        <button
          onClick={() => dispatch(fetchCart())}
          className="bg-orange-600 text-white px-6 py-3 rounded-md hover:bg-orange-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  // ✅ Empty Cart - FIXED
  if (!items || items.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-24 flex flex-col items-center">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-4xl font-bold mb-2">Your Cart is Empty</h1>
        <p className="text-gray-600 mb-6">
          Add products to your cart to get started.
        </p>
        <button
          onClick={() => dispatch(fetchCart())}
          className="bg-blue-600 text-white px-6 py-2 rounded-md mb-4 hover:bg-blue-700"
        >
          Refresh Cart
        </button>
        <Link
          to="/products"
          className="bg-orange-600 text-white px-6 py-3 rounded-md hover:bg-orange-700 transition-colors duration-200"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  // Main Render
  return (
    <div className="min-h-screen bg-gray-50 mt-24 py-10 px-4 lg:px-20">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <h1 className="text-4xl font-bold text-gray-800">
          Your Cart ({items.length} items)
        </h1>
        <div className="flex gap-3">
          <Link
            to="/products"
            className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700 transition duration-300"
          >
            Continue Shopping
          </Link>
          <button
            onClick={handleClearCart}
            className="bg-red-600 text-white px-6 py-2 rounded-lg hover:bg-red-700 transition duration-300"
          >
            Clear Cart
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-6">
          {items.map((item) => {
            const finalPrice = item.finalPrice || item.unitPrice || 0;
            const itemTotal = finalPrice * (item.quantity || 0);
            
            return (
              <div
                key={item.productId}
                className="bg-white rounded-xl shadow-lg p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 hover:shadow-2xl transition-shadow duration-300"
              >
                <div className="flex items-center space-x-6 w-full md:w-auto">
                  <img
                    src={item.media?.[0] || item.image || "/placeholder.jpg"}
                    alt={item.productName}
                    className="w-28 h-28 object-cover rounded-lg shadow-sm"
                    onError={(e) => {
                      e.target.src = "/placeholder.jpg";
                    }}
                  />
                  <div>
                    <h2 className="text-xl font-semibold text-gray-800">
                      {item.productName}
                    </h2>
                    <p className="text-gray-500 text-sm">
                      Unit Price: ₹ {finalPrice.toFixed(2)}
                    </p>
                    {item.discountPrice && item.discountPrice > 0 && (
                      <p className="text-gray-500 text-sm line-through">
                        MRP: ₹ {item.unitPrice?.toFixed(2)}
                      </p>
                    )}
                    {!item.isAvailable && (
                      <p className="text-red-600 text-sm mt-1 font-semibold">
                        Out of Stock
                      </p>
                    )}
                    <p className="text-orange-600 font-bold text-lg mt-1">
                      Total: ₹ {itemTotal.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center space-x-3 w-full md:w-auto justify-between md:justify-end">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() =>
                        handleQuantityChange(item.productId, (item.quantity || 0) - 1)
                      }
                      className="px-3 py-2 bg-gray-200 rounded-md hover:bg-gray-300 text-lg font-semibold transition disabled:opacity-50"
                      disabled={item.quantity <= 1 || !item.isAvailable}
                    >
                      -
                    </button>
                    <span className="px-4 py-2 bg-gray-100 rounded-md font-medium text-lg min-w-[50px] text-center">
                      {item.quantity || 0}
                    </span>
                    <button
                      onClick={() =>
                        handleQuantityChange(item.productId, (item.quantity || 0) + 1)
                      }
                      className="px-3 py-2 bg-gray-200 rounded-md hover:bg-gray-300 text-lg font-semibold transition disabled:opacity-50"
                      disabled={item.quantity >= (item.stock || 999) || !item.isAvailable}
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => handleRemove(item.productId)}
                    className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition duration-300 ml-2"
                  >
                    Remove
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-lg p-8 space-y-6 sticky top-20">
            <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b pb-4">
              Order Summary
            </h2>

            <div className="space-y-3 max-h-60 overflow-y-auto">
              {items.map((item) => (
                <div key={item.productId} className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    {item.productName} × {item.quantity}
                  </span>
                  <span className="text-gray-800 font-semibold">
                    ₹ {((item.finalPrice || item.unitPrice || 0) * (item.quantity || 0)).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <hr className="my-4" />

            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal</span>
              <span className="text-gray-800 font-semibold">₹ {subtotal.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-600">Tax (18%)</span>
              <span className="text-gray-800 font-semibold">₹ {tax.toFixed(2)}</span>
            </div>

            <div className="flex justify-between">
              <span className="text-gray-600">Delivery</span>
              <span className="text-green-600 font-semibold">FREE</span>
            </div>

            <hr className="my-4" />

            <div className="flex justify-between font-bold text-xl">
              <span>Total</span>
              <span className="text-orange-600">₹ {grandTotal.toFixed(2)}</span>
            </div>

            <Link
              to="/checkout"
              className="block w-full bg-orange-600 text-white py-3 rounded-lg text-center font-semibold hover:bg-orange-700 transition duration-300"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;