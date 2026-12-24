import { AppError } from "../utils/AppError.js";
import { validateCustomer } from "../utils/validator.js";
import {
  findAllCustomers,
  findCustomerById,
  findCustomersByNormalizedPhone,
  countOrdersByCustomerId,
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

  const { full_name, phone, confirm_duplicate } = req.body;
  const matches = await findCustomersByNormalizedPhone(phone);
  if (matches.length > 0 && confirm_duplicate !== true) {
    const existing = matches[0];
    const sameName =
      existing.full_name.trim().toLowerCase() === full_name.trim().toLowerCase();
    throw new AppError(
      sameName
        ? `A customer named "${existing.full_name}" already exists with phone ${existing.phone}.`
        : `Phone ${existing.phone} already belongs to "${existing.full_name}". Confirm before creating another customer with this number.`,
      409,
      {
        conflict: {
          type: "PHONE_EXISTS",
          existingCustomer: existing,
        },
      },
    );
  }

  const customer = await createCustomer(req.body);
  res.status(201).json({
    message: "Customer created successfully",
    customer,
  });
}

export async function editCustomer(req, res) {
  const id = parsePositiveId(req.params.id);
  const existing = await findCustomerById(id);
  if (!existing) {
    throw new AppError("Customer not found", 404);
  }

  // Do not block editing name/address if the customer's existing stored number predates mobile validation
  const phoneUnchanged =
    typeof req.body?.phone === "string" &&
    req.body.phone.trim() === existing.phone;
  const error = validateCustomer(req.body, {
    skipPhoneFormatCheck: phoneUnchanged,
  });
  if (error) {
    throw new AppError(error, 400);
  }

  const { phone, confirm_duplicate } = req.body;
  const matches = await findCustomersByNormalizedPhone(phone, id);
  if (matches.length > 0 && confirm_duplicate !== true) {
    const conflictCust = matches[0];
    throw new AppError(
      `Phone ${conflictCust.phone} is already used by "${conflictCust.full_name}". Confirm before saving a duplicate phone number.`,
      409,
      {
        conflict: {
          type: "PHONE_EXISTS",
          existingCustomer: conflictCust,
        },
      },
    );
  }

  const customer = await updateCustomer(id, req.body);
  res.json({
    message: "Customer updated successfully",
    customer,
  });
}

export async function removeCustomer(req, res) {
  const id = parsePositiveId(req.params.id);
  const existing = await findCustomerById(id);
  if (!existing) {
    throw new AppError("Customer not found", 404);
  }

  const orderCount = await countOrdersByCustomerId(id);
  if (orderCount > 0) {
    throw new AppError(
      `Cannot delete "${existing.full_name}" because they have ${orderCount} existing order${orderCount === 1 ? "" : "s"}.`,
      409,
    );
  }

  const customer = await deleteCustomer(id);
  res.json({
    message: "Customer deleted successfully",
    customer,
  });
}
