/** Same layout as OtpForm, so nothing jumps when it streams in. */
export function OtpSkeleton() {
  const bar = "animate-pulse rounded bg-background motion-reduce:animate-none";
  return (
    <div className="mt-6" aria-hidden>
      <div className={`h-[46px] ${bar}`} />
      <div className={`mt-3 h-4 w-4/5 ${bar}`} />
      <div className={`mx-auto mt-6 h-5 w-40 ${bar}`} />
      <div className="mt-3 flex justify-center gap-3">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-12 w-11 rounded-md border border-border bg-white sm:h-[52px] sm:w-12" />
        ))}
      </div>
      <div className={`mt-5 h-11 ${bar}`} />
      <div className={`mx-auto mt-6 h-4 w-56 ${bar}`} />
      <div className={`mx-auto mt-3 h-4 w-40 ${bar}`} />
    </div>
  );
}
