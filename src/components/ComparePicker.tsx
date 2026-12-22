"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { SearchBox } from "./SearchBox";

export function ComparePicker({ slot, label }: { slot: "a" | "b"; label: string }) {
  const router = useRouter();
  const sp = useSearchParams();
  return (
    <SearchBox kinds={["player"]} placeholder={label} compact
      onSelect={(r) => { const s = new URLSearchParams(sp.toString()); s.set(slot, String(r.id)); if(r.league)s.set(slot+"League",r.league);else s.delete(slot+"League"); router.push(`/compare?${s}`,{scroll:false}); }} />
  );
}
