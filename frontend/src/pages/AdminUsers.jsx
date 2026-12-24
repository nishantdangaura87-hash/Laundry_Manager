import { useEffect, useState } from "react";
import Alert from "../components/ui/Alert";
import Avatar from "../components/ui/Avatar";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import { useAuth } from "../hooks/useAuth";
import {
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
} from "../api/adminUsers";
import { formatCalendarDate } from "../utils/dates";

export default function AdminUsers() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [pendingDeleteUser, setPendingDeleteUser] = useState(null);

  useEffect(() => {
    getAdminUsers()
      .then((res) => setUsers(res.users ?? []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleRoleChange(id, role) {
    setError("");
    setNotice("");
    try {
      const res = await updateAdminUser(id, { role });
      setUsers((prev) => prev.map((u) => (u.id === id ? res.user : u)));
      setNotice("User role updated.");
    } catch (err) {
      setError(err.message);
    }
  }

  async function confirmDeleteUser() {
    if (!pendingDeleteUser) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await deleteAdminUser(pendingDeleteUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== pendingDeleteUser.id));
      setNotice(`User "${pendingDeleteUser.name}" removed.`);
      setPendingDeleteUser(null);
    } catch (err) {
      setError(err.message);
      setPendingDeleteUser(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Staff &amp; Admin Users
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage registered shop staff and owner accounts
        </p>
      </div>

      <Alert>{error}</Alert>
      <Alert type="success">{notice}</Alert>

      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Registered Accounts ({users.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">User</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Joined</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    Loading users...
                  </td>
                </tr>
              )}
              {!loading &&
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="sm" />
                        <span className="font-medium text-slate-900">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{u.email}</td>
                    <td className="px-5 py-3.5">
                      <select
                        value={u.role}
                        disabled={u.id === currentUser?.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-brand-600 disabled:opacity-50"
                      >
                        <option value="staff">staff</option>
                        <option value="owner">owner</option>
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                      {formatCalendarDate(u.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      {u.id !== currentUser?.id ? (
                        <button
                          type="button"
                          onClick={() => setPendingDeleteUser(u)}
                          className="text-xs font-semibold text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Current</span>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteUser)}
        title="Delete User"
        message={
          pendingDeleteUser
            ? `Are you sure you want to remove "${pendingDeleteUser.name}" (${pendingDeleteUser.email})?`
            : ""
        }
        confirmLabel="Delete User"
        confirmVariant="danger"
        busy={busy}
        onConfirm={confirmDeleteUser}
        onCancel={() => setPendingDeleteUser(null)}
      />
    </div>
  );
}
