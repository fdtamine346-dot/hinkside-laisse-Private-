"use client";
import { createContext,useContext,useEffect,useRef,useState } from "react";
import dynamic from "next/dynamic";
import {usePathname} from "next/navigation";
const Login=dynamic(()=>import("@/app/connexion/Login").then(m=>m.Login));
const SignedIn=createContext(false);
export const useSignedIn=()=>useContext(SignedIn);
export function requestLogin(next=location.pathname+location.search+location.hash){
 window.dispatchEvent(new CustomEvent("think-login",{detail:next}));
}
export function Access({signed,enabled,renew,children}:{signed:boolean;enabled:boolean;renew:boolean;children:React.ReactNode}){
 const [next,set]=useState("");
 const dialog=useRef<HTMLDialogElement>(null);
 const path=usePathname();
 useEffect(()=>{
   if(signed || path==="/connexion") return;
   function open(e:Event){set((e as CustomEvent<string>).detail);}
   function intercept(e:MouseEvent){
     if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     const link=e.target instanceof Element?e.target.closest("a"):null;
     if(!link||link.origin!==location.origin||!/^\/(myside|parier)(\/|$)/.test(link.pathname))return;
     e.preventDefault();e.stopPropagation();requestLogin(link.pathname+link.search+link.hash);
   }
   window.addEventListener("think-login",open);
   document.addEventListener("click",intercept,true);
   return ()=>{window.removeEventListener("think-login",open);document.removeEventListener("click",intercept,true);};
 },[signed,path]);
 useEffect(()=>{if(next)dialog.current?.showModal();},[next]);
 return <SignedIn.Provider value={signed}>{children}
 {next && <dialog ref={dialog} onClose={()=>set("")} className="m-auto max-h-[92dvh] w-[min(96vw,900px)] rounded-3xl bg-surface p-4 text-ink backdrop:bg-black/60">
 <button aria-label="Fermer" className="absolute right-4 top-3 z-10 size-9 rounded-full bg-surface-2 text-xl" onClick={()=>dialog.current?.close()}>×</button>
 <Login enabled={enabled} logged={false} renew={renew} nextPath={next}/>
 </dialog>}
 </SignedIn.Provider>;
}
