import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from './lib/html.js';
import {addDays,cap,fmt} from './lib/helpers.js';
import {possibilities,recommendations,stats} from './lib/intelligence.js';
import {applyLog} from './lib/logging.js';
import {seed} from './lib/seed.js';
import {CAPS,USER} from './lib/vocab.js';
import {Onboarding} from './screens/Onboarding.js';
import {useSync} from './lib/sync.js';
import {ConnSheet} from './ui/sheets.js';
import {Atlas} from './screens/Atlas.js';
import {People} from './screens/People.js';
import {Plans} from './screens/Plans.js';
import {Possible} from './screens/Possibilities.js';
import {Profile} from './screens/Profile.js';
import {Today} from './screens/Today.js';
import {Ic} from './ui/atoms.js';
import {CapSheet,DateSheet,LogSheet,Menu,NotRight,PersonSheet,PlanSheet,Result} from './ui/sheets.js';

const LS='milieu.v2';
const BLANK={v:4,onboarded:false};
function loadState(){try{const r=localStorage.getItem(LS);if(r){const j=JSON.parse(r);if(j&&j.v===4)return j}}catch(e){}return BLANK}
function parseHash(){const h=(location.hash||'').slice(1);if(h.startsWith('person-'))return {v:'person',id:h.slice(7)};return {v:['today','atlas','people','possibilities','plans'].includes(h)?h:'today'}}

function App(){
  const [s,setS]=useState(loadState);
  const sync=useSync(s,st=>setS(st));
  if(s.user)Object.assign(USER,s.user);
  const [route,setRoute]=useState(parseHash);
  const [sheet,setSheet]=useState(null);
  const [toast,setToast]=useState(null);
  useEffect(()=>{try{localStorage.setItem(LS,JSON.stringify(s));localStorage.setItem(LS+'.savedAt',new Date().toISOString())}catch(e){}},[s]);
  useEffect(()=>{try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().then(ok=>{try{localStorage.setItem(LS+'.persist',ok?'1':'0')}catch(e){}})}catch(e){}},[]);
  useEffect(()=>{document.documentElement.classList.toggle('calm',(s.prefs||{}).motion==='reduced')},[s.prefs]);
  useEffect(()=>{const f=()=>setRoute(parseHash());addEventListener('hashchange',f);return()=>removeEventListener('hashchange',f)},[]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(null),2800);return()=>clearTimeout(t)},[toast]);
  const go=(v,id)=>{const h=v==='person'?`person-${id}`:v;if(location.hash.slice(1)!==h)location.hash=h;setRoute(v==='person'?{v,id}:{v});const m=document.querySelector('.main');if(m)m.scrollTop=0};
  const upd=fn=>setS(prev=>{const n=structuredClone(prev);fn(n);n.modifiedAt=Date.now();return n});
  const ST=useMemo(()=>!s.onboarded?{}:Object.fromEntries(s.people.map(p=>[p.id,stats(s,p)])),[s]);
  const byId=useMemo(()=>!s.onboarded?{}:Object.fromEntries(s.people.map(p=>[p.id,p])),[s.people]);
  const recs=useMemo(()=>!s.onboarded?[]:recommendations(s,ST),[s,ST]);
  const ui={s,ST,byId,recs,upd,go,setSheet,setToast,sync,
    log:(pre={},mode='quick')=>setSheet({t:'log',pre,mode}),
    plan:(pre={})=>setSheet({t:'plan',pre}),
    submitLog:e=>{const before=Object.fromEntries(e.people.map(id=>[id,{st:ST[id],p:byId[id]}]));const n=structuredClone(s);const res=applyLog(n,e);n.modifiedAt=Date.now();setS(n);setSheet({t:'result',res,before,entry:e})},
    actOn:r=>{const a=r.act;if(a.t==='plan')setSheet({t:'plan',pre:{title:a.title,type:a.type,people:a.people,date:a.date}});
      else if(a.t==='log')setSheet({t:'log',pre:{people:a.people,what:a.what,kind:a.kind,init:a.init},mode:'quick'});
      else if(a.t==='space'){upd(n=>{n.recs.snoozed[r.id]=addDays(n.today,21)});setToast('Noted. Milieu won’t raise this for three weeks.')}
      else if(a.t==='ack'){upd(n=>{n.recs.dismissed[r.id]=1});setToast('Marked as fine.')}}};
  const nav=[['today','Today',Ic.today],['atlas','Atlas',Ic.atlas],['people','People',Ic.people],['possibilities','Possible',Ic.poss],['plans','Plans',Ic.plans]];
  const cur=route.v==='person'?'people':route.v;
  const capL=(CAPS.find(c=>c[0]===s.capacity)||CAPS[1])[1];
  const Mark=html`<button class="mark" onClick=${()=>go('today')} aria-label="Milieu, go to Today"><svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="11" r="10" fill="none" style=${{stroke:'var(--ink)'}} stroke-width="1.4"/><circle cx="11" cy="11" r="3.2" style=${{fill:'var(--ink)'}}/><circle cx="17.2" cy="6.4" r="2.4" style=${{fill:'var(--moss)'}}/></svg><b>milieu</b></button>`;
  if(!s.onboarded)return html`<${Onboarding} sync=${sync} onDone=${st=>{setS({...st,modifiedAt:Date.now()});location.hash='today';setRoute({v:'today'})}}/>`;
  return html`<div class="app">
    <nav class="rail" aria-label="Primary">${Mark}
      ${nav.map(([k,l,ic])=>html`<button key=${k} class="tab" aria-current=${cur===k?'page':null} onClick=${()=>go(k)}>${ic}<span>${k==='possibilities'?'Possibilities':l}</span></button>`)}
      <button class="new" onClick=${()=>setSheet({t:'menu'})}><span style=${{fontSize:20,lineHeight:1}}>+</span> Log or add</button>
    </nav>
    <header class="top">${Mark}<div style=${{flex:1}}></div>
      <button class="chipbtn" onClick=${()=>setSheet({t:'date'})} aria-label="Simulated date">${fmt(s.today,{weekday:'short',day:'numeric',month:'short'})} ▸</button>
      <button class="chipbtn" onClick=${()=>setSheet({t:'cap'})}><span class="dot" style=${{background:'var(--moss)'}}></span>${capL}</button>
    </header>
    <main class=${'main area-'+(route.v==='person'?'person':route.v)+(route.v==='atlas'?' full':'')}>
      ${route.v==='today'&&html`<${Today} ui=${ui}/>`}
      ${route.v==='atlas'&&html`<${Atlas} ui=${ui}/>`}
      ${route.v==='people'&&html`<${People} ui=${ui}/>`}
      ${route.v==='person'&&(byId[route.id]?html`<${Profile} key=${route.id} ui=${ui} p=${byId[route.id]}/>`:html`<div class="page"><p>That person isn’t in your Atlas any more. <button class="link" onClick=${()=>go('people')}>Back to People</button></p></div>`)}
      ${route.v==='possibilities'&&html`<${Possible} ui=${ui}/>`}
      ${route.v==='plans'&&html`<${Plans} ui=${ui}/>`}
    </main>
    <nav class="bar" aria-label="Primary">
      ${nav.slice(0,2).map(([k,l,ic])=>html`<button key=${k} class="tab" aria-current=${cur===k?'page':null} onClick=${()=>go(k)}>${ic}<span>${l}</span></button>`)}
      <button class="fab" onClick=${()=>setSheet({t:'menu'})} aria-label="Log or add">+</button>
      ${nav.slice(2,3).map(([k,l,ic])=>html`<button key=${k} class="tab" aria-current=${cur===k?'page':null} onClick=${()=>go(k)}>${ic}<span>${l}</span></button>`)}
      <button class="tab" aria-current=${cur==='possibilities'||cur==='plans'?'page':null} onClick=${()=>go(cur==='possibilities'?'plans':'possibilities')}>${cur==='plans'?Ic.plans:Ic.poss}<span>${cur==='plans'?'Plans':'Possible'}</span></button>
    </nav>
    ${sheet&&sheet.t==='menu'&&html`<${Menu} ui=${ui}/>`}
    ${sheet&&sheet.t==='log'&&html`<${LogSheet} ui=${ui} pre=${sheet.pre} mode0=${sheet.mode}/>`}
    ${sheet&&sheet.t==='result'&&html`<${Result} ui=${ui} r=${sheet}/>`}
    ${sheet&&sheet.t==='plan'&&html`<${PlanSheet} ui=${ui} pre=${sheet.pre}/>`}
    ${sheet&&sheet.t==='person'&&html`<${PersonSheet} ui=${ui}/>`}
    ${sheet&&sheet.t==='cap'&&html`<${CapSheet} ui=${ui}/>`}
    ${sheet&&sheet.t==='date'&&html`<${DateSheet} ui=${ui}/>`}
    ${sheet&&sheet.t==='conn'&&html`<${ConnSheet} ui=${ui} a=${sheet.a} b=${sheet.b}/>`}
    ${sheet&&sheet.t==='why'&&html`<${NotRight} ui=${ui} r=${sheet.r}/>`}
    ${toast&&html`<div class="toast" role="status">${toast}</div>`}
  </div>`;
}


export {LS,loadState,parseHash,App};
