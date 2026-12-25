import { useState } from "react";
import Button from "../components/ui/Button";
import Alert from "../components/ui/Alert";
import AvatarUploader from "../components/profile/AvatarUploader";
import { useAuth } from "../hooks/useAuth";
import { uploadDocument } from "../api/profile";
import { uploadUrl } from "../utils/urls";
import { formatKathmanduDateTime } from "../utils/dates";

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [pdfFile, setPdfFile] = useState(null);
  const [docBusy, setDocBusy] = useState(false);
  const [docError, setDocError] = useState("");
  const [docNotice, setDocNotice] = useState("");

  async function handleDocUpload(e) {
    e.preventDefault();
    if (!pdfFile) return;
    setDocBusy(true);
    setDocError("");
    setDocNotice("");
    try {
      const form = new FormData();
      form.append("file", pdfFile);
      const data = await uploadDocument(form);
      updateUser(data.user);
      setPdfFile(null);
      setDocNotice("Verification document uploaded.");
    } catch (err) {
      setDocError(err.message);
    } finally {
      setDocBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
          Profile &amp; Uploads
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage your profile picture, uploaded PDF document, and account details
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Profile Picture
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            JPG, PNG or WebP, up to 2 MB.{" "}
            {user?.role !== "owner"
              ? "Mandatory for staff accounts."
              : "Optional for owner accounts."}
          </p>
          <div className="mt-4">
            <AvatarUploader />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Account Details
          </h2>
          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
            <dt className="text-slate-500">Name</dt>
            <dd className="font-semibold text-slate-900">{user?.name}</dd>
            <dt className="text-slate-500">Email</dt>
            <dd className="break-all text-slate-900">{user?.email}</dd>
            <dt className="text-slate-500">Role</dt>
            <dd className="capitalize text-slate-900">{user?.role}</dd>
            <dt className="text-slate-500">Member since</dt>
            <dd className="text-slate-900">
              {user?.created_at
                ? formatKathmanduDateTime(user.created_at)
                : "—"}
            </dd>
          </dl>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-semibold text-slate-900">
          Staff ID / Shop Document Upload (PDF)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Upload a PDF document up to 5 MB (verified by file signature).
        </p>
        <form onSubmit={handleDocUpload} className="mt-4 space-y-3">
          <Alert>{docError}</Alert>
          <Alert type="success">{docNotice}</Alert>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="file"
              accept="application/pdf"
              onChange={(e) => setPdfFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:min-h-10 file:rounded-lg file:border-0 file:bg-brand-600 file:px-4 file:text-xs file:font-semibold file:text-white hover:file:bg-brand-700"
            />
            <Button type="submit" disabled={!pdfFile || docBusy} className="min-h-10 shrink-0">
              {docBusy ? "Uploading..." : "Upload PDF"}
            </Button>
          </div>
          {user?.document_path && (
            <p className="text-sm text-slate-600">
              Uploaded file:{" "}
              <a
                href={uploadUrl(user.document_path)}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-brand-700 hover:underline"
              >
                View PDF Document →
              </a>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
