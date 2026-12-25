import { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { useAuth } from "../hooks/useAuth";
import {
  createClothingType,
  deleteClothingType,
  getClothingTypes,
  updateClothingType,
} from "../api/pricing";

export default function Pricing() {
  const { user } = useAuth();
  const isOwner = user?.role === "owner";

  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ type_name: "", price_per_item: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [pendingDeleteType, setPendingDeleteType] = useState(null);

  useEffect(() => {
    let active = true;
    getClothingTypes()
      .then((data) => {
        if (!active) return;
        setTypes(data.clothingTypes ?? []);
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
  }, []);

  function startEdit(ct) {
    setEditingId(ct.type_id);
    setForm({
      type_name: ct.type_name,
      price_per_item: String(ct.price_per_item),
    });
    setFieldErrors({});
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingId(null);
    setForm({ type_name: "", price_per_item: "" });
    setFieldErrors({});
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const nextErrors = {};
    const price = Number(form.price_per_item);
    if (form.type_name.trim().length < 2) {
      nextErrors.type_name = "Clothing type name must be at least 2 characters";
    }
    if (
      form.price_per_item === "" ||
      !Number.isFinite(price) ||
      price <= 0
    ) {
      nextErrors.price_per_item =
        "Price per item must be a positive number greater than 0";
    }
    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        type_name: form.type_name.trim(),
        price_per_item: price,
      };
      if (editingId) {
        const res = await updateClothingType(editingId, payload);
        setTypes((prev) =>
          prev.map((t) => (t.type_id === editingId ? res.clothingType : t)),
        );
        setSuccess("Clothing price updated. Existing orders keep their recorded prices.");
      } else {
        const res = await createClothingType(payload);
        setTypes((prev) => [...prev, res.clothingType]);
        setSuccess("Clothing type added.");
      }
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDeleteType() {
    if (!pendingDeleteType) return;
    const ct = pendingDeleteType;
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await deleteClothingType(ct.type_id);
      setTypes((prev) => prev.filter((t) => t.type_id !== ct.type_id));
      setSuccess(`Clothing type "${ct.type_name}" deleted.`);
      if (editingId === ct.type_id) resetForm();
      setPendingDeleteType(null);
    } catch (err) {
      setError(err.message);
      setPendingDeleteType(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Clothing Prices
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Standard item pricing used when creating new orders
        </p>
      </div>

      {!isOwner && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Only the Shop Owner can add, edit, or delete clothing prices. Staff
          members have view-only access.
        </div>
      )}

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      {isOwner && (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-xl border border-slate-200 bg-white p-6"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Edit Clothing Price" : "Add Clothing Type"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="type_name"
              label="Clothing Type"
              placeholder="e.g. Winter Coat"
              value={form.type_name}
              error={fieldErrors.type_name}
              onChange={(e) => {
                setForm({ ...form, type_name: e.target.value });
                setFieldErrors((prev) => ({ ...prev, type_name: "" }));
              }}
            />
            <Input
              id="price_per_item"
              type="number"
              min="1"
              step="0.01"
              label="Price per Item (Rs.)"
              placeholder="150"
              value={form.price_per_item}
              error={fieldErrors.price_per_item}
              onChange={(e) => {
                setForm({ ...form, price_per_item: e.target.value });
                setFieldErrors((prev) => ({ ...prev, price_per_item: "" }));
              }}
            />
          </div>
          <div className="mt-4 flex justify-end gap-3">
            {editingId && (
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={submitting}>
              {submitting
                ? "Saving..."
                : editingId
                  ? "Update Price"
                  : "Add Clothing Type"}
            </Button>
          </div>
        </form>
      )}

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Price List ({types.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Clothing Type</th>
                <th className="px-5 py-3 text-right">Price (Rs.)</th>
                {isOwner && <th className="px-5 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={isOwner ? 3 : 2}
                    className="px-5 py-8 text-center text-slate-500"
                  >
                    Loading clothing prices...
                  </td>
                </tr>
              )}
              {!loading &&
                types.map((ct) => (
                  <tr key={ct.type_id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5 font-medium text-slate-900">
                      {ct.type_name}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold text-slate-900">
                      Rs. {ct.price_per_item}
                    </td>
                    {isOwner && (
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(ct)}
                            className="text-sm font-semibold text-brand-700 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteType(ct)}
                            className="text-sm font-semibold text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteType)}
        title="Delete Clothing Type"
        message={
          pendingDeleteType
            ? `Are you sure you want to delete "${pendingDeleteType.type_name}" (Rs. ${pendingDeleteType.price_per_item})?`
            : ""
        }
        confirmLabel="Delete"
        confirmVariant="danger"
        busy={submitting}
        onConfirm={confirmDeleteType}
        onCancel={() => setPendingDeleteType(null)}
      />
    </div>
  );
}
