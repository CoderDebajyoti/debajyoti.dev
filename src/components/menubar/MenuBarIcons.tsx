import React from "react";

interface IconProps {
  className?: string;
  size?: number;
}

/**
 * Custom developer portfolio monogram / identity mark (NOT an Apple logo)
 */
export function PortfolioIdentityIcon({ className = "", size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path d="M16.7 1.5c.2 2-1.4 4.1-3.6 4.4-.3-2 1.5-4 3.6-4.4ZM19.9 17.2c-.7 1.6-2.4 4.9-4.5 4.9-1.2 0-1.7-.8-3.2-.8-1.5 0-2.2.8-3.3.8-2 0-5.6-5.1-5.6-9.4 0-3.9 2.7-6.1 5.4-6.1 1.5 0 2.7 1 3.5 1 1 0 2.4-1.1 4.2-1.1 1.7 0 3.2.8 4.2 2.2-3.1 1.9-3.2 5.5-.7 7.5Z" />
    </svg>
  );
}

export function WifiIcon({
  connected = true,
  className = "",
  size = 14,
}: IconProps & { connected?: boolean }) {
  if (!connected) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <path
          d="M2 3L14 13M1.5 6.5C3.2 4.9 5.5 4 8 4C9.5 4 10.9 4.3 12.1 5M3.5 9C4.7 7.8 6.3 7 8 7C9 7 9.9 7.3 10.7 7.7M6 11.5C6.5 11 7.2 10.7 8 10.7C8.5 10.7 9 10.8 9.4 11.1M8 14.5A0.8 0.8 0 1 0 8 13A0.8 0.8 0 0 0 8 14.5Z"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.4"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M1.5 4.5C3.3 2.9 5.6 2 8 2C10.4 2 12.7 2.9 14.5 4.5M3.5 7.5C4.7 6.3 6.3 5.5 8 5.5C9.7 5.5 11.3 6.3 12.5 7.5M5.5 10.5C6.2 9.8 7.1 9.3 8 9.3C8.9 9.3 9.8 9.8 10.5 10.5M8 14A1 1 0 1 0 8 12A1 1 0 0 0 8 14Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BluetoothIcon({
  enabled = true,
  className = "",
  size = 14,
}: IconProps & { enabled?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${enabled ? "opacity-100" : "opacity-35"}`}
    >
      <path
        d="M4.5 5L11.5 11L8 14.5V1.5L11.5 5L4.5 11"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VolumeIcon({
  muted = false,
  className = "",
  size = 14,
}: IconProps & { muted?: boolean }) {
  if (muted) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 16 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
      >
        <path
          d="M2.5 6H5.5L9.5 2.5V13.5L5.5 10H2.5C2 10 1.5 9.5 1.5 9V7C1.5 6.5 2 6 2.5 6ZM12 6.5L15 9.5M15 6.5L12 9.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M2.5 6H5.5L9.5 2.5V13.5L5.5 10H2.5C2 10 1.5 9.5 1.5 9V7C1.5 6.5 2 6 2.5 6ZM12 5.5C12.8 6.3 13.3 7.4 13.3 8.5C13.3 9.6 12.8 10.7 12 11.5M13.8 3.5C15.2 4.9 16 6.8 16 8.5C16 10.2 15.2 12.1 13.8 13.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BatteryIcon({
  level = 87,
  className = "",
  size = 18,
}: IconProps & { level?: number }) {
  const fillWidth = Math.max(1.5, Math.min(13, (level / 100) * 13));

  return (
    <svg
      width={size}
      height={Math.round((size * 10) / 18)}
      viewBox="0 0 20 11"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Battery shell */}
      <rect
        x="0.75"
        y="1"
        width="16"
        height="9"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.2"
        fill="none"
      />
      {/* Battery terminal pip */}
      <path
        d="M17.5 3.5C18.2 3.8 18.5 4.5 18.5 5.5C18.5 6.5 18.2 7.2 17.5 7.5"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* Level fill */}
      <rect
        x="2.2"
        y="2.5"
        width={fillWidth}
        height="6"
        rx="1.4"
        fill="currentColor"
      />
    </svg>
  );
}

export function ControlCenterIcon({ className = "", size = 15 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <rect
        x="1.5"
        y="2"
        width="13"
        height="12"
        rx="3"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <circle cx="5.5" cy="5.5" r="1.3" fill="currentColor" />
      <path d="M7.5 5.5H12M4 5.5H4.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="10.5" cy="10.5" r="1.3" fill="currentColor" />
      <path d="M4 10.5H8.5M12 10.5H12.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
