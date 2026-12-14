"use client";

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const TONE_CLASSES = {
  speaker: {
    idle: "border-zinc-700/80 bg-zinc-900/90 text-zinc-100 hover:border-sky-400/60 hover:bg-zinc-800/90 hover:text-sky-200",
    active:
      "border-sky-400/80 bg-sky-500/15 text-sky-200 shadow-[0_0_40px_rgba(56,189,248,0.22)]",
    ring: "stroke-sky-400",
  },
  mic: {
    idle: "border-zinc-700/80 bg-zinc-900/90 text-zinc-100 hover:border-rose-400/60 hover:bg-zinc-800/90 hover:text-rose-200",
    active:
      "border-rose-400/80 bg-rose-500/15 text-rose-200 shadow-[0_0_40px_rgba(251,113,133,0.25)]",
    ring: "stroke-rose-400",
  },
};

/**
 * Reusable circular action button with an optional SVG progress ring.
 */
export const ActionButton = ({
  label,
  sublabel,
  tone = "speaker",
  isActive = false,
  isBusy = false,
  disabled = false,
  progress = 0,
  onClick,
  children,
}) => {
  const palette = TONE_CLASSES[tone] || TONE_CLASSES.speaker;
  const clampedProgress = Math.min(Math.max(progress, 0), 1);
  const strokeDashoffset = RING_CIRCUMFERENCE * (1 - clampedProgress);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center justify-center">
        <svg
          className="pointer-events-none absolute -inset-2 h-[136px] w-[136px] -rotate-90"
          viewBox="0 0 128 128"
          aria-hidden="true"
        >
          <circle
            cx="64"
            cy="64"
            r={RING_RADIUS}
            fill="none"
            strokeWidth="3"
            className="stroke-zinc-800/70"
          />
          {isActive && (
            <circle
              cx="64"
              cy="64"
              r={RING_RADIUS}
              fill="none"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={RING_CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
              className={`${palette.ring} transition-[stroke-dashoffset] duration-100 ease-linear`}
            />
          )}
        </svg>

        <button
          type="button"
          onClick={onClick}
          disabled={disabled || isBusy}
          aria-label={label}
          aria-pressed={isActive}
          className={`relative flex h-[120px] w-[120px] cursor-pointer items-center justify-center rounded-full border transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-zinc-300 disabled:cursor-not-allowed disabled:opacity-40 ${
            isActive ? palette.active : palette.idle
          }`}
        >
          {isActive && (
            <span
              className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-current opacity-10"
              aria-hidden="true"
            />
          )}
          {children}
        </button>
      </div>

      <div className="flex min-h-[36px] flex-col items-center text-center">
        <span className="text-sm font-medium tracking-wide text-zinc-200">
          {label}
        </span>
        {sublabel ? (
          <span className="mt-0.5 font-mono text-xs text-zinc-400">
            {sublabel}
          </span>
        ) : null}
      </div>
    </div>
  );
};
