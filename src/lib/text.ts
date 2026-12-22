// Outils de texte partagés (serveur et navigateur).

export function fold(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ø/g, "o").replace(/ß/g, "ss")
    .replace(/æ/g, "ae").replace(/ł/g, "l").toLowerCase().trim();
}

const CLUB_NOISE = /\b(fc|cf|afc|sc|ac|as|ss|ssc|sv|vfl|vfb|tsg|rc|rcd|ca|cd|ud|sd|club|de|futbol|football|calcio|1\.|19\d\d|20\d\d)\b/g;

/** Clé de comparaison d'un nom de club : "Arsenal FC" et "Arsenal" donnent "arsenal". */
export function clubKey(name: string) {
  return fold(name).replace(/[^a-z0-9 ]/g, " ").replace(CLUB_NOISE, " ").replace(/\s+/g, " ").trim();
}

export function sameClub(a: string, b: string) {
  const x = clubKey(a), y = clubKey(b);
  if (!x || !y) return false;
  return x === y || x.includes(y) || y.includes(x);
}

/** Distance d'édition (tolérance aux fautes de frappe dans la recherche). */
export function levenshtein(a: string, b: string, max = 3) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Deux noms de joueur désignent-ils la même personne ? (prudent : en cas de doute, non) */
export function samePlayer(a: string, b: string) {
  const x = fold(a).replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
  const y = fold(b).replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
  if (!x.length || !y.length) return false;
  if (x.join(" ") === y.join(" ")) return true;
  // même nom de famille + initiale compatible ("B. Saka" / "Bukayo Saka")
  const lx = x[x.length - 1], ly = y[y.length - 1];
  if (lx !== ly || lx.length < 3) return false;
  if (x.length === 1 || y.length === 1) return false;
  return x[0][0] === y[0][0];
}

export function initials(name: string = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

export function age(dob?: string) {
  if (!dob) return null;
  const d = new Date(dob);
  const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n < new Date(n.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
}

const POS_FR: Record<string, string> = {
  Goalkeeper: "Gardien", Defence: "Défenseur", Defender: "Défenseur", Midfield: "Milieu", Midfielder: "Milieu",
  Offence: "Attaquant", Attacker: "Attaquant", "Centre-Back": "Défenseur central", "Left-Back": "Latéral gauche",
  "Right-Back": "Latéral droit", "Defensive Midfield": "Milieu défensif", "Central Midfield": "Milieu central",
  "Attacking Midfield": "Milieu offensif", "Left Winger": "Ailier gauche", "Right Winger": "Ailier droit",
  "Centre-Forward": "Avant-centre", "Left Midfield": "Milieu gauche", "Right Midfield": "Milieu droit",
  G: "Gardien", D: "Défenseur", M: "Milieu", F: "Attaquant",
};
export const posFr = (p?: string) => (p ? POS_FR[p] ?? p : undefined);

export function posGroup(p?: string): "GK" | "DEF" | "MID" | "ATT" | "OTHER" {
  if (!p) return "OTHER";
  if (/goal|^G$/i.test(p)) return "GK";
  if (/back|defen|^D$/i.test(p)) return "DEF";
  if (/midfield|^M$/i.test(p)) return "MID";
  if (/forward|wing|offence|attack|striker|^F$/i.test(p)) return "ATT";
  return "OTHER";
}
