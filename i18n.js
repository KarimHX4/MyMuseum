/* MyMuseum — traduction de l'interface.
   Le code de l'app est écrit en français ; ce module traduit à la volée ce qui s'affiche
   (textes, attributs, messages) à partir du catalogue de i18n-data.js.
   Clés : texte français tel qu'affiché. {x} = partie variable, {n} = nombre,
   {t…} = partie variable elle-même traduite, (s) = « s » facultatif.
   Dans une traduction, {n|one|many} choisit le singulier ou le pluriel. */
'use strict';
(function(){
  const SUP=['fr','en','de','es','it','nl'];
  let pref='system';try{pref=JSON.parse(localStorage.getItem('mm.lang'))||'system'}catch(e){}
  const sys=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'fr']).map(l=>String(l).slice(0,2).toLowerCase()).find(l=>SUP.includes(l))||'en';
  const LANG=pref==='system'?sys:(SUP.includes(pref)?pref:'fr');
  window.MM_LANG=LANG;window.MM_LANGPREF=pref;
  window.MM_LOCALE={fr:'fr-FR',en:'en-GB',de:'de-DE',es:'es-ES',it:'it-IT',nl:'nl-NL'}[LANG];
  document.documentElement.lang=LANG;
  window.tr=s=>s;
  if(LANG==='fr'||!window.I18N_DATA)return;
  const col=SUP.indexOf(LANG);
  const ws=s=>String(s).replace(/[\s ]+/g,' ').trim();
  const exact=new Map(),pats=[];
  const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  for(const row of window.I18N_DATA){
    const k=ws(row[0]),v=row[col];if(!v)continue;
    if(!/\{\w+\}|\(s\)/.test(k)){exact.set(k,v);continue}
    const names=[];let lit='';
    const src=k.split(/(\{\w+\}|\(s\))/).map(p=>{
      if(p==='(s)')return 's?';
      const m=p.match(/^\{(\w+)\}$/);
      if(m){names.push(m[1]);return m[1][0]==='n'&&/^n\d*$/.test(m[1])?'(\\d+)':'(.*?)'}
      if(p.length>lit.length)lit=p;return reEsc(p)}).join('');
    pats.push({re:new RegExp('^'+src+'$'),names,v,lit,len:k.length});
  }
  pats.sort((a,b)=>b.len-a.len);
  const fill=(v,g)=>v.replace(/\{(\w+)(?:\|([^|}]*)\|([^}]*))?\}/g,(m,k,one,many)=>{
    if(!(k in g))return m;if(one!==undefined)return Number(g[k])===1?one:many;return g[k]});
  function tr(s,depth=0){
    if(s==null)return s;const t=ws(s);if(!t)return s;
    const e=exact.get(t);if(e!==undefined)return e;
    if(depth>3)return null;
    for(const p of pats){
      if(p.lit&&!t.includes(p.lit.trim()))continue;
      const m=t.match(p.re);if(!m)continue;
      const g={};p.names.forEach((n,i)=>{let x=m[i+1];if(n[0]==='t'&&x){const lead=x.match(/^\s*/)[0],trail=x.match(/\s*$/)[0],r=tr(x,depth+1);if(r!=null)x=lead+r+trail}g[n]=x});
      return fill(p.v,g);
    }
    // segments séparés par « · » : chacun est traduit séparément (ex. « Paris · 2 œuvres · 1 prêtée »)
    if(t.includes(' · ')){let any=false;const parts=t.split(' · ').map(x=>{const r=tr(x,depth+1);if(r!=null){any=true;return r}return x});if(any)return parts.join(' · ')}
    return null;
  }
  window.tr=s=>{const r=tr(s);return r==null?s:r};
  const INL=new Set(['B','I','A','CODE','EM','STRONG','SMALL','BR','SPAN','KBD','SUP','SUB','U']);
  const SKIP=new Set(['SCRIPT','STYLE','TEXTAREA','svg','NOSCRIPT','INPUT','SELECT']);
  const ATTR=['placeholder','title','aria-label'];
  const mine=new WeakSet();
  function text(n){
    if(mine.has(n)){mine.delete(n);return}
    const v=n.nodeValue;if(!v||!/[A-Za-zÀ-ÿ]/.test(v))return;
    const r=tr(v);if(r==null)return;const t=ws(v);if(r===t)return;
    mine.add(n);n.nodeValue=v.match(/^\s*/)[0]+r+v.match(/\s*$/)[0];
  }
  function attrs(el){for(const a of ATTR){const v=el.getAttribute(a);if(v){const r=tr(v);if(r!=null&&r!==ws(v))el.setAttribute(a,r)}}}
  const inlineOnly=el=>{let elem=false;for(const c of el.childNodes){if(c.nodeType===1){if(!INL.has(c.tagName)||c.children.length||c.id)return false;elem=true}else if(c.nodeType!==3)return false}return elem};
  function walk(n){
    if(n.nodeType===3){text(n);return}
    if(n.nodeType!==1||n.getAttribute('translate')==='no')return;
    if(n.hasAttributes())attrs(n);
    if(n.tagName==='SELECT'){for(const o of n.options)if(o.firstChild)text(o.firstChild);return}
    if(SKIP.has(n.tagName))return;
    if(inlineOnly(n)){const r=tr(n.innerHTML);if(r!=null&&r!==ws(n.innerHTML)){n.innerHTML=r;return}}
    for(const c of [...n.childNodes])walk(c);
  }
  const inNo=n=>{const e=n.nodeType===1?n:n.parentElement;return e&&e.closest&&e.closest('[translate=no]')};
  const obs=new MutationObserver(ms=>{for(const m of ms){
    if(m.type==='characterData'){if(!inNo(m.target)){const p=m.target.parentElement;if(p&&inlineOnly(p))walk(p);else text(m.target)}}
    else if(m.type==='attributes'){if(m.target.nodeType===1&&!inNo(m.target))attrs(m.target)}
    else{for(const c of m.addedNodes)if(!inNo(c)){const p=c.parentElement;if(c.nodeType===3&&p&&inlineOnly(p))walk(p);else walk(c)}}
  }});
  const start=()=>{document.title=window.tr(document.title);walk(document.body);obs.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR})};
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
  const c=window.confirm,p=window.prompt,a=window.alert;
  window.confirm=m=>c.call(window,window.tr(m));window.prompt=(m,d)=>p.call(window,window.tr(m),d);window.alert=m=>a.call(window,window.tr(m));
})();
