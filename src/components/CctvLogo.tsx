import React from "react";

export default function CctvLogo({ size = 48 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="CCTV Logo"
    >
      {/* ตัวกล้อง */}
      <rect x="8" y="22" width="40" height="16" rx="4" fill="#222" stroke="#555" strokeWidth="2"/>
      {/* เลนส์กล้อง */}
      <circle cx="40" cy="30" r="5" fill="#e5e5e5" stroke="#444" strokeWidth="2"/>
      {/* ขาตั้ง */}
      <rect x="34" y="38" width="6" height="18" rx="2" fill="#888"/>
      {/* ฐาน */}
      <ellipse cx="37" cy="60" rx="8" ry="2" fill="#444"/>
      {/* จุดขาวสะท้อนแสงบนเลนส์ */}
      <circle cx="42" cy="28" r="1.5" fill="#fff" opacity="0.7"/>
    </svg>
  );
}