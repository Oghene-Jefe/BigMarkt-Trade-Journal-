// Shown the moment a link is tapped, while the next page loads. Each section
// with pages below it needs its own loading.tsx: the one in (app) only covers
// moves between sections.
export default function PageLoading() {
  return (
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading</span>
      <div aria-hidden className="animate-pulse space-y-6 motion-reduce:animate-none">
        <div className="h-7 w-40 rounded-md bg-white/10" />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-lg border border-white/10 bg-panel" />
          ))}
        </div>
        <div className="h-64 rounded-lg border border-white/10 bg-panel" />
      </div>
    </div>
  );
}
