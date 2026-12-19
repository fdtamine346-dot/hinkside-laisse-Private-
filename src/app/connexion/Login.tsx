"use client";
import { Languages, cookie, syncZone } from "@/components/Preferences";
import { language, returnPath, type Lang } from "@/lib/locale";
import { useState, useEffect, useRef } from "react";
import s from "./login.module.css";
type Mode = "login" | "signup" | "forgot" | "reset" | "refresh" | "logout";
const titles = {
  login: "Connexion",
  signup: "Créer un compte",
  forgot: "Mot de passe oublié",
  reset: "Nouveau mot de passe",
  refresh: "Connexion…",
  logout: "Mon compte",
};
const actions = {
  login: "Se connecter",
  signup: "Créer mon compte",
  forgot: "Recevoir un lien",
  reset: "Enregistrer",
  refresh: "Connexion…",
  logout: "Se déconnecter",
};
async function send(data: Record<string, unknown>) {
  try {
    const res = await fetch("/connexion/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) return (await res.json()) as { ok: boolean; message: string };
  } catch {}
  return {
    ok: false,
    message: "Service indisponible. Réessaie dans un instant.",
  };
}
export function Login({
  enabled,
  logged,
  renew,
}: {
  enabled: boolean;
  logged: boolean;
  renew: boolean;
}) {
  const [lang,select]=useState<Lang>();
  const [mode, setMode] = useState<Mode>(
    logged ? "logout" : renew ? "refresh" : "login",
  );
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const token = useRef("");
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    syncZone();
    if(cookie("ts-country") || logged || (renew && cookie("ts-lang"))) select(language(cookie("ts-lang")));
    const params = new URLSearchParams(location.hash.slice(1));
    if (location.hash) history.replaceState(null, "", location.pathname);
    if (params.get("type") === "recovery" && params.get("access_token")) {
      token.current = params.get("access_token")!;
      setMode("reset");
      return;
    }
    if (params.has("error"))
      setMessage("Ce lien a expiré. Demande un nouveau lien.");
    else if (params.get("type") === "signup")
      setMessage("Adresse confirmée. Connecte-toi.");
    if (renew && cookie("ts-lang"))
      void send({ mode: "refresh" }).then((result) => {
        if (result.ok) location.replace(destination());
        else setMode("login");
      });
  }, [renew,logged]);
  function destination() {
    const next = new URLSearchParams(location.search).get("next") ?? "/";
    return returnPath(next);
  }
  function change(m: Mode) {
    setMode(m);
    setMessage("");
  }
  if (mode==="refresh" && lang) return <p className="py-20 text-center" role="status">Connexion…</p>;
  return (
    <div className={s.wrap}>
      <div className={lang?"text-center":"mx-auto mt-[6vh] max-w-xl rounded-[28px] bg-night px-5 py-10 text-center text-white shadow-xl sm:p-12"}>
        <div className="font-display text-3xl font-bold">Think<span className="text-accent">Side</span></div>
        {!lang && <p translate="no" className="mt-4">Choisis ton pays · Choose your country · Elige tu país</p>}
        <Languages lang={lang} choose={v=>{
          select(v);
          if(mode==="refresh") location.reload();
          else window.dispatchEvent(new Event("ts-language"));
        }}/>
      </div>
      {lang && mode!=="refresh" && <>
      <div className={s.panel}>
        <section>
          <div>
            <small>ACCÈS GRATUIT　 /　 18+</small>
            <h1>Bienvenue sur ThinkSide</h1>
          </div>
        </section>
        <form
          method="post"
          action="/connexion/session"
          key={mode}
          onSubmit={async (e) => {
            e.preventDefault();
            if (!enabled || busy) return;
            const fields = new FormData(e.currentTarget);
            setBusy(true);
            setMessage("");
            const result = await send({
              mode,
              email: fields.get("email"),
              password: fields.get("password"),
              remember: fields.has("remember"),
              adult: fields.has("adult"),
              token: token.current,
            });
            if (result.ok && mode === "login") {
              location.replace(destination());
              return;
            }
            if (result.ok && mode === "logout") {
              location.replace("/connexion");
              return;
            }
            if (result.ok && mode === "reset") {
              token.current = "";
              setMode("login");
            }
            setMessage(result.message);
            setBusy(false);
          }}
        >
          <h2>{titles[mode]}</h2>
          <p>
            {!enabled
              ? "Aperçu · Les comptes ne sont pas encore activés."
              : mode === "logout"
                ? "Tu es connecté à ThinkSide."
                : "Retrouve tes matchs, tes joueurs et tes statistiques."}
          </p>
          <fieldset disabled={!enabled || busy}>
            {mode === "logout" ? (
              <button type="button" onClick={()=>location.replace(destination())}>Aller sur ThinkSide</button>
            ) : (
              <>
                {mode !== "reset" && (
                  <label>
                    Adresse e-mail
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="toi@exemple.fr"
                      required
                      maxLength={254}
                    />
                  </label>
                )}
                {mode !== "forgot" && (
                  <label>
                    Mot de passe
                    <input
                      name="password"
                      type="password"
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      placeholder={
                        mode === "login"
                          ? "••••••••••"
                          : "10 caractères minimum"
                      }
                      minLength={mode === "login" ? 1 : 10}
                      maxLength={512}
                      required
                    />
                  </label>
                )}
                {mode === "login" && (
                  <div className={s.row}>
                    <label>
                      <input type="checkbox" name="remember" /> Se souvenir de moi
                    </label>
                    <button type="button" onClick={() => change("forgot")}>
                      Mot de passe oublié ?
                    </button>
                  </div>
                )}
                {mode === "signup" && (
                  <label>
                    <input type="checkbox" name="adult" required /> Je confirme
                    avoir au moins 18 ans.
                  </label>
                )}
              </>
            )}
            <button className={s.submit} type="submit">
              {busy ? "Patiente un instant…" : actions[mode]}
            </button>
          </fieldset>
          <div role="status">{message}</div>
          {mode === "login" ? (
            <div className={s.center}>
              Première visite ?{" "}
              <button
                type="button"
                disabled={busy}
                onClick={() => change("signup")}
              >
                Créer un compte
              </button>
            </div>
          ) : (
            mode !== "logout" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => change("login")}
              >
                Retour à la connexion
              </button>
            )
          )}
        </form>
      </div>
      <footer>
        Photos de Bryan Berlin · Wikimedia Commons ·{" "}
        <a href="https://commons.wikimedia.org/wiki/File:Jude_Bellingham_England_v_Ghana_23_June_2026-061_(cropped).jpg">
          Bellingham
        </a>{" "}
        et{" "}
        <a href="https://commons.wikimedia.org/wiki/File:Vinícius_Júnior_Brazil_V_Morocco_13_June_2026-207_(cropped).jpg">
          Vinícius Jr.
        </a>{" "}
        · Recadrage et couleurs adaptés ·{" "}
        <a href="https://creativecommons.org/licenses/by-sa/4.0/">
          CC BY-SA 4.0
        </a>
      </footer></>}
    </div>
  );
}
