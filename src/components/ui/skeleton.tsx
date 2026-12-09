// A gray pulsing placeholder shaped like the content that's loading.
export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded bg-zinc-200 ${className}`} />;
}
