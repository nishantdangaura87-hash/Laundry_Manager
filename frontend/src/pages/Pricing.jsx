import { useEffect, useState } from "react";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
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
  const [submitting, setSubmitting] = useState(false);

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
    setError("");
    setSuccess("");
  }

  function resetForm() {
    setEditingId(null);
    setForm({ type_name: "", price_per_item: "" });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    const price = Number(form.price_per_item);
    if (form.type_name.trim().length < 2) {
      setError("Clothing type name must be at least 2 characters.");
      return;
    }
    if (!Number.isFinite(price) || price <= 0) {
      setError("Price per item must be a positive number.");
      return;
    }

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
        setSuccess("Clothing price updated.");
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

  async function handleDelete(id) {
    setError("");
    setSuccess("");
    try {
      await deleteClothingType(id);
      setTypes((prev) => prev.filter((t) => t.type_id !== id));
      setSuccess("Clothing type deleted.");
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Clothing Prices</h1>
          <p className="text-xs text-slate-500">
            Standard item pricing used across counter orders
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold capitalize ${
            isOwner
              ? "bg-brand-50 text-brand-700"
              : "bg-slate-100 text-slate-700"
          }`}
        >
          {user?.role} {isOwner ? "(Full Access)" : "(View Only)"}
        </span>
      </div>

      {!isOwner && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-800">
          Role-Based Access Control (RBAC): Only the <strong>Shop Owner</strong>{" "}
          can add, edit, or delete clothing prices. Staff members have read-only
          access.
        </div>
      )}

      <Alert>{error}</Alert>
      {success && <Alert type="success">{success}</Alert>}

      {isOwner && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {editingId ? "Edit Clothing Price" : "Add Clothing Type"}
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="type_name"
              label="Clothing Type"
              placeholder="Winter Coat"
              value={form.type_name}
              onChange={(e) => setForm({ ...form, type_name: e.target.value })}
            />
            <Input
              id="price_per_item"
              type="number"
              min="1"
              step="0.01"
              label="Price per Item (Rs.)"
              placeholder="150"
              value={form.price_per_item}
              onChange={(e) =>
                setForm({ ...form, price_per_item: e.target.value })
              }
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
                  ? "Update Price"
                  : "Add Clothing Type"}
            </Button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="p-5 pb-3">
          <h2 className="text-base font-semibold text-slate-900">
            Price List ({types.length})
          </h2>
        </div>
        <div className="overflow-x-auto px-5 pb-5">
          <table className="w-full text-left text-sm">
            <thead className="rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="rounded-l-lg px-4 py-3">Clothing Type</th>
                <th className={`px-4 py-3 text-right ${!isOwner ? "rounded-r-lg" : ""}`}>
                  Price (Rs.)
                </th>
                {isOwner && (
                  <th className="rounded-r-lg px-4 py-3 text-right">Actions</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td
                    colSpan={isOwner ? 3 : 2}
                    className="px-4 py-8 text-center text-slate-500"
                  >
                    Loading clothing prices...
                  </td>
                </tr>
              )}
              {!loading &&
                types.map((ct) => (
                  <tr key={ct.type_id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-medium text-slate-900">
                      {ct.type_name}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900">
                      Rs. {ct.price_per_item}
                    </td>
                    {isOwner && (
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => startEdit(ct)}
                            className="text-sm font-semibold text-brand-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ct.type_id)}
                            className="text-sm font-semibold text-rose-600 hover:underline"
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
    </div>
  );
}
