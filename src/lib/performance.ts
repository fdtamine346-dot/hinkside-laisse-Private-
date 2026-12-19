import { samePlayer } from "./text";

export type Performance = {
  games?: { minutes?: number; rating?: string | number };
  goals?: { total?: number; assists?: number; saves?: number; conceded?: number };
  shots?: { total?: number; on?: number };
  passes?: { total?: number; key?: number };
  tackles?: { total?: number; interceptions?: number; blocks?: number };
  duels?: { total?: number; won?: number };
  dribbles?: { attempts?: number; success?: number };
  fouls?: { drawn?: number; committed?: number };
  cards?: { yellow?: number; red?: number; yellowred?: number };
  penalty?: { scored?: number; missed?: number; saved?: number };
};

export function rating(s?: Performance) {
  const raw = s?.games?.rating;
  if (typeof raw !== "number" && typeof raw !== "string") return;
  const n = Number(raw);
  if (n > 0 && n <= 10) return n.toLocaleString("fr-FR", {minimumFractionDigits:1, maximumFractionDigits:2});
}

export function metricsFor(s: Performance, match = false) {
  const values = {
    ...(match ? {"Minutes":s.games?.minutes, "Buts":s.goals?.total, "Passes décisives":s.goals?.assists,
      "Jaunes":s.cards?.yellow, "Seconds jaunes":s.cards?.yellowred, "Rouges":s.cards?.red} : {}),
    "Tirs":s.shots?.total, "Tirs cadrés":s.shots?.on, "Passes":s.passes?.total, "Passes clés":s.passes?.key,
    "Dribbles tentés":s.dribbles?.attempts, "Dribbles réussis":s.dribbles?.success,
    "Duels":s.duels?.total, "Duels gagnés":s.duels?.won, "Tacles":s.tackles?.total,
    "Interceptions":s.tackles?.interceptions, "Contres":s.tackles?.blocks,
    "Fautes subies":s.fouls?.drawn, "Fautes commises":s.fouls?.committed,
    "Penaltys marqués":s.penalty?.scored, "Penaltys manqués":s.penalty?.missed,
    "Arrêts":s.goals?.saves, "Buts encaissés":s.goals?.conceded, "Penaltys arrêtés":s.penalty?.saved,
  };
  return Object.entries(values).filter((pair): pair is [string,number] =>
    typeof pair[1] === "number" && Number.isSafeInteger(pair[1]) && pair[1] >= 0);
}

export function profileId(name: string, squad: {name:string; id?:number}[]) {
  const candidates = squad.filter(p => samePlayer(name, p.name));
  return candidates.length === 1 ? candidates[0].id : undefined;
}
