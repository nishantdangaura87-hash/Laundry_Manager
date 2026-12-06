import { AppError } from "../utils/AppError.js";
import { validateCustomer } from "../utils/validator.js";
import {
  findAllCustomers,
  findCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
} from "../models/customerModel.js";

function parsePositiveId(rawId, label = "Customer ID") {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return id;
}

export async function getCustomers(req, res) {
  const search = typeof req.query.search === "string" ? req.query.search : "";
  const customers = await findAllCustomers(search);
  res.json({ customers });
}

export async function getCustomerById(req, res) {
  const id = parsePositiveId(req.params.id);
  const customer = await findCustomerById(id);
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }
  res.json({ customer });
}

export async function addCustomer(req, res) {
  const error = validateCustomer(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const customer = await createCustomer(req.body);
  res.status(201).json({
    message: "Customer created successfully",
    customer,
  });
}

export async function editCustomer(req, res) {
  const id = parsePositiveId(req.params.id);
  const error = validateCustomer(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const customer = await updateCustomer(id, req.body);
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }

  res.json({
    message: "Customer updated successfully",
    customer,
  });
}

export async function removeCustomer(req, res) {
  const id = parsePositiveId(req.params.id);
  const customer = await deleteCustomer(id);
  if (!customer) {
    throw new AppError("Customer not found", 404);
  }

  res.json({
    message: "Customer deleted successfully",
    customer,
  });
}
