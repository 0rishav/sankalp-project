import mongoose from "mongoose";
import Billing from "../models/billingModal.js";
import CommissionLedger from "../models/commissionLedgerModal.js";
import User from "../models/userModal.js";
import ErrorHandler from "../utils/ErrorHandler.js";
import { CatchAsyncError } from "../middlewares/CatchAsyncError.js";

export const createBillingAdmin = CatchAsyncError(async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      beneficiaryId,
      beneficiaryRole,
      customer,
      items,
      discount = 0,
      taxAmount = 0,
      paymentMode,
      remarks,
    } = req.body;


    if (!beneficiaryId)
      return next(new ErrorHandler("beneficiaryId is required", 400));

    if (!beneficiaryRole)
      return next(new ErrorHandler("beneficiaryRole is required", 400));

    if (!["agent", "sponsorer", "user"].includes(beneficiaryRole))
      return next(new ErrorHandler("Invalid beneficiaryRole", 400));

    const beneficiary = await User.findById(beneficiaryId).session(session);
    if (!beneficiary)
      return next(new ErrorHandler("Beneficiary not found", 404));

    if (beneficiary.role !== beneficiaryRole)
      return next(new ErrorHandler("Beneficiary role mismatch", 400));

    if (!customer)
      return next(new ErrorHandler("Customer data is required", 400));

    const { name, fatherName, phone, address } = customer;
    if (!name || !phone || !address)
      return next(
        new ErrorHandler("Customer name, phone and address are required", 400)
      );

    if (!items || !Array.isArray(items) || items.length === 0)
      return next(
        new ErrorHandler("At least one product item is required", 400)
      );


    let subTotal = 0;

    const formattedItems = items.map((item) => {
      const { productName, quantity, unitPrice } = item;

      if (!productName || !quantity || unitPrice == null)
        throw new Error("Incomplete product data");

      if (quantity <= 0 || unitPrice < 0)
        throw new Error("Invalid quantity or price");

      const totalPrice = quantity * unitPrice;
      subTotal += totalPrice;

      return { productName, quantity, unitPrice, totalPrice };
    });

    const grandTotal = subTotal - discount + taxAmount;
    if (grandTotal < 0)
      return next(new ErrorHandler("Grand total cannot be negative", 400));


    const commissionLedgers = await CommissionLedger.find({
      beneficiaryId,
      beneficiaryRole,
      status: "pending",
      isDeleted: false,
    }).session(session);

    const commissionLedgerIds = commissionLedgers.map((l) => l._id);


    const billNumber = `BILL-${Date.now()}`;

    const [billing] = await Billing.create(
      [
        {
          beneficiaryId,
          beneficiaryRole,
          commissionLedgerIds,
          customer: { name, fatherName, phone, address },
          items: formattedItems,
          subTotal,
          discount,
          taxAmount,
          grandTotal,
          billNumber,
          paymentMode,
          remarks,
          createdBy: req.user._id,
        },
      ],
      { session }
    );


    if (commissionLedgerIds.length > 0) {
      await CommissionLedger.updateMany(
        { _id: { $in: commissionLedgerIds } },
        {
          $set: {
            status: "confirmed",
            isBilled: true,
            billId: billing._id,
          },
        },
        { session }
      );
    }


    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      success: true,
      message: "Billing created successfully",
      billing,
    });
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    next(new ErrorHandler(error.message, 500));
  }
});

export const getAllBillingAdmin = CatchAsyncError(async (req, res, next) => {
  const {
    page = 1,
    limit = 20,
    beneficiaryRole,
    startDate,
    endDate,
    paymentMode,
  } = req.query;

  const filter = {};

  if (beneficiaryRole) {
    if (!["agent", "sponsorer"].includes(beneficiaryRole)) {
      return next(new ErrorHandler("Invalid beneficiaryRole", 400));
    }
    filter.beneficiaryRole = beneficiaryRole;
  }

  if (paymentMode) {
    filter.paymentMode = paymentMode;
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  const skip = (Number(page) - 1) * Number(limit);

  const bills = await Billing.find(filter)
    .populate("beneficiaryId", "name email phone role")
    .populate("createdBy", "name role")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const totalRecords = await Billing.countDocuments(filter);

  res.status(200).json({
    success: true,
    page: Number(page),
    totalPages: Math.ceil(totalRecords / limit),
    totalRecords,
    bills,
  });
});

export const getSingleBillingAdmin = CatchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const billing = await Billing.findById(id)
    .populate("beneficiaryId", "name email phone role")
    .populate("createdBy", "name role");

  if (!billing) {
    return next(new ErrorHandler("Billing record not found", 404));
  }

  res.status(200).json({
    success: true,
    billing,
  });
});

export const updateBillingPaymentStatus = CatchAsyncError(
  async (req, res, next) => {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    const allowedStatus = ["pending", "paid", "refunded"];

    if (!paymentStatus || !allowedStatus.includes(paymentStatus)) {
      return next(new ErrorHandler("Invalid payment status", 400));
    }

    const bill = await Billing.findById(id);

    if (!bill) {
      return next(new ErrorHandler("Billing record not found", 404));
    }

    if (bill.isDeleted) {
      return next(new ErrorHandler("Deleted billing cannot be updated", 400));
    }

    bill.paymentStatus = paymentStatus;
    await bill.save();

    res.status(200).json({
      success: true,
      message: `Payment status updated to ${paymentStatus}`,
      bill,
    });
  }
);

export const approveBillingAdmin = CatchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const billing = await Billing.findById(id);

  if (!billing) return next(new ErrorHandler("Billing record not found", 404));

  if (billing.status !== "finalized") {
    return next(new ErrorHandler("Only finalized bills can be approved", 400));
  }

  billing.status = "approved";
  billing.approvedBy = req.user._id;
  billing.approvedAt = new Date();

  await billing.save();

  res.status(200).json({
    success: true,
    message: "Billing approved successfully",
    billing,
  });
});

export const softDeleteBillingAdmin = CatchAsyncError(
  async (req, res, next) => {
    const { id } = req.params;

    const billing = await Billing.findById(id);

    if (!billing)
      return next(new ErrorHandler("Billing record not found", 404));

    if (billing.isDeleted) {
      return next(new ErrorHandler("Billing already deleted", 400));
    }

    billing.isDeleted = true;
    billing.deletedAt = new Date();

    await billing.save();

    res.status(200).json({
      success: true,
      message: "Billing soft-deleted successfully",
    });
  }
);

export const restoreBillingAdmin = CatchAsyncError(async (req, res, next) => {
  const { id } = req.params;

  const billing = await Billing.findOne({ _id: id }).setOptions({
    withDeleted: true,
  });

  if (!billing) return next(new ErrorHandler("Billing record not found", 404));

  if (!billing.isDeleted)
    return next(new ErrorHandler("Billing is not deleted", 400));

  billing.isDeleted = false;
  billing.deletedAt = null;

  await billing.save();

  res.status(200).json({
    success: true,
    message: "Billing restored successfully",
  });
});

// agent / sponsorer

export const getMyBillings = CatchAsyncError(async (req, res, next) => {
  const userId = req.user._id;
  const role = req.user.role;

  if (!["agent", "sponsorer"].includes(role)) {
    return next(new ErrorHandler("Access denied", 403));
  }

  const { startDate, endDate, paymentStatus, page = 1, limit = 20 } = req.query;

  const filter = {
    beneficiaryId: userId,
    beneficiaryRole: role,
  };

  if (paymentStatus) {
    filter.paymentStatus = paymentStatus;
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  const skip = (Number(page) - 1) * Number(limit);

  const bills = await Billing.find(filter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await Billing.countDocuments(filter);

  res.status(200).json({
    success: true,
    page: Number(page),
    totalPages: Math.ceil(total / limit),
    totalRecords: total,
    bills,
  });
});

export const getMyBillingById = CatchAsyncError(async (req, res, next) => {
  const userId = req.user._id;
  const role = req.user.role;
  const { id } = req.params;

  if (!["agent", "sponsorer"].includes(role)) {
    return next(new ErrorHandler("Access denied", 403));
  }

  const billing = await Billing.findOne({
    _id: id,
    beneficiaryId: userId,
    beneficiaryRole: role,
  });

  if (!billing) {
    return next(new ErrorHandler("Billing record not found", 404));
  }

  res.status(200).json({
    success: true,
    billing,
  });
});

export const getMyBillingSummary = CatchAsyncError(async (req, res, next) => {
  const userId = req.user._id;
  const role = req.user.role;

  if (!["agent", "sponsorer"].includes(role)) {
    return next(new ErrorHandler("Access denied", 403));
  }

  const summary = await Billing.aggregate([
    {
      $match: {
        beneficiaryId: userId,
        beneficiaryRole: role,
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: "$paymentStatus",
        totalBills: { $sum: 1 },
        totalSubTotal: { $sum: "$subTotal" },
        totalGrandTotal: { $sum: "$grandTotal" },
      },
    },
  ]);

  const totals = {
    pending: { totalBills: 0, totalSubTotal: 0, totalGrandTotal: 0 },
    paid: { totalBills: 0, totalSubTotal: 0, totalGrandTotal: 0 },
    refunded: { totalBills: 0, totalSubTotal: 0, totalGrandTotal: 0 },
  };

  summary.forEach((s) => {
    if (totals[s._id]) {
      totals[s._id] = {
        totalBills: s.totalBills,
        totalSubTotal: s.totalSubTotal,
        totalGrandTotal: s.totalGrandTotal,
      };
    }
  });

  res.status(200).json({
    success: true,
    role,
    summary: totals,
  });
});
