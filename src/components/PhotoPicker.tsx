"use client";
import { useState } from "react";
import { readPrefs, useMySide } from "./myside-store";

export function PhotoPicker() {
  const { prefs, update } = useMySide();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function load(file: File) {
    setBusy(true);
    setMessage("Préparation…");
    const url = URL.createObjectURL(file);
    try {
      if (!file.type.startsWith("image/") || file.type.includes("svg")) throw Error();
      const image = new Image();
      image.src = url;
      await image.decode();
      const w = image.naturalWidth, h = image.naturalHeight, size = Math.min(w,h);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 320;
      const ctx = canvas.getContext("2d");
      if (!ctx || !size) throw Error();
      ctx.drawImage(image,(w-size)/2,(h-size)/2,size,size,0,0,320,320);
      const profilePhoto = canvas.toDataURL("image/jpeg",0.86);
      update({ profilePhoto });
      setMessage(readPrefs().profilePhoto === profilePhoto ? "Photo enregistrée dans ce navigateur." : "Stockage indisponible ou plein.");
    } catch {
      setMessage("Image illisible. Essaie un fichier JPEG ou PNG.");
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
    }
  }
  return <div className="flex w-full flex-wrap items-center gap-3 text-sm">
    <label className="cursor-pointer rounded-full bg-brand px-4 py-2 font-semibold text-night focus-within:ring-2">
      {prefs.profilePhoto ? "Changer la photo" : "Importer une photo"}
      <input type="file" className="sr-only" accept="image/*" disabled={busy} onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) void load(file);
      }} />
    </label>
    {prefs.profilePhoto && <button disabled={busy} onClick={() => {
      update({ profilePhoto: undefined });
      setMessage(readPrefs().profilePhoto ? "Suppression impossible." : "Photo retirée.");
    }}>Retirer la photo</button>}
    <span role="status" className="text-xs text-white/75">{message || "Photo privée, enregistrée sur cet appareil."}</span>
  </div>;
}
