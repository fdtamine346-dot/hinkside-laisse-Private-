import { notFound } from "next/navigation";
import { isOwner,rpc } from "@/lib/visits";
import { Activity, type Visit } from "./Activity";
export const dynamic="force-dynamic";
export default async function Dashboard({searchParams}:{searchParams:Promise<{days?:string}>}){
  if(!await isOwner()) notFound();
  const sp=await searchParams;
  const days=sp.days==="1"?1:sp.days==="30"?30:7;
  const all=await rpc<Visit[]>("ts_activity",{days});
  if(!Array.isArray(all)) return <p>Données indisponibles</p>;
  return <Activity all={all} days={days} now={Date.now()} />;
}
