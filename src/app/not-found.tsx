import Link from "next/link";
export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <div className="font-display text-7xl font-bold text-accent">Hors-jeu</div>
      <p className="mt-3 text-muted">Cette page n&apos;existe pas ou n&apos;est plus disponible.</p>
      <Link href="/" className="mt-6 inline-block rounded-full bg-night px-5 py-2.5 text-sm font-semibold text-white">Retour à l&apos;accueil</Link>
    </div>
  );
}
