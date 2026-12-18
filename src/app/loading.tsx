// Affiché instantanément pendant le chargement d'une page : pas d'écran figé.
export default function Loading() {
  const bar = "animate-pulse rounded-2xl bg-surface-2";
  return (
    <div className="grid gap-6" aria-busy="true" aria-label="Chargement">
      <div className={`${bar} h-48 w-full rounded-[28px]`} />
      <div className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card grid gap-3 p-4">
            <div className={`${bar} h-5 w-1/2`} />
            {[0, 1, 2, 3, 4].map((j) => <div key={j} className={`${bar} h-9`} />)}
          </div>
        ))}
      </div>
    </div>
  );
}
