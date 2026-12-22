import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Input from "../components/ui/Input";
import Alert from "../components/ui/Alert";
import { createOrder } from "../api/orders";
import { getClothingTypes } from "../api/pricing";

function getTodayISO() {
  return new Date().toISOString().slice(0, 10);
}

function getDefaultCollectionISO() {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return d.toISOString().slice(0, 10);
}

export default function NewOrder() {
  const navigate = useNavigate();
  const [clothingTypes, setClothingTypes] = useState([]);
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [rackLocation, setRackLocation] = useState("");
  const [orderDate, setOrderDate] = useState(getTodayISO());
  const [collectionDate, setCollectionDate] = useState(getDefaultCollectionISO());
  const [items, setItems] = useState([
    { type_id: "", quantity: 1, colour: "", notes: "" },
  ]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getClothingTypes()
      .then((data) => {
        const list = data.clothingTypes ?? [];
        setClothingTypes(list);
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
      .catch((err) => setError(err.message));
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

  const totalPieces = useMemo(() => {
    return items.reduce((sum, item) => sum + Math.max(0, Number(item.quantity) || 0), 0);
  }, [items]);

  function handleItemChange(index, field, value) {
    setItems((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row)),
    );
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (customerName.trim().length < 2) {
      setError("Customer name must be at least 2 characters.");
      return;
    }
    if (!phone.trim()) {
      setError("Phone number is required.");
      return;
    }
    if (!collectionDate) {
      setError("Collection date is required.");
      return;
    }

    const validItems = items
      .filter((it) => it.type_id && Number(it.quantity) > 0)
      .map((it) => ({
        type_id: Number(it.type_id),
        quantity: Number(it.quantity),
        colour: it.colour.trim(),
        notes: it.notes.trim(),
      }));

    if (validItems.length === 0) {
      setError("Add at least one valid clothing item.");
      return;
    }

    setSubmitting(true);
    try {
      await createOrder({
        customer_name: customerName.trim(),
        phone: phone.trim(),
        address: address.trim(),
        rack_location: rackLocation.trim(),
        order_date: orderDate,
        collection_date: collectionDate,
        items: validItems,
      });
      navigate("/orders");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-2xs">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Create New Order</h1>
          <p className="text-xs text-slate-500">
            Enter customer details and clothing items for counter intake
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="rounded-full bg-brand-50 px-3 py-1 font-semibold text-brand-700">
            {totalPieces} piece{totalPieces === 1 ? "" : "s"}
          </span>
          <span className="rounded-full bg-emerald-50 px-3 py-1 font-bold text-emerald-700">
            Total: Rs. {totalPrice}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Alert>{error}</Alert>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-slate-900">
            Customer Details
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Input
              id="customerName"
              label="Customer Name"
              placeholder="Aayush Shrestha"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
            <Input
              id="phone"
              label="Phone Number"
              placeholder="9841234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Input
              id="orderDate"
              type="date"
              label="Order Date"
              value={orderDate}
              onChange={(e) => setOrderDate(e.target.value)}
            />
            <Input
              id="collectionDate"
              type="date"
              label="Collection Date"
              value={collectionDate}
              onChange={(e) => setCollectionDate(e.target.value)}
            />
            <Input
              id="address"
              label="Address (optional)"
              placeholder="Thamel, Kathmandu"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            <Input
              id="rackLocation"
              label="Rack Location (optional)"
              placeholder="Rack A-04"
              value={rackLocation}
              onChange={(e) => setRackLocation(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-semibold text-slate-900">
              Clothing Items
            </h2>
            <Button
              type="button"
              variant="outline"
              onClick={addItemRow}
              className="min-h-9 px-3.5 text-xs"
            >
              + Add Item
            </Button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="rounded-lg bg-slate-50 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="rounded-l-lg px-3 py-3">Clothing Type</th>
                  <th className="w-24 px-3 py-3">Quantity</th>
                  <th className="px-3 py-3">Colour</th>
                  <th className="px-3 py-3">Notes</th>
                  <th className="px-3 py-3 text-right">Price (Rs.)</th>
                  <th className="px-3 py-3 text-right">Subtotal</th>
                  <th className="w-20 rounded-r-lg px-3 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item, idx) => {
                  const unitPrice = priceMap.get(String(item.type_id)) ?? 0;
                  const subtotal = unitPrice * (Number(item.quantity) || 0);
                  return (
                    <tr key={idx}>
                      <td className="px-3 py-2.5">
                        <select
                          value={item.type_id}
                          onChange={(e) =>
                            handleItemChange(idx, "type_id", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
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
                          value={item.quantity}
                          onChange={(e) =>
                            handleItemChange(idx, "quantity", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          placeholder="Light Blue"
                          value={item.colour}
                          onChange={(e) =>
                            handleItemChange(idx, "colour", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <input
                          type="text"
                          placeholder="Normal wash & iron"
                          value={item.notes}
                          onChange={(e) =>
                            handleItemChange(idx, "notes", e.target.value)
                          }
                          className="min-h-10 w-full rounded-lg border border-slate-200 bg-[#f8fafc] px-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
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
                          disabled={items.length <= 1}
                          className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40"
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

          <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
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
                className="min-h-10 flex-1 sm:flex-none"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={submitting}
                className="min-h-10 flex-1 sm:flex-none"
              >
                {submitting ? "Creating..." : "Create Order"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
