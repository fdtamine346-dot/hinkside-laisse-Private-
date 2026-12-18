import { LogoMark } from "./Logo";

/** Affiché tant qu'aucune source de données n'est configurée : jamais de fausses données à la place. */
export function SetupNotice() {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <div className="card p-8">
        <LogoMark size={44} />
        <h1 className="mt-5 font-display text-3xl font-bold">ThinkSide est prêt à être branché</h1>
        <p className="mt-3 text-ink-2">
          Aucune source de données n&apos;est encore configurée. Plutôt que d&apos;afficher des matchs inventés, ThinkSide attend une vraie source.
        </p>
        <ol className="mt-6 grid gap-3 text-sm">
          <li className="rounded-xl bg-surface-2 p-4"><b>1.</b> Créez une clé gratuite sur <span className="font-semibold">football-data.org</span> (bouton « Register »).</li>
          <li className="rounded-xl bg-surface-2 p-4"><b>2.</b> Copiez <code>.env.example</code> en <code>.env.local</code> et collez la clé dans <code>FOOTBALL_DATA_KEY</code>.</li>
          <li className="rounded-xl bg-surface-2 p-4"><b>3.</b> Redémarrez le serveur (<code>npm run dev</code>). Le guide complet est dans le fichier <code>README.md</code>.</li>
        </ol>
      </div>
    </div>
  );
}
