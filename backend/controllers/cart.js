import mongoose from "mongoose";
import Cart from "../models/cartModal.js";
import Product from "../models/productModal.js";
import { CatchAsyncError } from "../middlewares/CatchAsyncError.js";
import ErrorHandler from "../utils/ErrorHandler.js";

// ✅ 1. ADD TO CART
export const addToCart = CatchAsyncError(async (req, res, next) => {
  const userId = req.user._id;
  const { productId, quantity = 1 } = req.body;

  // Validation
  if (!productId) {
    return next(new ErrorHandler("Product ID is required", 400));
  }

  if (quantity < 1) {
    return next(new ErrorHandler("Quantity must be at least 1", 400));
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Check product exists and is active
    const product = await Product.findOne({
      _id: productId,
      isActive: true,
      isDeleted: false,
    }).session(session);

    if (!product) {
      throw new ErrorHandler("Product not found or not available", 404);
    }

    // Check stock
    if (product.stock < quantity) {
      throw new ErrorHandler(`Only ${product.stock} items available in stock`, 400);
    }

    // Find or create cart
    let cart = await Cart.findOne({ user: userId }).session(session);

    const finalPrice = product.discountPrice && product.discountPrice > 0
      ? product.discountPrice
      : product.price;

    if (!cart) {
      // Create new cart
      cart = await Cart.create(
        [{
          user: userId,
          items: [{
            product: product._id,
            quantity: quantity,
            price: product.price,
            discountPrice: product.discountPrice,
            name: product.name?.english || product.name,
            image: product.images?.[0]?.secure_url || null,
          }],
          totalQuantity: quantity,
          totalPrice: finalPrice * quantity,
        }],
        { session }
      );
      cart = cart[0];
    } else {
      // Check if product already in cart
      const existingItemIndex = cart.items.findIndex(
        (item) => item.product.toString() === productId
      );

      if (existingItemIndex > -1) {
        // Update existing item quantity
        const newQuantity = cart.items[existingItemIndex].quantity + quantity;
        
        // Check stock again for total quantity
        if (product.stock < newQuantity) {
          throw new ErrorHandler(`Only ${product.stock} items available in stock`, 400);
        }
        
        cart.items[existingItemIndex].quantity = newQuantity;
      } else {
        // Add new item
        cart.items.push({
          product: product._id,
          quantity: quantity,
          price: product.price,
          discountPrice: product.discountPrice,
          name: product.name?.english || product.name,
          image: product.images?.[0]?.secure_url || null,
        });
      }

      // Recalculate cart totals
      cart.totalQuantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
      cart.totalPrice = cart.items.reduce((sum, item) => {
        const price = item.discountPrice && item.discountPrice > 0
          ? item.discountPrice
          : item.price;
        return sum + (price * item.quantity);
      }, 0);

      await cart.save({ session });
    }

    await session.commitTransaction();
    session.endSession();

    // Populate cart before sending response
    const populatedCart = await Cart.findById(cart._id)
      .populate('items.product', 'name price discountPrice images stock');

    res.status(200).json({
      success: true,
      message: "Product added to cart successfully",
      data: populatedCart,
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return next(error);
  }
});

// ✅ 2. GET CART
export const getMyCart = CatchAsyncError(async (req, res, next) => {
  const userId = req.user?._id;

  if (!userId) {
    return next(new ErrorHandler("Unauthorized access", 401));
  }

  const cart = await Cart.findOne({ user: userId })
    .populate({
      path: "items.product",
      select: "_id name price discountPrice images stock isActive category brand",
    });

  if (!cart || cart.items.length === 0) {
    return res.status(200).json({
      success: true,
      data: {
        items: [],
        totalQuantity: 0,
        totalAmount: 0,
        totalDiscount: 0,
        grandTotal: 0,
      },
    });
  }

  let totalAmount = 0;
  let totalDiscount = 0;

  const items = cart.items.map((item) => {
    const product = item.product;
    
    // Use product data if available, otherwise use stored data
    const unitPrice = product?.price ?? item.price ?? 0;
    const discountPrice = product?.discountPrice ?? item.discountPrice ?? 0;
    const finalPrice = discountPrice > 0 ? discountPrice : unitPrice;
    
    const itemTotal = finalPrice * item.quantity;
    const itemOriginalTotal = unitPrice * item.quantity;
    
    totalAmount += itemOriginalTotal;
    totalDiscount += discountPrice > 0 
      ? (unitPrice - discountPrice) * item.quantity 
      : 0;

    return {
      productId: product?._id || item.product,
      productName: product?.name?.english || item.name || "Unknown Product",
      quantity: item.quantity,
      unitPrice: unitPrice,
      discountPrice: discountPrice,
      finalPrice: finalPrice,
      totalPrice: itemTotal,
      media: product?.images?.map(img => img.secure_url) || 
             (item.image ? [item.image] : []),
      stock: product?.stock ?? 0,
      isAvailable: product?.isActive ?? true,
      category: product?.category || null,
      brand: product?.brand || null,
    };
  });

  const response = {
    cartId: cart._id,
    items: items,
    totalQuantity: cart.totalQuantity || items.reduce((sum, item) => sum + item.quantity, 0),
    totalAmount: totalAmount,
    totalDiscount: totalDiscount,
    grandTotal: totalAmount - totalDiscount,
    updatedAt: cart.updatedAt,
  };

  res.status(200).json({
    success: true,
    data: response,
  });
});

// ✅ 3. UPDATE CART ITEM QUANTITY
export const updateCartItemQuantity = CatchAsyncError(async (req, res, next) => {
  const userId = req.user?._id;
  const { productId, quantity } = req.body;

  if (!userId) {
    return next(new ErrorHandler("Unauthorized access", 401));
  }

  if (!productId) {
    return next(new ErrorHandler("Product ID is required", 400));
  }

  if (!quantity || quantity < 1) {
    return next(new ErrorHandler("Quantity must be greater than or equal to 1", 400));
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Check product and stock
    const product = await Product.findOne({
      _id: productId,
      isActive: true,
      isDeleted: false,
    }).session(session);

    if (!product) {
      throw new ErrorHandler("Product not found", 404);
    }

    if (product.stock < quantity) {
      throw new ErrorHandler(`Only ${product.stock} items available in stock`, 400);
    }

    // Find cart
    const cart = await Cart.findOne({ user: userId }).session(session);

    if (!cart) {
      throw new ErrorHandler("Cart not found", 404);
    }

    // Find item in cart
    const itemIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );

    if (itemIndex === -1) {
      throw new ErrorHandler("Product not found in cart", 404);
    }

    // Update quantity
    cart.items[itemIndex].quantity = quantity;

    // Recalculate totals
    cart.totalQuantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    cart.totalPrice = cart.items.reduce((sum, item) => {
      const price = item.discountPrice && item.discountPrice > 0
        ? item.discountPrice
        : item.price;
      return sum + (price * item.quantity);
    }, 0);

    await cart.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Cart item quantity updated successfully",
      data: {
        productId,
        quantity,
        totalQuantity: cart.totalQuantity,
        totalPrice: cart.totalPrice,
      },
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return next(error);
  }
});

// ✅ 4. REMOVE FROM CART
export const removeFromCart = CatchAsyncError(async (req, res, next) => {
  const userId = req.user?._id;
  const { productId } = req.params;

  if (!userId) {
    return next(new ErrorHandler("Unauthorized access", 401));
  }

  if (!productId) {
    return next(new ErrorHandler("Product ID is required", 400));
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const cart = await Cart.findOne({ user: userId }).session(session);

    if (!cart) {
      throw new ErrorHandler("Cart not found", 404);
    }

    const initialLength = cart.items.length;

    // Remove item
    cart.items = cart.items.filter(
      (item) => item.product.toString() !== productId
    );

    if (cart.items.length === initialLength) {
      throw new ErrorHandler("Product not found in cart", 404);
    }

    // Recalculate totals
    cart.totalQuantity = cart.items.reduce((sum, item) => sum + item.quantity, 0);
    cart.totalPrice = cart.items.reduce((sum, item) => {
      const price = item.discountPrice && item.discountPrice > 0
        ? item.discountPrice
        : item.price;
      return sum + (price * item.quantity);
    }, 0);

    await cart.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Product removed from cart successfully",
      data: {
        totalQuantity: cart.totalQuantity,
        totalPrice: cart.totalPrice,
      },
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return next(error);
  }
});

// ✅ 5. CLEAR CART
export const clearCart = CatchAsyncError(async (req, res, next) => {
  const userId = req.user?._id;

  if (!userId) {
    return next(new ErrorHandler("Unauthorized access", 401));
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const cart = await Cart.findOne({ user: userId }).session(session);

    if (!cart) {
      throw new ErrorHandler("Cart not found", 404);
    }

    // Clear all items
    cart.items = [];
    cart.totalQuantity = 0;
    cart.totalPrice = 0;

    await cart.save({ session });

    await session.commitTransaction();
    session.endSession();

    res.status(200).json({
      success: true,
      message: "Cart cleared successfully",
      data: {
        items: [],
        totalQuantity: 0,
        totalPrice: 0,
      },
    });

  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    return next(error);
  }
});