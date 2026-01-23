import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import axiosInstance from "../../utils/axiosInstance";

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        setLoading(true);
        const { data } = await axiosInstance.get("/order/my-order");

        if (data.success) {
          setOrders(data.orders);
        } else {
          toast.error(data.message || "Failed to fetch orders");
        }
      } catch (error) {
        console.error(error?.response?.data?.message || "Failed to fetch orders");
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case "Delivered":
        return "text-green-600 bg-green-100";
      case "Shipped":
        return "text-blue-600 bg-blue-100";
      case "Processing":
        return "text-yellow-600 bg-yellow-100";
      case "Cancelled":
        return "text-red-600 bg-red-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 lg:px-24">
      <h1 className="text-4xl font-bold text-gray-800 mb-10 text-center lg:text-left">
        Your Order History
      </h1>

      {loading ? (
        <div className="text-center py-20 text-gray-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-20">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            No Orders Yet
          </h2>
          <p className="text-gray-600 mb-8">
            You haven't placed any orders yet. Start shopping to see your order history here.
          </p>
          <Link
            to="/products"
            className="bg-orange-600 text-white px-6 py-3 rounded-md hover:bg-orange-700 transition-colors duration-200"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-xl shadow-lg p-8 hover:shadow-2xl transition-shadow duration-300"
            >
              {/* Order Header */}
              <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6">
                <div>
                  <h2 className="text-2xl font-semibold text-gray-800 mb-1">
                    Order #{order.orderNumber}
                  </h2>
                  <p className="text-gray-600">
                    Placed on {new Date(order.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="mt-4 lg:mt-0 text-right">
                  <span
                    className={`px-4 py-2 rounded-full font-medium text-sm ${getStatusColor(
                      order.orderStatus
                    )}`}
                  >
                    {order.orderStatus}
                  </span>
                  <p className="text-xl font-bold text-orange-600 mt-2">
                    ₹ {order.grandTotal.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="border-t border-gray-200 pt-4 mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-2">
                  Shipping Address
                </h3>
                <div className="text-gray-700 space-y-1">
                  <p>{order.shippingAddressSnapshot.name}</p>
                  <p>{order.shippingAddressSnapshot.phone}</p>
                  <p>
                    {order.shippingAddressSnapshot.addressLine1},{" "}
                    {order.shippingAddressSnapshot.addressLine2}
                  </p>
                  <p>
                    {order.shippingAddressSnapshot.city},{" "}
                    {order.shippingAddressSnapshot.state},{" "}
                    {order.shippingAddressSnapshot.country} -{" "}
                    {order.shippingAddressSnapshot.pinCode}
                  </p>
                  {order.shippingAddressSnapshot.landmark && (
                    <p>Landmark: {order.shippingAddressSnapshot.landmark}</p>
                  )}
                  <p>Type: {order.shippingAddressSnapshot.type}</p>
                </div>
              </div>

              {/* Items */}
              <div className="border-t border-gray-200 pt-4 mb-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Items
                </h3>
                <div className="space-y-4">
                  {order.items.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-col lg:flex-row justify-between items-start lg:items-center border-b border-gray-100 pb-3"
                    >
                      <div className="flex items-center space-x-4 mb-2 lg:mb-0">
                        <div className="w-20 h-20 bg-gray-100 rounded-md flex items-center justify-center overflow-hidden">
                          {/* Replace with actual media if available */}
                          {item.media.length > 0 ? (
                            <img
                              src={item.media[0].secure_url || ""}
                              alt={item.productName.english}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-gray-400">No Image</span>
                          )}
                        </div>
                        <div>
                          <p className="text-gray-800 font-medium">
                            {item.productName.english}
                          </p>
                          <p className="text-gray-600 text-sm">
                            Qty: {item.quantity} | Unit: ₹ {item.unitPrice.toLocaleString()}
                          </p>
                          <p className="text-gray-600 text-sm">
                            Discount: ₹ {item.discountPrice.toLocaleString()} | Total: ₹{" "}
                            {item.totalPrice.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col lg:flex-row justify-end space-y-3 lg:space-y-0 lg:space-x-4">
                <button className="bg-gray-200 text-gray-800 px-5 py-2 rounded-md hover:bg-gray-300 transition-colors duration-200">
                  View Details
                </button>
                <button className="bg-orange-600 text-white px-5 py-2 rounded-md hover:bg-orange-700 transition-colors duration-200">
                  Reorder
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderHistory;
