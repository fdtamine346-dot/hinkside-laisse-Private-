# ThinkSide — Think Beyond the Game

Plateforme football : résultats en direct, pages clubs et joueurs, classements, compositions,
prédictions statistiques expliquées (ThinkPredict), IA connectée aux données (ThinkAI) et espace
personnel (MySide).

**Règle d'or du projet : aucune donnée inventée.** Si une source ne fournit pas une information,
le site l'indique au lieu d'afficher une valeur fictive.

---

## 1. Lancer ThinkSide sur votre ordinateur (≈ 15 minutes)

### Étape 1 — Installer Node.js
Téléchargez la version **LTS** sur https://nodejs.org et installez-la (suivant, suivant…).
Vérifiez dans un terminal (Windows : « Invite de commandes » ; Mac : « Terminal ») :
```
node -v
```
Un numéro comme `v22.x` doit s'afficher.

### Étape 2 — Obtenir la clé de données (gratuite)
1. Allez sur https://www.football-data.org/client/register
2. Inscrivez-vous : la clé arrive par e-mail (« API token »).

### Étape 3 — Configurer le projet
1. Dézippez le dossier `thinkside`.
2. Dans ce dossier, copiez le fichier `.env.example` et renommez la copie en `.env.local`.
3. Ouvrez `.env.local` avec un éditeur de texte et collez votre clé après `FOOTBALL_DATA_KEY=`.

### Étape 4 — Démarrer
Dans un terminal ouvert dans le dossier `thinkside` :
```
npm install
npm run dev
```
Ouvrez http://localhost:3000 dans votre navigateur. 🎉

> Au premier lancement, la recherche construit son index (9 championnats). Avec l'offre gratuite
> (10 requêtes/minute), cela prend environ une minute ; ensuite c'est instantané (cache de 12 h).

---

## 2. Activer ThinkAI (l'intelligence artificielle)

1. Créez un compte sur https://console.anthropic.com
2. Ajoutez un moyen de paiement et un petit crédit (ex. 5 $). **Usage payant** : quelques
   centimes par question. Fixez une limite de dépenses mensuelle dans la console.
3. Créez une clé (« API Keys ») et collez-la dans `.env.local` après `ANTHROPIC_API_KEY=`.
4. Redémarrez (`Ctrl+C` puis `npm run dev`).

ThinkAI consulte réellement les classements, calendriers, effectifs et le modèle ThinkPredict
avant de répondre, et liste les données consultées. Limite gratuite par visiteur réglable avec
`THINKAI_FREE_PER_HOUR`.

## 3. Activer les compositions sur terrain, portraits, blessures et transferts (optionnel, payant)

Ces données viennent d'**API-Football** (https://dashboard.api-football.com).
⚠️ Son offre gratuite **n'inclut pas la saison en cours** : il faut l'offre Pro (≈ 19 $/mois).
Je n'ai rien souscrit : c'est votre décision. Une fois la clé collée dans `API_FOOTBALL_KEY`,
ThinkSide enrichit automatiquement les matchs, effectifs et fiches joueurs.

**Droits des images** : avant un lancement commercial, vérifiez par écrit auprès du fournisseur
que l'usage commercial des portraits et écussons est couvert par votre abonnement. Pour des
portraits officiels de qualité « Ligue des champions », il faut une agence sous licence
(Getty Images, PA Images, Icon Sport…) : c'est un contrat, pas une API gratuite.

---

## 4. Mettre le site en ligne (gratuit pour commencer)

1. Créez un compte GitHub et mettez-y le dossier (GitHub Desktop rend ça simple).
2. Créez un compte sur https://vercel.com, « Add New Project », choisissez le dépôt.
3. Dans « Environment Variables », ajoutez les mêmes clés que dans `.env.local`.
4. « Deploy ». Vous obtenez une adresse publique ; vous pourrez y relier un nom de domaine.

---

## 5. Ce qui fonctionne aujourd'hui

| Fonctionnalité | État | Source |
|---|---|---|
| Accueil (match à la une, direct, résultats, grands matchs, classement, buteurs, clubs) | ✅ Opérationnel | football-data.org |
| ThinkLive : calendrier ±14 jours, filtres compétition, direct | ✅ | football-data.org |
| Page match : score, stade, arbitre, événements, H2H | ✅ (événements détaillés selon la source) | football-data.org (+ API-Football) |
| Compositions sur terrain, non modifiables, avec portraits cliquables | ✅ si la source les fournit | API-Football recommandé |
| Statistiques de match, absences | ✅ avec API-Football | API-Football |
| Pages compétitions (général / domicile / extérieur, groupes, buteurs) | ✅ | football-data.org |
| Pages clubs : 7 onglets, effectif par poste, stats calculées sur la saison | ✅ | football-data.org |
| Transferts confirmés et blessures du club | ✅ avec API-Football | API-Football |
| Fiches joueurs compactes et dépliables | ✅ (taille/pied non fournis par la source gratuite) | football-data.org |
| Recherche globale : autocomplétion, fautes de frappe, accents, historique | ✅ (~6 000 joueurs) | Index ThinkSide |
| ThinkPredict : Poisson + Dixon-Coles, facteurs expliqués, niveau de confiance | ✅ championnats ; coupes européennes en v2 | Calcul ThinkSide |
| ThinkAI intégré (accueil, match, club, joueur, compétition, comparaison) | ✅ dès que la clé est ajoutée | Claude (Anthropic) |
| ThinkCompare | ✅ partiel : buts, passes, minutes, /90 | football-data.org |
| MySide : clubs, joueurs, pseudo, avatar, couleur, thème, mode sombre, sans spoiler, accueil personnalisé, joueur préféré en fond de page club | ✅ (sur l'appareil) | — |
| Page ThinkSide Plus (offres, comparatif, FAQ) | ✅ affichage ; paiement **non activé** | — |
| Navigation mobile, mode sombre, fuseau horaire automatique | ✅ | — |

### Pas encore construit (prochaines étapes, par priorité)
1. **Comptes utilisateurs** (Supabase) : synchronisation MySide entre appareils, notifications.
2. **Base de données** : historique des prédictions (ThinkHistory), mesure de précision.
3. **Actualités (ThinkNews)** : nécessite un flux d'actualités sous licence. Je n'ai pas affiché
   de faux articles ni recopié ceux des autres médias.
4. **Statistiques avancées** (xG, xA, dribbles, duels) : fournisseur dédié (Opta/Stats Perform,
   Sportmonks…), payant.
5. **Stripe** (abonnements), puis Discord/Telegram liés à l'abonnement.
6. Traduction anglaise, ThinkOdds (désactivable par pays), communauté.

---

## 6. Architecture (pour un développeur)

- **Next.js 15 (App Router) + TypeScript + Tailwind CSS 4**. Rendu serveur, bon référencement,
  base réutilisable pour une future application mobile.
- `src/lib/providers/` : un adaptateur par fournisseur. **Les clés restent côté serveur.**
  Limiteur de débit, cache par type de donnée (30 s pour le direct, 24 h pour les effectifs),
  erreurs typées (`not_configured`, `rate_limited`, `plan_restricted`…).
- `src/lib/types.ts` : modèle interne commun. Ajouter un fournisseur = écrire un adaptateur.
- `src/lib/data.ts` : règles métier (fusion des sources, index de recherche, prédictions).
- `src/lib/predict/engine.ts` : modèle statistique pur, testé (`npm test`).
- `src/lib/ai/thinkai.ts` : ThinkAI avec appels d'outils sur les vraies données.
- Sécurité : en-têtes HTTP stricts, validation des entrées (zod), limitation des requêtes IA.
  En production, remplacez la limitation en mémoire par Upstash Redis.

## 7. Tests

```
npm test                       # tests du modèle de prédiction
node scripts/mock-server.mjs   # serveur FICTIF (clubs et joueurs inventés)
FOOTBALL_DATA_BASE_URL=http://localhost:4010/v4 FOOTBALL_DATA_RATE_PER_MIN=1000 npm run dev
```
En mode test, un bandeau rouge indique en permanence que les données sont fictives.
