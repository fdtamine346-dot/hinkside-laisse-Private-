import translations from "./translations.json";
import type { Lang } from "./locale";

const dictionary:Record<string,string[]>=translations;
export function translate(text:string,lang:Lang){
  if(lang==="fr")return text;
  const key=text.trim().replace(/\s+/g," ");
  const index=lang==="en"?0:1;
  const value=Object.hasOwn(dictionary,key)?dictionary[key][index]:
    /^Saison \d/.test(key)?key.replace("Saison",index?"Temporada":"Season"):undefined;
  return value?text.replace(text.trim(),()=>value):text;
}

// Preserve React's text nodes and form values, including streamed content.
export function localize(lang:Lang){
  if(lang==="fr") return ()=>{};
  const attrs=["aria-label","title","placeholder"];
  const original=new WeakMap<Node,Map<string,string>>();
  function apply(node:Node,attr:string){
    const current=node instanceof Text?node.data:(node as Element).getAttribute(attr);
    if(!current)return;
    const map=original.get(node)||new Map<string,string>();
    if(map.has(attr)&&translate(map.get(attr)!,lang)===current)return;
    const next=translate(current,lang);
    if(next===current)return;
    map.set(attr,current);original.set(node,map);
    if(node instanceof Text)node.data=next;else (node as Element).setAttribute(attr,next);
  }
  function walk(root:Node){
    if(root instanceof Element && root.matches('script,style,textarea,code,time,[translate=no]'))return;
    if(root instanceof Text)apply(root,"");
    if(root instanceof Element)for(const key of attrs)if(root.hasAttribute(key))apply(root,key);
    root.childNodes.forEach(walk);
  }
  const observer=new MutationObserver(records=>{
    for(const r of records){
      const el=r.target instanceof Element?r.target:r.target.parentElement;
      if(el?.closest('script,style,textarea,code,time,[translate=no]'))continue;
      if(r.type==="childList")r.addedNodes.forEach(walk);
      else apply(r.target,r.attributeName||"");
    }
  });
  walk(document.body);
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:attrs});
  return ()=>{
    observer.disconnect();
    function restore(n:Node){
      original.get(n)?.forEach((value,k)=>{
        if(n instanceof Text){if(n.data===translate(value,lang))n.data=value;}
        else if(n instanceof Element && n.getAttribute(k)===translate(value,lang))n.setAttribute(k,value);
      });
      n.childNodes.forEach(restore);
    }
    restore(document.body);
  };
}
