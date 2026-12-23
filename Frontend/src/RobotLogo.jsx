import { useId } from "react";

export default function RobotLogo({ size = 36, className = "" }) {
  const rawId = useId().replace(/:/g, "");
  const gradId = `robotGrad-${rawId}`;
  const faceId = `robotFace-${rawId}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="10"
          y1="6"
          x2="54"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#7dd3fc" />
          <stop offset="0.5" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient
          id={faceId}
          x1="16"
          y1="20"
          x2="48"
          y2="48"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0b1a2e" />
          <stop offset="1" stopColor="#0b1220" />
        </linearGradient>
      </defs>

      {/* antenna */}
      <path
        d="M32 8V14"
        stroke={`url(#${gradId})`}
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="7" r="3" fill="#7dd3fc" />

      {/* ears */}
      <rect x="6" y="24" width="6" height="16" rx="3" fill={`url(#${gradId})`} />
      <rect x="52" y="24" width="6" height="16" rx="3" fill={`url(#${gradId})`} />

      {/* head */}
      <rect x="12" y="14" width="40" height="36" rx="12" fill={`url(#${gradId})`} />

      {/* face plate */}
      <rect x="17" y="21" width="30" height="22" rx="8" fill={`url(#${faceId})`} />

      {/* eyes */}
      <circle cx="26" cy="31" r="3.2" fill="#7dd3fc" />
      <circle cx="38" cy="31" r="3.2" fill="#7dd3fc" />
      <circle cx="27" cy="30" r="1.1" fill="#ffffff" />
      <circle cx="39" cy="30" r="1.1" fill="#ffffff" />

      {/* mouth */}
      <rect x="26" y="37" width="12" height="2.4" rx="1.2" fill="#38bdf8" />
    </svg>
  );
}
