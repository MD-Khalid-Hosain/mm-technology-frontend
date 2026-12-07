"use client";

import { useEffect, useState } from "react";

function splitRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    mins: Math.floor((total % 3600) / 60),
    secs: total % 60,
  };
}

/** Single countdown for the Flash Sale section, driven by the sale end date. */
export function FlashSaleCountdown({ endsAt }: { endsAt: string }) {
  // null until mounted so server and client markup match (no fake placeholder values).
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, []);

  const end = new Date(endsAt).getTime();
  const left = now === null ? null : splitRemaining(end - now);
  const ended = left !== null && end - (now ?? 0) <= 0;

  const cells = [
    { label: "Days", short: "d", value: left?.days },
    { label: "Hours", short: "h", value: left?.hours },
    { label: "Minutes", short: "m", value: left?.mins },
    { label: "Seconds", short: "s", value: left?.secs },
  ];

  return (
    <div className="flex items-center gap-2 text-xs" role="timer" aria-label="Flash sale time remaining">
      <span className="font-medium text-muted">{ended ? "Sale ended" : "Ends in"}</span>
      <div className="flex items-center gap-1">
        {cells.map((cell) => (
          <span
            key={cell.label}
            className="flex min-w-[2.6rem] items-baseline justify-center gap-0.5 rounded bg-navy px-1.5 py-1 font-bold tabular-nums text-white"
          >
            {cell.value === undefined ? "--" : String(cell.value).padStart(2, "0")}
            <abbr title={cell.label} className="text-[10px] font-medium text-white/80 no-underline">
              {cell.short}
            </abbr>
          </span>
        ))}
      </div>
    </div>
  );
}
