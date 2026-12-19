// Classement de l'onglet Parier : les grandes affiches d'abord (clubs les plus connus),
// puis les autres matchs triés par plus grosse cote (quand les cotes sont chargées), sinon par heure.

// Notoriété des clubs (identifiants football-data.org) : 10 = géants, 6 = grands clubs, 3 = clubs connus.
const FAME: Record<number, number> = {
  86: 10, 81: 10, 524: 10, 5: 10, 64: 10, 65: 10, 66: 10, 57: 10, 61: 10, 109: 10, 108: 10, 98: 10,
  73: 6, 78: 6, 4: 6, 113: 6, 100: 6, 516: 6, 67: 6, 1903: 6, 503: 6, 678: 6, 523: 6, 548: 6, 498: 6, 3: 6, 58: 6,
  559: 3, 95: 3, 721: 3, 521: 3, 546: 3, 522: 3, 674: 3, 675: 3, 102: 3, 110: 3, 99: 3, 94: 3, 92: 3, 563: 3,
  77: 3, 90: 3, 62: 3, 19: 3, 10: 3, 529: 3, 103: 3,
};

export const AFFICHE_MIN = 6;

/** Score d'affiche : notoriété des deux clubs + bonus si les deux sont connus, choc entre grands, Ligue des champions. */
export function afficheScore(homeId: number, awayId: number, code: string): number {
  const a = FAME[homeId] ?? 0;
  const b = FAME[awayId] ?? 0;
  return a + b + (a >= 3 && b >= 3 ? 3 : 0) + (a >= 6 && b >= 6 ? 5 : 0) + (code === "CL" ? 4 : 0);
}

type Sortable = { date: string; fame: number };

/** Grandes affiches d'abord (score décroissant, puis heure), puis les autres par plus grosse cote, puis par heure. */
export function orderGames<T extends Sortable>(games: T[], topOdds: (g: T) => number | null = () => null): T[] {
  const big = games.filter((g) => g.fame >= AFFICHE_MIN)
    .sort((x, y) => y.fame - x.fame || x.date.localeCompare(y.date));
  const rest = games.filter((g) => g.fame < AFFICHE_MIN)
    .sort((x, y) => {
      const ox = topOdds(x), oy = topOdds(y);
      if (ox != null && oy != null && ox !== oy) return oy - ox;
      if (ox != null && oy == null) return -1;
      if (ox == null && oy != null) return 1;
      return x.date.localeCompare(y.date);
    });
  return [...big, ...rest];
}
