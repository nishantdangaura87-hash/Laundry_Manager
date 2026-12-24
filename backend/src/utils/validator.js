const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const VALID_ROLES = ["staff", "owner"];
export const VALID_ORDER_STATUSES = ["Received", "Washing", "Ready", "Collected"];

export function isValidDateString(value) {
  if (typeof value !== "string" || !DATE_REGEX.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export const KATHMANDU_TIMEZONE = "Asia/Kathmandu";
const MOBILE_CHARS_REGEX = /^(?:\+\s*977)?[\d\s-]+$/;
const NEPAL_MOBILE_REGEX = /^9[678]\d{8}$/;

export function normalizePhoneKey(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length === 13 && digits.startsWith("977")) {
    return digits.slice(3);
  }
  return digits;
}

export function normalizeNepalMobile(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed || !MOBILE_CHARS_REGEX.test(trimmed)) {
    return null;
  }
  let stripped = trimmed.replace(/[\s-]+/g, "");
  if (stripped.startsWith("+977")) {
    stripped = stripped.slice(4);
  }
  if (!NEPAL_MOBILE_REGEX.test(stripped)) {
    return null;
  }
  return stripped;
}

export function todayDateString() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: KATHMANDU_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function validateRegister(body) {
  const { name, email, password, role } = body ?? {};
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string"
  ) {
    return "Name, email and password are required";
  }
  if (name.trim().length < 2) {
    return "Name must be at least 2 characters";
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return "Email is not valid";
  }
  if (password.length < 8) {
    return "Password must be at least 8 characters";
  }
  if (password.length > 72) {
    return "Password must be at most 72 characters";
  }
  if (role !== undefined && !VALID_ROLES.includes(role)) {
    return `Role must be one of: ${VALID_ROLES.join(", ")}`;
  }
  return null;
}

export function validateLogin(body) {
  const { email, password } = body ?? {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    return "Email and password are required";
  }
  return null;
}

export function validateCustomer(body, { skipPhoneFormatCheck = false } = {}) {
  const { full_name, phone, address } = body ?? {};
  const trimmedName = typeof full_name === "string" ? full_name.trim() : "";
  if (!trimmedName) {
    return "Customer name is required";
  }
  if (trimmedName.length < 2) {
    return "Customer name must be at least 2 characters";
  }
  if (typeof phone !== "string" || !phone.trim()) {
    return "Phone number is required";
  }
  if (!skipPhoneFormatCheck && !normalizeNepalMobile(phone)) {
    return "Enter a valid 10-digit Nepali mobile number starting with 96, 97, or 98 (spaces, hyphens, and +977 allowed)";
  }
  if (address !== undefined && typeof address !== "string") {
    return "Address must be a string";
  }
  return null;
}

export function validateClothingType(body, isPartial = false) {
  const { type_name, price_per_item } = body ?? {};

  if (!isPartial || type_name !== undefined) {
    if (typeof type_name !== "string" || type_name.trim().length < 2) {
      return "Clothing type name is required (at least 2 characters)";
    }
  }

  if (!isPartial || price_per_item !== undefined) {
    const price = Number(price_per_item);
    if (
      price_per_item === undefined ||
      price_per_item === null ||
      price_per_item === "" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      return "Price per item must be a positive number greater than 0";
    }
  }

  if (isPartial && type_name === undefined && price_per_item === undefined) {
    return "Provide type_name or price_per_item to update";
  }

  return null;
}

export function validateOrderItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    return "Order must contain at least one clothing item";
  }

  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (!item || typeof item !== "object") {
      return `Item at index ${i} is invalid`;
    }
    const typeId = Number(item.type_id);
    if (!Number.isInteger(typeId) || typeId <= 0) {
      return `Item at index ${i} must have a valid positive integer type_id`;
    }
    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity <= 0) {
      return `Item at index ${i} must have a quantity greater than 0`;
    }
    if (item.colour !== undefined && typeof item.colour !== "string") {
      return `Item at index ${i} colour must be a string`;
    }
    if (item.notes !== undefined && typeof item.notes !== "string") {
      return `Item at index ${i} notes must be a string`;
    }
  }

  return null;
}

export function validateOrderCreate(body) {
  const {
    customer_id,
    customer,
    customer_name,
    phone,
    address,
    order_date,
    collection_date,
    items,
  } = body ?? {};

  if (customer_id !== undefined && customer_id !== null) {
    const parsedId = Number(customer_id);
    if (!Number.isInteger(parsedId) || parsedId <= 0) {
      return "customer_id must be a valid positive integer";
    }
  } else {
    const customerPayload = customer ?? { full_name: customer_name, phone, address };
    const customerError = validateCustomer(customerPayload);
    if (customerError) {
      return customerError;
    }
  }

  const effectiveOrderDate = order_date ?? todayDateString();
  if (!isValidDateString(effectiveOrderDate)) {
    return "order_date must be in YYYY-MM-DD format";
  }

  if (!isValidDateString(collection_date)) {
    return "collection_date is required and must be in YYYY-MM-DD format";
  }

  if (collection_date < effectiveOrderDate) {
    return "collection_date cannot be earlier than order_date";
  }

  return validateOrderItems(items);
}

export function validateOrderStatus(status) {
  if (typeof status !== "string" || !VALID_ORDER_STATUSES.includes(status)) {
    return `Status must be one of: ${VALID_ORDER_STATUSES.join(", ")}`;
  }
  return null;
}
