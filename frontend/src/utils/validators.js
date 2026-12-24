const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_CHARS_REGEX = /^(?:\+\s*977)?[\d\s-]+$/;
const NEPAL_MOBILE_REGEX = /^9[678]\d{8}$/;

export function normalizePhoneKey(raw) {
  if (typeof raw !== "string") return "";
  const digits = raw.trim().replace(/\D/g, "");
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

export function validateCustomerForm({ full_name, phone, skipPhoneCheck = false }) {
  const errors = {};
  const trimmedName = typeof full_name === "string" ? full_name.trim() : "";
  if (!trimmedName) {
    errors.full_name = "Customer name is required";
  } else if (trimmedName.length < 2) {
    errors.full_name = "Customer name must be at least 2 characters";
  }
  if (!phone || !phone.trim()) {
    errors.phone = "Phone number is required";
  } else if (!skipPhoneCheck && !normalizeNepalMobile(phone)) {
    errors.phone =
      "Enter a valid 10-digit Nepali mobile starting with 96, 97, or 98 (spaces, hyphens, and +977 allowed)";
  }
  return errors;
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (!password) {
    errors.password = "Password is required";
  }
  return errors;
}

export function validateRegister({
  name,
  email,
  password,
  confirmPassword,
  acceptTerms,
}) {
  const errors = {};
  if (name.trim().length < 2) {
    errors.name = "Name must be at least 2 characters";
  }
  if (!email.trim()) {
    errors.email = "Email is required";
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.email = "Enter a valid email address";
  }
  if (password.length < 8) {
    errors.password = "Password must be at least 8 characters";
  } else if (password.length > 72) {
    errors.password = "Password must be at most 72 characters";
  }
  if (confirmPassword !== password) {
    errors.confirmPassword = "Passwords do not match";
  }
  if (!acceptTerms) {
    errors.acceptTerms = "You must accept the Terms and Conditions to register";
  }
  return errors;
}
