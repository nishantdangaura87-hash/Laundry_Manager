import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { createOrder } from "../api/orders";
import { getCustomers } from "../api/customers";
import { getClothingTypes } from "../api/pricing";
import { addDaysToDateISO, getKathmanduTodayISO } from "../utils/dates";
import { normalizeNepalMobile, normalizePhoneKey } from "../utils/validators";

export default function NewOrder() {
  const navigate = useNavigate();
  const [clothingTypes, setClothingTypes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [rackLocation, setRackLocation] = useState("");
  const [orderDate, setOrderDate] = useState(() => getKathmanduTodayISO());
  const [collectionDate, setCollectionDate] = useState(() =>
    addDaysToDateISO(getKathmanduTodayISO(), 2),
  );
  const [items, setItems] = useState([
    { type_id: "", quantity: 1, colour: "", notes: "" },
  ]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [conflictCustomer, setConflictCustomer] = useState(null);

  useEffect(() => {
    Promise.all([getClothingTypes(), getCustomers()])
      .then(([pricingRes, custRes]) => {
        const list = pricingRes.clothingTypes ?? [];
        setClothingTypes(list);
        setCustomers(custRes.customers ?? []);
        if (list.length > 0) {
          setItems((prev) =>
            prev.map((row, idx) =>
              idx === 0 && !row.type_id
                ? { ...row, type_id: String(list[0].type_id) }
                : row,
            ),
          );
        }
      })
      .catch((err) => setServerError(err.message));
  }, []);

  const priceMap = useMemo(() => {
    const map = new Map();
    for (const ct of clothingTypes) {
      map.set(String(ct.type_id), Number(ct.price_per_item));
    }
    return map;
  }, [clothingTypes]);

  const totalPrice = useMemo(() => {
    return items.reduce((sum, item) => {
      const price = priceMap.get(String(item.type_id)) ?? 0;
      const qty = Math.max(0, Number(item.quantity) || 0);
      return sum + price * qty;
    }, 0);
  }, [items, priceMap]);

  const phoneMatchWarning = useMemo(() => {
    const key = normalizePhoneKey(phone);
    if (!key || !customerName.trim()) return null;
    const match = customers.find((c) => normalizePhoneKey(c.phone) === key);
    if (!match) return null;
    if (
      match.full_name.trim().toLowerCase() === customerName.trim().toLowerCase()
    ) {
      return null;
    }
    return match;
  }, [phone, customerName, customers]);

  function clearFieldError(key) {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function handleItemChange(index, field, value) {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
    clearFieldError("items");
  }

  function addItemRow() {
    const defaultTypeId =
      clothingTypes.length > 0 ? String(clothingTypes[0].type_id) : "";
    setItems((prev) => [
      ...prev,
      { type_id: defaultTypeId, quantity: 1, colour: "", notes: "" },
    ]);
  }

  function removeItemRow(index) {
    setItems((prev) =>
      prev.length > 1 ? prev.filter((_, i) => i !== index) : prev,
    );
  }

  function validateForm() {
    const next = {};
    const trimmedName = customerName.trim();
    if (!trimmedName) {
      next.customerName = "Customer name is required";
    } else if (trimmedName.length < 2) {
      next.customerName = "Customer name must be at least 2 characters";
    }
    if (!phone.trim()) {
      next.phone = "Phone number is required";
    } else if (!normalizeNepalMobile(phone)) {
      next.phone =
        "Enter a valid 10-digit Nepali mobile starting with 96, 97, or 98 (spaces, hyphens, and +977 allowed)";
    }
    if (!orderDate) {
      next.orderDate = "Order date is required";
    }
    if (!collectionDate) {
      next.collectionDate = "Expected collection date is required";
    } else if (orderDate && collectionDate < orderDate) {
      next.collectionDate =
        "Collection date cannot be earlier than the order date";
    }

    if (items.length === 0) {
      next.items = "Add at least one clothing item";
    } else {
      for (let i = 0; i < items.length; i += 1) {
        const it = items[i];
        const qty = Number(it.quantity);
        if (!it.type_id || !priceMap.has(String(it.type_id))) {
          next.items = `Row ${i + 1}: select a valid clothing type`;
          break;
        }
        if (!Number.isInteger(qty) || qty <= 0) {
          next.items = `Row ${i + 1}: quantity must be a whole number of at least 1`;
          break;
        }
      }
    }

    setFieldErrors(next);
    return Object.keys(next).length === 0;
  }

  async function submitOrder(extra = {}) {
    if (submitLockRef.current) return;
    submitLockRef.current = true;
    setSubmitting(true);
    setServerError("");

    const validItems = items.map((it) => ({
      type_id: Number(it.type_id),
      quantity: Number(it.quantity),
      colour: it.colour.trim(),
      notes: it.notes.trim(),
    }));

    try {
      await createOrder({
        customer_name: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        rack_location: rackLocation.trim(),
        order_date: orderDate,
        collection_date: collectionDate,
        items: validItems,
        ...extra,
      });
      navigate("/orders");
    } catch (err) {
      if (
        err.status === 409 &&
        err.conflict?.type === "PHONE_NAME_MISMATCH" &&
        err.conflict?.existingCustomer
      ) {
        setConflictCustomer(err.conflict.existingCustomer);
      } else {
        setServerError(err.message);
      }
      submitLockRef.current = false;
      setSubmitting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerError("");
    if (!validateForm()) return;

    if (phoneMatchWarning) {
      setConflictCustomer(phoneMatchWarning);
      return;
    }

    await submitOrder();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Create New Order
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter customer details and clothing items for counter intake
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Alert>{serverError}</Alert>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Customer Details
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="customerName"
              label="Customer Name"
              placeholder="Customer full name"
              value={customerName}
              disabled={submitting}
              error={fieldErrors.customerName}
              onChange={(e) => {
                setCustomerName(e.target.value);
                clearFieldError("customerName");
              }}
            />
            <div>
              <Input
                id="phone"
                label="Phone Number"
                placeholder="98XXXXXXXX"
                value={phone}
                disabled={submitting}
                error={fieldErrors.phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearFieldError("phone");
                }}
              />
              {phoneMatchWarning && !fieldErrors.phone && (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  Note: {phoneMatchWarning.phone} already belongs to{" "}
                  <strong>{phoneMatchWarning.full_name}</strong>. You will be
                  asked to confirm before saving.
                </p>
              )}
            </div>
            <Input
              id="orderDate"
              type="date"
              label="Order Date"
              value={orderDate}
              disabled={submitting}
              error={fieldErrors.orderDate}
              onChange={(e) => {
                setOrderDate(e.target.value);
                clearFieldError("orderDate");
              }}
            />
            <Input
              id="collectionDate"
              type="date"
              label="Expected Collection Date"
              value={collectionDate}
              disabled={submitting}
              error={fieldErrors.collectionDate}
              onChange={(e) => {
                setCollectionDate(e.target.value);
                clearFieldError("collectionDate");
              }}
            />
            <Input
              id="address"
              label="Address (optional)"
              placeholder="Street / Ward"
              value={address}
              disabled={submitting}
              onChange={(e) => setAddress(e.target.value)}
            />
            <Input
              id="rackLocation"
              label="Rack Location (optional)"
              placeholder="e.g. Rack A-04"
              value={rackLocation}
              disabled={submitting}
              onChange={(e) => setRackLocation(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              Clothing Items
            </h2>
            <Button
              type="button"
              variant="outline"
              onClick={addItemRow}
              disabled={submitting}
              className="min-h-9 px-3.5 text-sm"
            >
              + Add Item
            </Button>
          </div>

          {fieldErrors.items && (
            <p className="mt-3 text-sm font-medium text-red-600">
              {fieldErrors.items}
            </p>
          )}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Clothing Type</th>
                  <th className="w-24 px-3 py-2.5">Quantity</th>
                  <th className="px-3 py-2.5">Colour</th>
                  <th className="px-3 py-2.5">Notes</th>
                  <th className="px-3 py-2.5 text-right">Price (Rs.)</th>
                  <th className="px-3 py-2.5 text-right">Subtotal</th>
                  <th className="w-20 px-3 py-2.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => {
                  const unitPrice = priceMap.get(String(item.type_id)) ?? 0;
                  const subtotal = unitPrice * Math.max(0, Number(item.quantity) || 0);
                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2.5">
                        <select
                          value={item.type_id}
                          disabled={submitting}
                          onChange={(e) =>
                            handleItemChange(idx, "type_id", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-brand-600"
                        >
                          {clothingTypes.map((ct) => (
                            <option key={ct.type_id} value={ct.type_id}>
                              {ct.type_name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={item.quantity}
                          disabled={submitting}
                          onChange={(e) =>
                            handleItemChange(idx, "quantity", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-brand-600"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          placeholder="Colour"
                          value={item.colour}
                          disabled={submitting}
                          onChange={(e) =>
                            handleItemChange(idx, "colour", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-brand-600"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          placeholder="Wash / press notes"
                          value={item.notes}
                          disabled={submitting}
                          onChange={(e) =>
                            handleItemChange(idx, "notes", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-brand-600"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-600">
                        {unitPrice}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                        Rs. {subtotal}
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => removeItemRow(idx)}
                          disabled={items.length <= 1 || submitting}
                          className="rounded px-2 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-40"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-5 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600">
              Total Price:{" "}
              <span className="text-2xl font-bold text-slate-900">
                Rs. {totalPrice}
              </span>
            </p>
            <div className="flex w-full gap-3 sm:w-auto">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/orders")}
                disabled={submitting}
                className="flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="flex-1 sm:flex-none"
              >
                {submitting ? "Creating..." : "Create Order"}
              </Button>
            </div>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(conflictCustomer)}
        title="Phone number already registered"
        message={
          conflictCustomer
            ? `Phone ${conflictCustomer.phone} already belongs to "${conflictCustomer.full_name}", but you entered "${customerName.trim()}". Use the existing customer record without overwriting it, or create a separate customer record?`
            : ""
        }
        confirmLabel={
          conflictCustomer ? `Use "${conflictCustomer.full_name}"` : "Use existing"
        }
        secondaryLabel="Create separate record"
        busy={submitting}
        onConfirm={() => {
          const id = conflictCustomer.customer_id;
          setConflictCustomer(null);
          submitOrder({ customer_id: id });
        }}
        onSecondary={() => {
          setConflictCustomer(null);
          submitOrder({ customer_conflict_action: "create_new" });
        }}
        onCancel={() => setConflictCustomer(null)}
      />
    </div>
  );
}
