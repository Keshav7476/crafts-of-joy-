export function JogwLoader({
  label = "Loading...",
  size = "md",
  className = "",
}: {
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const outer =
    size === "sm" ? "h-11 w-11" : size === "lg" ? "h-20 w-20" : "h-16 w-16";
  const inner =
    size === "sm" ? "h-8 w-8 p-1" : size === "lg" ? "h-16 w-16 p-2" : "h-12 w-12 p-1.5";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 ${className}`}
    >
      <div className={`relative flex items-center justify-center ${outer}`}>
        <span
          aria-hidden="true"
          className="jogw-spin-ring absolute inset-0 rounded-full border-2 border-earth-200/80 border-t-terracotta-600 border-r-saffron-400"
        />
        <div
          className={`jogw-float-pulse flex items-center justify-center rounded-full bg-white shadow-sm ring-1 ring-earth-200/60 ${inner}`}
        >
          <img
            src="/logos/jogw-logo.png"
            alt="JOGW — Joy of Giving Week"
            className="h-full w-full object-contain"
          />
        </div>
      </div>
      {label && (
        <p className="text-sm font-medium text-earth-600">{label}</p>
      )}
    </div>
  );
}

export function JogwSpinner({
  size = "xs",
  className = "",
}: {
  size?: "xs" | "sm";
  className?: string;
}) {
  const dims = size === "sm" ? "h-5 w-5" : "h-4 w-4";
  return (
    <span
      aria-hidden="true"
      className={`jogw-float-pulse inline-flex shrink-0 items-center justify-center rounded-full bg-white p-[1.5px] shadow-sm ${dims} ${className}`}
    >
      <img
        src="/logos/jogw-logo.png"
        alt=""
        className="h-full w-full object-contain"
      />
    </span>
  );
}
