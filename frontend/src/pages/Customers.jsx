import { useEffect, useMemo, useState } from "react";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  updateCustomer,
} from "../api/customers";
import {
  normalizePhoneKey,
  validateCustomerForm,
} from "../utils/validators";

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingCustomer, setEditingCustomer] = useState(null);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [pendingConflictPayload, setPendingConflictPayload] = useState(null);
  const [pendingDeleteCustomer, setPendingDeleteCustomer] = useState(null);

  useEffect(() => {
    let active = true;
    getCustomers(search)
      .then((data) => {
        if (!active) return;
        setCustomers(data.customers ?? []);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search]);

  function startEdit(customer) {
    setEditingCustomer(customer);
    setForm({
      full_name: customer.full_name || "",
      phone: customer.phone || "",
      address: customer.address || "",
    });
    setFieldErrors({});
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingCustomer(null);
    setForm({ full_name: "", phone: "", address: "" });
    setFieldErrors({});
  }

  const phoneMatchWarning = useMemo(() => {
    const key = normalizePhoneKey(form.phone);
    if (!key) return null;
    const match = customers.find(
      (c) =>
        normalizePhoneKey(c.phone) === key &&
        c.customer_id !== editingCustomer?.customer_id,
    );
    return match || null;
  }, [form.phone, customers, editingCustomer]);

  async function saveCustomer(confirmDuplicate = false) {
    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      full_name: form.full_name.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      ...(confirmDuplicate ? { confirm_duplicate: true } : {}),
    };

    try {
      if (editingCustomer) {
        const res = await updateCustomer(editingCustomer.customer_id, payload);
        setCustomers((prev) =>
          prev.map((c) =>
            c.customer_id === editingCustomer.customer_id ? res.customer : c,
          ),
        );
        setSuccess("Customer updated successfully.");
      } else {
        const res = await createCustomer(payload);
        setCustomers((prev) => [res.customer, ...prev]);
        setSuccess("Customer added successfully.");
      }
      resetForm();
      setPendingConflictPayload(null);
    } catch (err) {
      if (
        err.status === 409 &&
        err.conflict?.type === "PHONE_EXISTS" &&
        err.conflict?.existingCustomer
      ) {
        setPendingConflictPayload({
          existing: err.conflict.existingCustomer,
        });
      } else {
        setError(err.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const phoneUnchanged =
      Boolean(editingCustomer) &&
      form.phone.trim() === (editingCustomer?.phone || "");
    const nextErrors = validateCustomerForm({
      ...form,
      skipPhoneCheck: phoneUnchanged,
    });
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (phoneMatchWarning) {
      setPendingConflictPayload({ existing: phoneMatchWarning });
      return;
    }

    await saveCustomer(false);
  }

  async function confirmDeleteCustomer() {
    if (!pendingDeleteCustomer) return;
    const customer = pendingDeleteCustomer;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await deleteCustomer(customer.customer_id);
      setCustomers((prev) =>
        prev.filter((c) => c.customer_id !== customer.customer_id),
      );
      setSuccess(`Customer "${customer.full_name}" deleted.`);
      if (editingCustomer?.customer_id === customer.customer_id) resetForm();
      setPendingDeleteCustomer(null);
    } catch (err) {
      setError(err.message);
      setPendingDeleteCustomer(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Customers
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Customer contact details and order counts
        </p>
      </div>

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-slate-200 bg-white p-6"
      >
        <h2 className="text-base font-semibold text-slate-900">
          {editingCustomer ? "Edit Customer" : "Add New Customer"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            id="full_name"
            label="Full Name"
            placeholder="Customer full name"
            value={form.full_name}
            error={fieldErrors.full_name}
            onChange={(e) => {
              setForm({ ...form, full_name: e.target.value });
              setFieldErrors((prev) => ({ ...prev, full_name: "" }));
            }}
          />
          <div>
            <Input
              id="phone"
              label="Phone Number"
              placeholder="98XXXXXXXX"
              value={form.phone}
              error={fieldErrors.phone}
              onChange={(e) => {
                setForm({ ...form, phone: e.target.value });
                setFieldErrors((prev) => ({ ...prev, phone: "" }));
              }}
            />
            {phoneMatchWarning && !fieldErrors.phone && (
              <p className="mt-1 text-xs font-medium text-amber-700">
                Phone matches existing customer{" "}
                <strong>{phoneMatchWarning.full_name}</strong>.
              </p>
            )}
          </div>
          <Input
            id="address"
            label="Address (optional)"
            placeholder="Street / Ward"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        <div className="mt-4 flex justify-end gap-3">
          {editingCustomer && (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting
              ? "Saving..."
              : editingCustomer
                ? "Update Customer"
                : "Add Customer"}
          </Button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Customer Directory ({customers.length})
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or phone..."
            className="min-h-10 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm outline-none focus:border-brand-600 focus:bg-white sm:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Phone</th>
                <th className="px-5 py-3">Address</th>
                <th className="px-5 py-3 text-right">Orders</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    Loading customers...
                  </td>
                </tr>
              )}
              {!loading && customers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No customers found.
                  </td>
                </tr>
              )}
              {!loading &&
                customers.map((c) => {
                  const hasOrders = (c.order_count ?? 0) > 0;
                  return (
                    <tr key={c.customer_id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-medium text-slate-900">
                        {c.full_name}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                        {c.phone}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {c.address || "—"}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right text-slate-700">
                        {c.order_count ?? 0}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(c)}
                            className="text-sm font-semibold text-brand-700 hover:underline"
                          >
                            Edit
                          </button>
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={hasOrders}
                              onClick={() => setPendingDeleteCustomer(c)}
                              className="text-sm font-semibold text-red-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline"
                            >
                              Delete
                            </button>
                            {hasOrders && (
                              <span className="text-xs text-slate-500">
                                (Has orders)
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingConflictPayload)}
        title="Phone Number Already Registered"
        message={
          pendingConflictPayload
            ? `Phone ${pendingConflictPayload.existing.phone} already belongs to "${pendingConflictPayload.existing.full_name}". Do you still want to save a separate record with this phone number?`
            : ""
        }
        confirmLabel="Save Duplicate Anyway"
        busy={submitting}
        onConfirm={() => saveCustomer(true)}
        onCancel={() => setPendingConflictPayload(null)}
      />

      <ConfirmDialog
        open={Boolean(pendingDeleteCustomer)}
        title="Delete Customer"
        message={
          pendingDeleteCustomer
            ? `Are you sure you want to delete customer "${pendingDeleteCustomer.full_name}" (${pendingDeleteCustomer.phone})?`
            : ""
        }
        confirmLabel="Delete Customer"
        confirmVariant="danger"
        busy={submitting}
        onConfirm={confirmDeleteCustomer}
        onCancel={() => setPendingDeleteCustomer(null)}
      />
    </div>
  );
}
