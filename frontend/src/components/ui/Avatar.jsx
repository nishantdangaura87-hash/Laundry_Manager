import { useState } from "react";
import { uploadUrl } from "../../utils/urls";

const sizes = {
  sm: "h-8 w-8 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-28 w-28 text-3xl",
};

export default function Avatar({ user, size = "md" }) {
  const [failedPath, setFailedPath] = useState(null);
  const showImage = user?.avatar_path && failedPath !== user.avatar_path;
  const initials = (user?.name || "U")
    .split(" ")
    .map((word) => word[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  if (showImage) {
    return (
      <img
        src={uploadUrl(user.avatar_path)}
        alt={`${user.name} profile`}
        loading="lazy"
        decoding="async"
        onError={() => setFailedPath(user.avatar_path)}
        className={`shrink-0 rounded-full object-cover ring-1 ring-slate-200 ${sizes[size]}`}
      />
    );
  }

  return (
    <div
      aria-label={`${user?.name || "User"} avatar`}
      className={`flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 ${sizes[size]}`}
    >
      {initials}
    </div>
  );
}
