export default function BrandLogo({ className = "h-8 w-8" }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" className="fill-brand-600" />
      <rect
        x="9"
        y="7.5"
        width="18"
        height="21"
        rx="3"
        stroke="white"
        strokeWidth="2"
      />
      <path d="M9 12.5H27" stroke="white" strokeWidth="1.75" />
      <circle cx="18" cy="20" r="5" stroke="white" strokeWidth="2" />
      <path
        d="M15.5 20.5C16.5 19.2 19.5 21.2 20.5 19.5"
        stroke="white"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}
