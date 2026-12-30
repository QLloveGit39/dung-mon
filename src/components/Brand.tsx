interface BrandProps {
  onClick?: () => void;
}

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <svg
      className="brand-mark"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="36" height="36" rx="11" fill="#1D4A3C" />
      <path
        d="M18 5.5L20.9 15.1L30.5 18L20.9 20.9L18 30.5L15.1 20.9L5.5 18L15.1 15.1L18 5.5Z"
        fill="#F6F0E4"
      />
      <circle cx="18" cy="18" r="2.5" fill="#DF6843" />
    </svg>
  );
}

export function Brand({ onClick }: BrandProps) {
  const inner = (
    <>
      <BrandMark />
      <span className="brand-text">
        đúng môn<span className="brand-dot">.</span>
      </span>
    </>
  );

  if (!onClick) {
    return <div className="brand">{inner}</div>;
  }

  return (
    <button type="button" className="brand brand-button" onClick={onClick} aria-label="Đúng Môn — về trang chủ">
      {inner}
    </button>
  );
}
