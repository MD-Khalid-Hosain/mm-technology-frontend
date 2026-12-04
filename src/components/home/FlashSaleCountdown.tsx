"use client";

import { useEffect, useState } from "react";

function getTimeLeft() {
  const end = new Date();
  end.setDate(end.getDate() + 3);
  end.setHours(23, 59, 59, 999);
  const diff = Math.max(0, end.getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return { days, hours, mins, secs };
}

const placeholder = { days: 2, hours: 14, mins: 32, secs: 8 };

export function FlashSaleCountdown() {
  const [time, setTime] = useState(placeholder);

  useEffect(() => {
    const id = setInterval(() => setTime(getTimeLeft()), 1000);
    return () => clearInterval(id);
  }, []);

  const cells = [
    { label: "Days", value: time.days },
    { label: "Hrs", value: time.hours },
    { label: "Mins", value: time.mins },
    { label: "Secs", value: time.secs },
  ];

  return (
    <div className="flex gap-1" suppressHydrationWarning>
      {cells.map((cell) => (
        <div key={cell.label} className="flex-1 text-center">
          <CountdownCell value={cell.value} />
          <span className="mt-0.5 block text-[9px] text-muted">{cell.label}</span>
        </div>
      ))}
    </div>
  );
}

function CountdownCell({ value }: { value: number }) {
  return (
    <span className="block rounded bg-primary/12 px-1 py-0.5 text-[10px] font-bold tabular-nums text-navy">
      {String(value).padStart(2, "0")}
    </span>
  );
}