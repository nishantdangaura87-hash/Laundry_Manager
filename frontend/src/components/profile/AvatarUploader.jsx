import { useEffect, useState } from "react";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Alert from "../ui/Alert";
import { useAuth } from "../../hooks/useAuth";
import { removeAvatar, uploadAvatar } from "../../api/profile";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 2 * 1024 * 1024;

export default function AvatarUploader() {
  const { user, updateUser, isOwner } = useAuth();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [inputKey, setInputKey] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  function clearFile() {
    setFile(null);
    setPreview("");
  }

  function handleChoose(e) {
    const chosen = e.target.files?.[0];
    setError("");
    setNotice("");
    if (!chosen) {
      clearFile();
      return;
    }
    if (!ALLOWED_TYPES.includes(chosen.type)) {
      clearFile();
      setError("Choose a JPG, PNG or WebP image");
      return;
    }
    if (chosen.size > MAX_SIZE) {
      clearFile();
      setError("The image must be smaller than 2 MB");
      return;
    }
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
  }

  async function handleUpload() {
    setBusy(true);
    setError("");
    try {
      const form = new FormData();
      form.append("avatar", file);
      const data = await uploadAvatar(form);
      updateUser(data.user);
      clearFile();
      setInputKey((k) => k + 1);
      setNotice("Profile picture updated");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await removeAvatar();
      updateUser(data.user);
      setNotice("Profile picture removed");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Alert type="success">{notice}</Alert>
      <Alert>{error}</Alert>
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        {preview ? (
          <img
            src={preview}
            alt="Selected profile preview"
            className="h-28 w-28 shrink-0 rounded-full object-cover ring-2 ring-brand-600"
          />
        ) : (
          <Avatar user={user} size="lg" />
        )}
        <input
          key={inputKey}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleChoose}
          aria-label="Choose a profile picture"
          className="w-full text-sm text-slate-600 file:mr-4 file:min-h-11 file:rounded-lg file:border-0 file:bg-brand-600 file:px-4 file:font-semibold file:text-white hover:file:bg-brand-700"
        />
      </div>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={handleUpload} disabled={!file || busy}>
          {busy ? "Working..." : "Upload picture"}
        </Button>
        {isOwner && user?.avatar_path && (
          <Button variant="outline" onClick={handleRemove} disabled={busy}>
            Remove picture
          </Button>
        )}
      </div>
      {!isOwner && (
        <p className="text-xs text-slate-500">
          Profile pictures are mandatory for Shop Staff accounts (you can replace it anytime).
        </p>
      )}
    </div>
  );
}
