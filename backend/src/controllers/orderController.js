import { AppError } from "../utils/AppError.js";
import {
  isValidDateString,
  todayDateString,
  validateOrderCreate,
  validateOrderItems,
  validateOrderStatus,
} from "../utils/validator.js";
import {
  createOrderWithItems,
  findOrders,
  findCollectionOrders,
  findOrderByIdOrCode,
  updateOrderStatus,
  updateOrderCollectionDate,
  updateOrder,
  deleteOrder,
} from "../models/orderModel.js";

export async function getOrders(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const status = typeof req.query.status === "string" ? req.query.status : "";
  const date = typeof req.query.date === "string" ? req.query.date : "";
  const overdue = req.query.overdue === "true";
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  if (status && status !== "All") {
    const statusErr = validateOrderStatus(status);
    if (statusErr) {
      throw new AppError(statusErr, 400);
    }
  }

  if (date && !isValidDateString(date)) {
    throw new AppError("date filter must be in YYYY-MM-DD format", 400);
  }

  const result = await findOrders({ search, status, date, overdue, page, limit });
  res.json(result);
}

export async function getCollectionQueue(req, res) {
  const overdue = req.query.overdue === "true";
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const result = await findCollectionOrders({ overdue, search });
  res.json(result);
}

export async function getOrderById(req, res) {
  const order = await findOrderByIdOrCode(req.params.id);
  if (!order) {
    throw new AppError("Order not found", 404);
  }
  res.json({ order });
}

export async function createOrder(req, res) {
  const error = validateOrderCreate(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const {
    customer_id,
    customer,
    customer_name,
    phone,
    address,
    customer_conflict_action,
    order_date,
    collection_date,
    rack_location,
    items,
  } = req.body;

  const order = await createOrderWithItems({
    customer_id: customer_id ? Number(customer_id) : null,
    customerPayload: customer ?? { full_name: customer_name, phone, address },
    customer_conflict_action,
    created_by: req.userId,
    order_date: order_date ?? todayDateString(),
    collection_date,
    rack_location,
    items,
  });

  res.status(201).json({
    message: "Laundry order created successfully",
    order,
  });
}

export async function editOrder(req, res) {
  const { collection_date, rack_location, status, items } = req.body ?? {};

  if (
    collection_date === undefined &&
    rack_location === undefined &&
    status === undefined &&
    items === undefined
  ) {
    throw new AppError(
      "Provide at least one field (collection_date, rack_location, status, items) to update",
      400,
    );
  }

  if (collection_date !== undefined && !isValidDateString(collection_date)) {
    throw new AppError("collection_date must be in YYYY-MM-DD format", 400);
  }

  if (status !== undefined) {
    const statusErr = validateOrderStatus(status);
    if (statusErr) {
      throw new AppError(statusErr, 400);
    }
  }

  if (items !== undefined) {
    const itemsErr = validateOrderItems(items);
    if (itemsErr) {
      throw new AppError(itemsErr, 400);
    }
  }

  const order = await updateOrder(req.params.id, {
    collection_date,
    rack_location,
    status,
    items,
  });
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  res.json({
    message: "Order updated successfully",
    order,
  });
}

export async function changeOrderStatus(req, res) {
  const { status } = req.body ?? {};
  const error = validateOrderStatus(status);
  if (error) {
    throw new AppError(error, 400);
  }

  const order = await updateOrderStatus(req.params.id, status);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  res.json({
    message: `Order status updated to ${status}`,
    order,
  });
}

export async function changeCollectionDate(req, res) {
  const { collection_date } = req.body ?? {};
  if (!isValidDateString(collection_date)) {
    throw new AppError(
      "collection_date is required and must be in YYYY-MM-DD format",
      400,
    );
  }

  const order = await updateOrderCollectionDate(req.params.id, collection_date);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  res.json({
    message: "Collection date updated successfully",
    order,
  });
}

export async function markOrderCollected(req, res) {
  const order = await updateOrderStatus(req.params.id, "Collected");
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  res.json({
    message: "Order marked as collected",
    order,
  });
}

export async function removeOrder(req, res) {
  const order = await deleteOrder(req.params.id);
  if (!order) {
    throw new AppError("Order not found", 404);
  }

  res.json({
    message: "Order deleted successfully",
    order,
  });
}
