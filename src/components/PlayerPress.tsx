import { cookies } from "next/headers";
import { language } from "@/lib/locale";
import { LocalTime } from "./LocalTime";

async function newsRegion(){
  const lang=language((await cookies()).get("ts-lang")?.value);
  return {fr:"&hl=fr&gl=FR&ceid=FR:fr",es:"&hl=es&gl=ES&ceid=ES:es",en:"&hl=en-AU&gl=AU&ceid=AU:en"}[lang];
}
import { XMLParser } from "fast-xml-parser";
import { fold } from "@/lib/text";

type Story = {title: string; link: string; pubDate: string};
async function press(query: string, name: string): Promise<Story[]> {
  if (process.env.FOOTBALL_DATA_BASE_URL?.includes("localhost")) return [];
  try {
    const res = await fetch("https://news.google.com/rss/search?q=" + encodeURIComponent(query + " when:30d") + (await newsRegion()),
      { signal: AbortSignal.timeout(2800), next: {revalidate: 3600} });
    if (!res.ok) return [];
    const xml = await res.text();
    if (xml.length > 1000000 || /<!DOCTYPE/i.test(xml)) return [];
    const items = new XMLParser({processEntities:false}).parse(xml)?.rss?.channel?.item;
    return [items].flat().filter((s): s is Story => typeof s?.title === "string" &&
      fold(s.title).includes(fold(name)) && /^https:\/\/news\.google\.com\//.test(s.link) &&
      Number.isFinite(Date.parse(s.pubDate))).sort((a,b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));
  } catch { return []; }
}

export async function PlayerPress({name,club,website}: {name:string;club?:string;website?:string}) {
  const query = '"' + name + '" ' + (club ?? "") + " football";
  const stories = await press(query,name);
  const search = (domain:string) => "https://www.google.com/search?q=" + encodeURIComponent("site:"+domain+" "+query);
  const links = [
    ["Presse", "https://news.google.com/search?q="+encodeURIComponent(query)+(await newsRegion())],
    ["TikTok", search("tiktok.com")], ["Instagram",search("instagram.com")], ["Facebook",search("facebook.com")],
  ];
  if (website && /^https?:\/\//i.test(website)) links.unshift(["Site du club",website]);
  return <section className="card p-4">
    <h2 className="font-semibold">Presse et réseaux</h2>
    <Headlines stories={stories.slice(0,4)} />
    <p className="my-3 text-xs text-muted">Recherches sur le joueur · Les publications ne confirment pas son état de santé.</p>
    <div className="flex flex-wrap gap-2">{links.map(([label,url]) =>
      <a key={label} className="rounded-full border border-line px-3 py-2 text-xs hover:text-accent" href={url} rel="noopener noreferrer" target="_blank">{label} ↗</a>)}</div>
  </section>;
}

function Headlines({ stories }: { stories: Story[] }) {
  return <>{stories.map(s => <a key={s.link} className="block border-b border-line py-3 text-sm hover:text-accent" href={s.link} target="_blank" rel="noopener noreferrer">
      <span className="block text-xs text-muted"><LocalTime iso={s.pubDate} mode="date" /> · Google Actualités</span>
      {s.title.replaceAll("&amp;", "&")}
    </a>)}</>;
}

export async function AvailabilityPress({name,club}: {name:string; club?:string}) {
  const lang=language((await cookies()).get("ts-lang")?.value);
  const terms={fr:"absent OR forfait OR blessure OR suspension OR reprise OR incertain OR retour",en:"injury OR injured OR suspended OR doubtful OR return",es:"lesión OR baja OR sanción OR duda OR regreso"};
  const query='"'+name+'" '+(club??"")+" football ("+terms[lang]+")";
  const stories = (await press(query, name)).filter(s =>
    /\b(injur\w*|doubtful|return\w*|lesion\w*|baja|sancion|duda|regreso|absen\w*|forfait\w*|bless\w*|suspend\w*|suspension\w*|reprise|incertain\w*|retour\w*|entrainement|indisponible\w*)\b/.test(fold(s.title))
  );
  if (!stories.length) return null;
  return <div className="mt-3 border-t border-line pt-3">
    <h3 className="text-sm font-semibold">Disponibilité dans la presse</h3>
    <p className="text-xs text-muted">Articles des 30 derniers jours · À distinguer des signalements du fournisseur.</p>
    <Headlines stories={stories.slice(0,3)} />
  </div>;
}
