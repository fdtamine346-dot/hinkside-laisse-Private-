# ThinkSide — Instructions permanentes (copie identique de AGENTS.md, à garder synchronisée)

Avant toute modification, synchroniser avec la dernière version de GitHub (git fetch, vérifier la branche, les commits récents et les changements locaux; intégrer les changements sans écraser le travail existant). GitHub est la source de référence.

- Ne jamais travailler sur une version obsolète.
- Préserver toutes les fonctionnalités existantes, y compris celles ajoutées par Claude ou ChatGPT.
- Préserver les configurations Supabase, Vercel et API; ne jamais exposer de secrets.
- En cas de conflit, ne jamais forcer un écrasement ni effectuer de force push; demander clarification si nécessaire.
- Vérifier le diff, lancer les tests et la compilation disponibles avant publication; signaler toute vérification impossible.
- Enregistrer les modifications sur GitHub après validation pour permettre à l'autre assistant de reprendre le travail.
- Vérifier à nouveau la branche distante avant publication; intégrer les nouveaux commits sans perdre de changements.

## Consigne de l'utilisateur (texte de référence, à appliquer à chaque nouvelle demande)

Avant chaque nouvelle modification du site :

- Récupère systématiquement la dernière version du projet sur GitHub (`git pull` / `git fetch` puis travaille sur `origin/main`).
- Vérifie les derniers commits et les modifications existantes (`git log`, `git diff`).
- Ne travaille jamais sur une ancienne version du code.
- Conserve toutes les fonctionnalités déjà développées par Claude ou ChatGPT.
- Ne supprime aucune configuration Supabase, Vercel ou API existante.
- En cas de conflit entre deux versions, ne force jamais l'écrasement du code (jamais de `git push --force`) : fusionne et garde les deux apports.
- Vérifie que le site fonctionne avant de publier les modifications (au minimum `npm run build` sans erreur).
- Enregistre les nouvelles modifications sur GitHub (commit + push sur `main`) pour que l'autre IA puisse reprendre le travail.

**GitHub est toujours la source de référence du projet ThinkSide.**

## Repères techniques

- Next.js 15 (App Router), TypeScript, Tailwind CSS 4. Hébergement : Vercel (déploiement automatique à chaque push sur `main`).
- Données football : `src/lib/providers/football-data.ts` (cache partagé, limite gratuite de 10 requêtes/minute : ne pas multiplier les appels). Enrichissement optionnel : `api-football.ts`.
- Matchs : `getMatchesForDay()` dans `src/lib/data.ts` (blocs de 9 jours partagés ; l'API refuse plus de 10 jours par appel).
- Variables d'environnement (dans Vercel, jamais dans le code ni sur GitHub) : `FOOTBALL_DATA_KEY`, `ANTHROPIC_API_KEY`, `API_FOOTBALL_KEY`, `YOUTUBE_API_KEY`, ainsi que les variables Supabase et cotes déjà en place.
- Ne jamais envoyer sur GitHub : `.next/`, `node_modules/`, fichiers `.env*` (voir `.gitignore`).
- Page de contrôle : `/diagnostic` (état des sources de données, sans afficher les clés).
- Règles du produit : aucune donnée inventée ; aucune photo sans droits (Wikimedia libre ou fournisseur sous licence) ; paris limités à la France, réservés aux majeurs, avec le message de jeu responsable.
