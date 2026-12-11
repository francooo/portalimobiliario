export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Carregando">
      <div className="h-9 w-64 rounded-lg bg-line" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-24 rounded-[var(--radius-card)] bg-white" />
        ))}
      </div>
      <div className="h-80 rounded-[var(--radius-card)] bg-white" />
    </div>
  );
}
