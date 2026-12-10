/** Placeholder while an admin list loads. */
export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-hidden className="animate-pulse motion-reduce:animate-none">
      <div className="flex gap-3 border-b border-border px-5 py-3.5">
        <div className="h-10 flex-1 rounded-md bg-background lg:max-w-sm" />
        <div className="hidden h-10 w-40 rounded-md bg-background sm:block" />
        <div className="hidden h-10 w-40 rounded-md bg-background sm:block" />
      </div>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-border px-5 py-4 last:border-b-0">
          <div className="h-11 w-11 shrink-0 rounded-md bg-background" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-3/5 rounded bg-background" />
            <div className="h-3 w-1/4 rounded bg-background" />
          </div>
          <div className="hidden h-3.5 w-20 rounded bg-background md:block" />
          <div className="hidden h-6 w-20 rounded-full bg-background md:block" />
        </div>
      ))}
    </div>
  );
}

/** Placeholder while an admin form loads: main column and side column of cards. */
export function FormSkeleton() {
  const card = (height: string) => <div className={`${height} rounded-lg border border-border bg-white`} />;
  return (
    <div aria-hidden className="grid animate-pulse gap-6 motion-reduce:animate-none xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="space-y-6">
        {card("h-96")}
        {card("h-64")}
      </div>
      <div className="space-y-6">
        {card("h-48")}
        {card("h-56")}
      </div>
    </div>
  );
}
