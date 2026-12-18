# ThinkSide — Instructions permanentes

Avant toute modification, synchroniser avec la dernière version de GitHub (git fetch, vérifier la branche, les commits récents et les changements locaux; intégrer les changements sans écraser le travail existant). GitHub est la source de référence.

- Ne jamais travailler sur une version obsolète.
- Préserver toutes les fonctionnalités existantes, y compris celles ajoutées par Claude ou ChatGPT.
- Préserver les configurations Supabase, Vercel et API; ne jamais exposer de secrets.
- En cas de conflit, ne jamais forcer un écrasement ni effectuer de force push; demander clarification si nécessaire.
- Vérifier le diff, lancer les tests et la compilation disponibles avant publication; signaler toute vérification impossible.
- Enregistrer les modifications sur GitHub après validation pour permettre à l'autre assistant de reprendre le travail.
- Vérifier à nouveau la branche distante avant publication; intégrer les nouveaux commits sans perdre de changements.
