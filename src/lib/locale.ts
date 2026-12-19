export const languages = {fr:"Français",en:"English",es:"Español"};
export const countries = {fr:"🇫🇷 France",en:"🇦🇺 Australia",es:"🇪🇸 España"};
export function countryZone(lang:Lang,device:string) {
  if(lang==="fr") return "Europe/Paris";
  if(lang==="es") return device==="Atlantic/Canary" ? device : "Europe/Madrid";
  return device.startsWith("Australia/") && zone(device)!=="UTC" ? device : "Australia/Perth";
}
export type Lang = keyof typeof languages;
export function language(v?:string): Lang {
  return v === "en" || v === "es" ? v : "fr";
}
export function zone(v?:string) {
  if (v && v.length <= 64) try {
    return new Intl.DateTimeFormat("en",{timeZone:v}).resolvedOptions().timeZone;
  } catch {}
  return "UTC";
}
export function localDay(d:Date,timeZone:string,offset=0) {
  const key = new Intl.DateTimeFormat("sv-SE",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).format(d);
  const date = new Date(key+"T00:00:00Z");
  date.setUTCDate(date.getUTCDate()+offset);
  return date.toISOString().slice(0,10);
}
export function returnPath(v:string|null) {
  return v && /^\/(?!\/)/.test(v) && !/[\\\x00-\x1f]/.test(v) && !v.startsWith("/connexion") ? v : "/";
}
