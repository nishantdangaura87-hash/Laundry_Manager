import { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  updateCustomer,
} from "../api/customers";

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ full_name: "", phone: "", address: "" });
  const [submitting, setSubmitting] = useState(false);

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
    setEditingId(customer.customer_id);
    setForm({
      full_name: customer.full_name || "",
      phone: customer.phone || "",
      address: customer.address || "",
    });
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingId(null);
    setForm({ full_name: "", phone: "", address: "" });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (form.full_name.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!form.phone.trim()) {
      setError("Phone number is required.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingId) {
        const res = await updateCustomer(editingId, form);
        setCustomers((prev) =>
          prev.map((c) =>
            c.customer_id === editingId ? res.customer : c,
          ),
        );
        setSuccess("Customer updated successfully.");
      } else {
        const res = await createCustomer(form);
        setCustomers((prev) => [res.customer, ...prev]);
        setSuccess("Customer added successfully.");
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id) {
    setError("");
    setSuccess("");
    try {
      await deleteCustomer(id);
      setCustomers((prev) => prev.filter((c) => c.customer_id !== id));
      setSuccess("Customer deleted successfully.");
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Customers</h1>
          <p className="text-xs text-slate-500">
            Create, view, update, and remove customer records
          </p>
        </div>
        <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
          {customers.length} total customer{customers.length === 1 ? "" : "s"}
        </span>
      </div>

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs"
      >
        <h2 className="text-base font-semibold text-slate-900">
          {editingId ? "Edit Customer" : "Add New Customer"}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            id="full_name"
            label="Full Name"
            placeholder="Ramesh Thapa"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          />
          <Input
            id="phone"
            label="Phone Number"
            placeholder="9851023456"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
          />
          <Input
            id="address"
            label="Address"
            placeholder="Thamel, Ward 29"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />
        </div>
        <div className="mt-4 flex justify-end gap-3">
          {editingId && (
            <Button type="button" variant="outline" onClick={resetForm} className="min-h-10">
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={submitting} className="min-h-10">
            {submitting
              ? "Saving..."
              : editingId
                ? "Update Customer"
                : "Add Customer"}
          </Button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col gap-3 p-5 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold text-slate-900">
            Customer Directory ({customers.length})
          </h2>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or phone..."
            className="min-h-9 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-3 text-sm outline-none focus:border-brand-500 focus:bg-white sm:w-64"
          />
        </div>

        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full text-left text-sm">
            <thead className="rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="rounded-l-lg px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Address</th>
                <th className="rounded-r-lg px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    Loading customers...
                  </td>
                </tr>
              )}
              {!loading && customers.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                    No customers found.
                  </td>
                </tr>
              )}
              {!loading &&
                customers.map((c) => (
                  <tr key={c.customer_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-700">
                          {getInitials(c.full_name)}
                        </span>
                        <span className="font-medium text-slate-900">
                          {c.full_name}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {c.phone}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">
                      {c.address || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          className="text-sm font-semibold text-brand-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c.customer_id)}
                          className="text-sm font-semibold text-rose-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
