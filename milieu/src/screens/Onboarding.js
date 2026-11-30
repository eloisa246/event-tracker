import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {addDays,clamp,first,hash,iso,list} from '../lib/helpers.js';
import {CAPS,COLORS,TRAJ,cv,REL_TYPES,REL_L,FAMILY_T,FREQ,FREQ_N,PLANNED,MODE,DIST,SEASONS,CONN_S} from '../lib/vocab.js';
import {P,seed} from '../lib/seed.js';
import {rad} from '../lib/layout.js';
import {observations} from '../lib/observe.js';
import {Assess,asNum,Chips,ConnFields,connStrength} from '../ui/fields.js';
import {SyncPanel} from '../ui/syncpanel.js';

/* Onboarding, in seven movements:
   1 you and your social landscape · 2 circles · 3 people and relationship types ·
   4 relationship baseline · 5 connections between people · 6 intentions and rhythm · 7 the reveal.
   Progress autosaves to this browser, so it can be left and resumed. */

const DRAFT='milieu.ob.v4';
const PHASES=['You','Circles','People','Baseline','Connections','Intentions','Your Atlas'];
const SATIS=[['want-much','I’d like much more connection'],['want-some','I’d like a little more'],['content','Mostly content'],['full','Full, sometimes too full']];
const PHASE_OF_LIFE=[['transition','A period of change or transition'],['building','Building something new'],['stable','Settled and steady'],['isolated','More alone than I’d like'],['reconnecting','Finding my way back to people'],['stretched','Stretched thin']];
const BELONG=[['many','Yes, in several places'],['one','In one place'],['somewhat','Somewhat'],['not-now','Not right now']];
const MISSING=[['hardday','Someone to call on a hard day'],['nearby','Friends nearby'],['newthings','People to try new things with'],['group','A group that gathers regularly'],['depth','Deeper conversations'],['lightness','Fun and lightness'],['values','People who share my values'],['nothing','Nothing feels missing right now']];
const CULTIVATE=[['oneone','Close one-on-one friendships'],['inner','A dependable inner circle'],['community','A wider, looser community'],['creative','Creative collaborators'],['intergen','Friendships across generations'],['romance','Romantic connection'],['peers','Mentors or peers in my field']];
const ENERGY=[['low','Running low'],['some','Some, carefully spent'],['steady','A steady amount'],['plenty','Plenty, ready for more']];
const PRIORITY=[['deepen','Deepen what I have'],['new','Meet new people'],['maintain','Keep up with people I love'],['community','Bring my people together']];
const CIRCLES=['Family','Chosen family','Childhood','Hometown','Current city','Home and roommates','Work','School','Creative communities','Organizing and community','Hobbies and interests','Online communities','Mutual friend group'];
const COMMON_T=['closefriend','friend','emerging','acquaintance','immediate','chosen','housemate','coworker'];
const DESIRE={closer:.8,maintain:.6,time:.75,outside:.7,introduce:.6,integrate:.65,reconnect:.7,repair:.6,boundaries:.3,natural:.5,distance:.2};
const CONTEXT_T=new Set(['coworker','classmate','housemate','neighbour','community','collaborator','professional']);
const ENERGY_CAP={low:'restoration',some:'maintenance',steady:'cultivation',plenty:'expansion'};

const blankPerson=()=>({key:'k'+Math.round(Math.random()*1e9),name:'',pron:'',circles:[],types:[],a:{},rh:{},intents:[],season:null});
const fresh=()=>({phase:0,sub:0,me:'',city:'',land:{phase:[],missing:[],cultivate:[],priorities:[]},circles:[],people:[],links:[],depth:'light',capacity:null});
const loadDraft=()=>{try{const r=localStorage.getItem(DRAFT);return r?JSON.parse(r):null}catch(e){return null}};
const saveDraft=d=>{try{localStorage.setItem(DRAFT,JSON.stringify(d))}catch(e){}};
const clearDraft=()=>{try{localStorage.removeItem(DRAFT)}catch(e){}};

/* ---------- turning answers into an Atlas ---------- */
function build(d){
  const today=iso(new Date());const base=seed();const ids={};
  const people=d.people.filter(x=>x.name.trim()).map((x,i)=>{const id='p'+(i+1);ids[x.key]=id;const a=x.a||{},rh=x.rh||{};
    const close=asNum(a.close),types=x.types.length?x.types:['friend'];
    const stage=close==null?(types.includes('emerging')?'Burgeoning friendship':types.includes('acquaintance')?'Familiar acquaintance':'Social ally')
      :close>=.85?'Confidant':close>=.7?'Close friend':close>=.55?(types.includes('emerging')?'Burgeoning friendship':'Established friend'):close>=.35?'Social ally':rh.freq==='out'?'Dormant connection':'Familiar acquaintance';
    const season=x.season||(rh.freq==='out'?'Dormant':types.includes('emerging')?'Emerging':'Stable');
    const intents=x.intents.length?x.intents:['natural'];
    const context=rh.planned==='planned'?'independent':['passing','none'].includes(rh.planned)||types.every(t=>CONTEXT_T.has(t))?'contextual':'mixed';
    const desire=Math.max(...intents.map(t=>DESIRE[t]??.5));
    const city=['home','near','city'].includes(rh.distance)?(d.city.trim()||'Here'):rh.distance?'Elsewhere':(d.city.trim()||'Here');
    const p=P(id,x.name.trim(),x.pron.trim()||'they/them',x.circles,stage,season,intents[0],close,null,asNum(a.signif),'Added when you began your Atlas',today,city,[],
      [asNum(a.warmth),asNum(a.intimacy),asNum(a.trust),asNum(a.recip),asNum(a.safety),null,null,null,asNum(a.reliable)],desire,context,'',
      {types,intents,rhythm:{freq:rh.freq||null,planned:rh.planned||null,mode:rh.mode||null,distance:rh.distance||null,desired:rh.desired||null},type:types.some(t=>FAMILY_T.has(t))?'family':'friend'});
    if(rh.freq)p.baseline={freq:FREQ_N[rh.freq]};
    p.unknown=Object.fromEntries(Object.entries(a).filter(([k,v])=>v==='getting'||v==='unsure'));
    return p});
  const L={...d.land};
  return {...base,v:4,onboarded:true,sample:false,today,started:today,user:{name:d.me.trim(),city:d.city.trim()||'Here',interests:[]},landscape:L,
    capacity:d.capacity||ENERGY_CAP[L.energy]||'cultivation',circles:d.circles,people,
    connections:d.links.filter(l=>ids[l.a]&&ids[l.b]).map(l=>[ids[l.a],ids[l.b],connStrength(l.s||'unknown'),{s:l.s||'unknown',type:l.type||null,mode:l.mode||null}]),
    ix:[],plans:[],pins:{},nextId:500,reflections:{},recs:{dismissed:{},snoozed:{},feedback:{}},possDismissed:{},
    changes:[{date:today,text:`You began your Atlas with ${people.length} ${people.length===1?'person':'people'}${d.circles.length?` across ${d.circles.length} circle${d.circles.length===1?'':'s'}`:''}.`}]};
}

/* ---------- live Atlas preview, shown at moments ---------- */
function Preview({d,big}){
  const cs=d.circles,n=Math.max(cs.length,1);
  const ang=id=>{const i=cs.findIndex(c=>c.id===id);return (i<0?n:i)/(n+1)*Math.PI*2-Math.PI/2};
  const N=d.people.filter(p=>p.name.trim()).map(p=>{let vx=0,vy=0;(p.circles.length?p.circles:['_']).forEach(c=>{vx+=Math.cos(ang(c));vy+=Math.sin(ang(c))});
    const c=asNum(p.a&&p.a.close);const a=Math.atan2(vy,vx)+(hash(p.key)-.5)*.9;const r=c==null?rad(0)+20:rad(c)*.92;
    const sg=asNum(p.a&&p.a.signif);return {p,tr:r,x:Math.cos(a)*r,y:Math.sin(a)*r,rr:9+(sg??.3)*12,unknown:c==null}});
  for(let it=0;it<120;it++){for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const A=N[i],B=N[j];const dx=B.x-A.x,dy=B.y-A.y,dd=Math.hypot(dx,dy)||.01,m=A.rr+B.rr+30;if(dd<m){const k=(m-dd)/2/dd;A.x-=dx*k;A.y-=dy*k;B.x+=dx*k;B.y+=dy*k}}
    for(const A of N){const dd=Math.hypot(A.x,A.y)||.01,k=1+(A.tr-dd)/dd*.3;A.x*=k;A.y*=k}}
  const pos=Object.fromEntries(N.map(q=>[q.p.key,q]));
  const R=Math.max(230,...N.map(q=>Math.hypot(q.x,q.y)+q.rr+44),...(N.length?[]:[300]));
  return html`<svg class=${'ob-atlas'+(big?' big':'')} viewBox=${`${-R} ${-R} ${2*R} ${2*R}`} role="img" aria-label=${`Your Atlas: ${N.length} people in ${cs.length} circles`}>
    <defs><radialGradient id="obsph" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFFDF6"/><stop offset=".55" stop-color="#E4DDCD"/><stop offset="1" stop-color="#9C9585"/></radialGradient></defs>
    ${Array.from({length:120},(_,i)=>{const a=i/120*Math.PI*2,L=i%10===0?16:6;return html`<line key=${i} x1=${Math.cos(a)*(R-22)} y1=${Math.sin(a)*(R-22)} x2=${Math.cos(a)*(R-22+L)} y2=${Math.sin(a)*(R-22+L)} stroke="#EDE8DC" stroke-opacity=".3"/>`})}
    ${[.85,.6,.35,.1].map(c=>html`<circle key=${c} r=${rad(c)*.92} fill="none" stroke="#EDE8DC" stroke-opacity=".12" stroke-dasharray=${c===.85?null:'1 6'}/>`)}
    ${cs.map(c=>{const m=N.filter(q=>q.p.circles.includes(c.id));if(!m.length){const a=ang(c.id);return html`<g key=${c.id} class="ob-in"><circle cx=${Math.cos(a)*250} cy=${Math.sin(a)*250} r="46" style=${{fill:cv(c.color),stroke:cv(c.color)}} fill-opacity=".14" stroke-opacity=".6" stroke-dasharray="2 5"/><text x=${Math.cos(a)*250} y=${Math.sin(a)*250+4} text-anchor="middle" style=${{fill:cv(c.color),font:'600 13px var(--mono)',letterSpacing:'.06em'}}>${c.name.toUpperCase()}</text></g>`}
      const cx=m.reduce((t,q)=>t+q.x,0)/m.length,cy=m.reduce((t,q)=>t+q.y,0)/m.length,r=Math.max(50,...m.map(q=>Math.hypot(q.x-cx,q.y-cy)+q.rr+22));
      return html`<g key=${c.id} class="ob-in"><circle class="terr" cx=${cx} cy=${cy} r=${r} style=${{fill:cv(c.color),stroke:cv(c.color)}} fill-opacity=".13" stroke-opacity=".6" stroke-dasharray="2 5"/>
        <text x=${cx} y=${cy-r-8} text-anchor="middle" style=${{fill:cv(c.color),font:'600 13px var(--mono)',letterSpacing:'.06em'}}>${c.name.toUpperCase()}</text></g>`})}
    ${d.links.map(l=>{const A=pos[l.a],B=pos[l.b];if(!A||!B)return null;const s=connStrength(l.s||'unknown');
      return html`<line key=${l.a+l.b} class="ob-in" x1=${A.x} y1=${A.y} x2=${B.x} y2=${B.y} stroke=${l.type==='strained'?'#D9675C':'#EDE8DC'} stroke-opacity=".6" stroke-width=${.8+(s??.25)*3} stroke-dasharray=${s==null?'1 6':s<=.25?'5 5':l.mode==='viame'?'2 6':null}/>`})}
    ${N.map(q=>{const c=cs.find(x=>x.id===q.p.circles[0]);const w=asNum(q.p.a&&q.p.a.warmth);const col=c?cv(c.color):'#B7B0A0';
      return html`<g key=${q.p.key} class="ob-in"><g class="mv" style=${{transform:`translate(${q.x}px,${q.y}px)`}}>
        <circle r=${q.rr} style=${{fill:w==null?'#12120F':`color-mix(in oklab, ${col} ${Math.round(35+w*65)}%, #12120F)`,stroke:w==null||q.unknown?col:'none'}} stroke-width="1.5" stroke-dasharray=${q.unknown?'3 3':null}/>
        <text y=${q.rr+17} text-anchor="middle" style=${{fill:'#EDE8DC',font:'500 15px var(--display)',paintOrder:'stroke',stroke:'#12120F',strokeWidth:4}}>${first(q.p)}</text></g></g>`})}
    <circle r="20" fill="url(#obsph)"/><text y="40" text-anchor="middle" style=${{fill:'#EDE8DC',font:'600 11px var(--mono)',letterSpacing:'.12em'}}>${(d.me.trim()||'you').toUpperCase()}</text>
  </svg>`;
}

/* ---------- small building blocks ---------- */
function Q({kicker,title,lede,children}){return html`<div class="ob-q">${kicker&&html`<div class="mono-s muted">${kicker}</div>`}<h1 class="disp ob-h">${title}</h1>${lede&&html`<p class="serif ob-lede">${lede}</p>`}${children}</div>`}
function Pick({opts,v,on,multi,max}){
  return html`<div class="ob-pick" role="group">${opts.map(([k,l])=>{const sel=multi?(v||[]).includes(k):v===k;
    return html`<button key=${k} type="button" aria-pressed=${sel} onClick=${()=>{if(!multi)return on(sel?null:k);let n=sel?v.filter(x=>x!==k):[...(v||[]),k];if(k==='nothing'&&!sel)n=['nothing'];else n=n.filter(x=>x!=='nothing');if(max&&n.length>max)n=n.slice(-max);on(n)}}><span class="ob-tick" aria-hidden="true"></span>${l}</button>`})}</div>`;
}
function TypePicker({v,on}){
  const [more,setMore]=useState(false);const [c,setC]=useState('');
  const opts=more?REL_TYPES:REL_TYPES.filter(t=>COMMON_T.includes(t[0]));
  const custom=v.filter(t=>!REL_L[t]).map(t=>[t,t]);
  return html`<div style=${{display:'flex',flexDirection:'column',gap:8}}><${Chips} label="Relationship types" opts=${[...opts,...custom]} v=${v} on=${on}/>
    <div class="row">${!more&&html`<button type="button" class="link small" onClick=${()=>setMore(true)}>More kinds of relationship</button>`}
      ${more&&html`<input id="ob-ct" type="text" value=${c} onChange=${e=>setC(e.target.value)} placeholder="Your own, e.g. Godparent" style=${{flex:1,minWidth:160}} onKeyDown=${e=>{if(e.key==='Enter'){e.preventDefault();if(c.trim()){on([...v,c.trim()]);setC('')}}}}/>`}</div></div>`;
}

function Onboarding({onDone,sync}){
  const draft=useMemo(loadDraft,[]);
  const [resume,setResume]=useState(!!(draft&&(draft.phase>0||draft.people.length)));
  const [d,setD]=useState(()=>draft||fresh());
  const [np,setNp]=useState(blankPerson);
  const [pair,setPair]=useState([]);
  const [paused,setPaused]=useState(false);
  const bodyRef=useRef();
  useEffect(()=>{saveDraft(d)},[d]);
  useEffect(()=>{if(bodyRef.current)bodyRef.current.scrollTop=0},[d.phase,d.sub]);
  const set=(k,v)=>setD(o=>({...o,[k]:v}));
  const land=(k,v)=>setD(o=>({...o,land:{...o.land,[k]:v}}));
  const upP=(key,fn)=>setD(o=>({...o,people:o.people.map(p=>p.key===key?fn(p):p)}));
  const ppl=d.people.filter(p=>p.name.trim());

  /* screen list: [phase, id, extra] */
  const screens=useMemo(()=>{const S=[];
    ['intro','satisfaction','season','belonging','missing','cultivate','energy'].forEach(k=>S.push([0,k]));
    S.push([1,'circles']);if(d.circles.length)S.push([1,'moment-circles']);
    S.push([2,'people']);
    S.push([3,'depth']);ppl.forEach(p=>{S.push([3,'feel',p.key]);S.push([3,'rhythm',p.key])});if(ppl.length)S.push([3,'moment-people']);
    if(ppl.length>1)S.push([4,'links']);
    S.push([5,'intents']);S.push([5,'capacity']);
    S.push([6,'reveal']);return S},[d.circles.length,ppl.map(p=>p.key).join(),d.depth]);
  const idx=Math.min(screens.findIndex(s=>s[0]===d.phase&&s[1]===(d.subId||screens.find(x=>x[0]===d.phase)[1])&&(s[2]||null)===(d.subKey||null)),screens.length-1);
  const cur=screens[idx<0?0:idx];
  const go=i=>{const s=screens[Math.max(0,Math.min(screens.length-1,i))];setD(o=>({...o,phase:s[0],subId:s[1],subKey:s[2]||null}))};
  const next=()=>go((idx<0?0:idx)+1),back=()=>go((idx<0?0:idx)-1);
  const finish=()=>{clearDraft();onDone(build(d))};

  if(resume)return html`<div class="ob ob-center"><div class="ob-card">
    <div class="mono-s muted">Welcome back</div><h1 class="disp ob-h">Pick up where you left off?</h1>
    <p class="serif ob-lede">You’d reached ${PHASES[draft.phase].toLowerCase()}${draft.people.length?`, with ${draft.people.length} ${draft.people.length===1?'person':'people'} mapped`:''}.</p>
    <div class="row"><button class="btn" onClick=${()=>setResume(false)}>Continue</button><button class="btn quiet" onClick=${()=>{clearDraft();setD(fresh());setResume(false)}}>Start again</button></div></div></div>`;
  if(paused)return html`<div class="ob ob-center"><div class="ob-card">
    <div class="mono-s muted">Saved</div><h1 class="disp ob-h">Your progress is kept here.</h1>
    <p class="serif ob-lede">Come back whenever you like; this browser will remember where you were. Nothing has been sent anywhere.</p>
    <div class="row"><button class="btn" onClick=${()=>setPaused(false)}>Keep going now</button>${ppl.length>0&&html`<button class="btn quiet" onClick=${finish}>Enter Milieu with what I have</button>`}</div></div></div>`;

  const [ph,id,key]=cur;const p=key&&d.people.find(x=>x.key===key);const pi=key?ppl.findIndex(x=>x.key===key):-1;
  const L=d.land;
  const moment=id.startsWith('moment')||id==='reveal';
  const canGo={intro:true,circles:true,people:ppl.length>0}[id]??true;
  const skippable=['satisfaction','season','belonging','missing','cultivate','energy','feel','rhythm','links','intents','capacity'].includes(id);

  let body;
  if(id==='intro')body=html`<${Q} title="Your Atlas begins with you." lede="Before mapping anyone else, a few questions about your social world as it is now. There are no right answers, and every question can be skipped.">
      <div class="field"><label for="ob-me">What should Milieu call you?</label><input id="ob-me" type="text" autocomplete="given-name" enterkeyhint="next" value=${d.me} onChange=${e=>set('me',e.target.value)} placeholder="Your first name"/></div>
      <div class="field"><label for="ob-city">Where do you live?</label><input id="ob-city" type="text" enterkeyhint="done" value=${d.city} onChange=${e=>set('city',e.target.value)} placeholder="City"/><span class="small muted" style=${{marginTop:4}}>Used to tell people nearby from people far away.</span></div>
      <p class="small muted">Your progress saves as you go. Nothing leaves this device unless you choose to sync.</p>
      ${sync&&sync.available&&html`<details class="ob-person"><summary><b>Already have an Atlas?</b><span class="small muted">Sign in to bring it to this device</span></summary><${SyncPanel} sync=${sync} compact=${true}/></details>`}<//>`;
  else if(id==='satisfaction')body=html`<${Q} kicker="Your social landscape · 1 of 6" title="How does your social life feel right now?"><${Pick} opts=${SATIS} v=${L.satisfaction} on=${v=>land('satisfaction',v)}/><//>`;
  else if(id==='season')body=html`<${Q} kicker="Your social landscape · 2 of 6" title="What kind of chapter are you in?" lede="Choose any that fit."><${Pick} multi opts=${PHASE_OF_LIFE} v=${L.phase} on=${v=>land('phase',v)}/><//>`;
  else if(id==='belonging')body=html`<${Q} kicker="Your social landscape · 3 of 6" title="Is there somewhere you feel you belong?" lede="A place, a group, a table where you don’t have to explain yourself."><${Pick} opts=${BELONG} v=${L.belonging} on=${v=>land('belonging',v)}/><//>`;
  else if(id==='missing')body=html`<${Q} kicker="Your social landscape · 4 of 6" title="Is anything missing?" lede="Choose any that ring true. Milieu will keep these in mind when it notices openings."><${Pick} multi opts=${MISSING} v=${L.missing} on=${v=>land('missing',v)}/><//>`;
  else if(id==='cultivate')body=html`<${Q} kicker="Your social landscape · 5 of 6" title="What would you like to grow?"><${Pick} multi opts=${CULTIVATE} v=${L.cultivate} on=${v=>land('cultivate',v)}/><//>`;
  else if(id==='energy')body=html`<${Q} kicker="Your social landscape · 6 of 6" title="How much social energy do you have these days?">
      <${Pick} opts=${ENERGY} v=${L.energy} on=${v=>{land('energy',v);set('capacity',ENERGY_CAP[v]||null)}}/>
      <div class="field" style=${{marginTop:10}}><label>And where would you like it to go? Up to two.</label><${Pick} multi max=${2} opts=${PRIORITY} v=${L.priorities} on=${v=>land('priorities',v)}/></div><//>`;
  else if(id==='circles')body=html`<${Q} title="Where does your life happen?" lede="Circles are the places and groups your people come from. Choose any number, rename them, or make your own. People can belong to several circles, or none.">
      <div class="row">${CIRCLES.map(c=>{const on=d.circles.find(x=>x.name===c);return html`<button key=${c} type="button" class="chip" aria-pressed=${!!on} onClick=${()=>on?set('circles',d.circles.filter(x=>x!==on)):set('circles',[...d.circles,{id:'c'+Math.round(hash(c+Date.now())*1e8),name:c,color:COLORS[d.circles.length%COLORS.length]}])}>${c}</button>`})}</div>
      <form class="row" style=${{flexWrap:'nowrap'}} onSubmit=${e=>{e.preventDefault();const v=e.target.elements.nc.value.trim();if(v&&!d.circles.some(c=>c.name.toLowerCase()===v.toLowerCase())){set('circles',[...d.circles,{id:'c'+Math.round(hash(v+Date.now())*1e8),name:v,color:COLORS[d.circles.length%COLORS.length]}]);e.target.reset()}}}>
        <input name="nc" id="ob-nc" type="text" enterkeyhint="done" placeholder="Your own, e.g. Tuesday choir"/><button class="btn sm quiet">Add</button></form>
      <div class="ob-list">${d.circles.map(c=>html`<div key=${c.id} class="ob-item"><button type="button" class="swatch" aria-label=${`Change colour of ${c.name}`} style=${{background:cv(c.color)}} onClick=${()=>set('circles',d.circles.map(x=>x===c?{...x,color:COLORS[(COLORS.indexOf(x.color)+1)%COLORS.length]}:x))}></button>
        <input type="text" aria-label="Circle name" value=${c.name} onChange=${e=>set('circles',d.circles.map(x=>x===c?{...x,name:e.target.value}:x))}/>
        <button type="button" class="link small muted" aria-label=${`Remove ${c.name}`} onClick=${()=>set('circles',d.circles.filter(x=>x!==c))}>✕</button></div>`)}</div>
      ${d.circles.length>0&&html`<p class="small muted">Tap a colour to change it.</p>`}<//>`;
  else if(id==='people')body=html`<${Q} title="Who is in your world?" lede="Add people one at a time. Three is enough to begin; you can add the rest later from anywhere in the app.">
      <form class="ob-add" onSubmit=${e=>{e.preventDefault();if(!np.name.trim())return;set('people',[...d.people,{...np,name:np.name.trim()}]);setNp(blankPerson());document.getElementById('ob-pn')&&document.getElementById('ob-pn').focus()}}>
        <div class="row" style=${{flexWrap:'nowrap'}}><input id="ob-pn" type="text" autocomplete="off" enterkeyhint="done" value=${np.name} onChange=${e=>setNp({...np,name:e.target.value})} placeholder="Name"/>
          <input id="ob-pp" type="text" value=${np.pron} onChange=${e=>setNp({...np,pron:e.target.value})} placeholder="Pronouns" style=${{maxWidth:120}} aria-label="Pronouns, optional"/></div>
        <div class="field"><label>What are they to you? <span class="muted">Any that fit</span></label><${TypePicker} v=${np.types} on=${v=>setNp({...np,types:v})}/></div>
        ${d.circles.length>0&&html`<div class="field"><label>Circles <span class="muted">· optional</span></label><div class="row">${d.circles.map(c=>html`<button key=${c.id} type="button" class="chip sm" aria-pressed=${np.circles.includes(c.id)} onClick=${()=>setNp({...np,circles:np.circles.includes(c.id)?np.circles.filter(x=>x!==c.id):[...np.circles,c.id]})}><span class="dot" style=${{background:cv(c.color)}}></span>${c.name}</button>`)}</div></div>`}
        <div class="row" style=${{justifyContent:'flex-end'}}><button class="btn sm" disabled=${!np.name.trim()}>Add ${np.name.trim()?first({name:np.name.trim()}):'person'}</button></div></form>
      <div class="ob-list">${ppl.map(x=>html`<div key=${x.key} class="ob-item"><span class="dot" style=${{background:cv((d.circles.find(c=>c.id===x.circles[0])||{color:'ink-3'}).color),width:12,height:12}}></span>
        <span style=${{flex:1,minWidth:0}}><b>${x.name}</b> <span class="small muted">${x.types.map(t=>(REL_L[t]||t).toLowerCase()).join(', ')}</span></span>
        <button type="button" class="link small muted" aria-label=${`Remove ${x.name}`} onClick=${()=>set('people',d.people.filter(y=>y!==x))}>✕</button></div>`)}</div>
      <p class="mono-s muted">${ppl.length===0?'Start with someone who comes to mind first':ppl.length<3?`${ppl.length} added`:`${ppl.length} added · add more or continue`}</p><//>`;
  else if(id==='depth')body=html`<${Q} title="How much would you like to describe?" lede="Milieu keeps closeness, warmth, trust and significance separate, because they often don’t move together. Anything you leave blank stays unknown rather than being guessed.">
      <div class="ob-pick">${[['light','Light',`Closeness, warmth, significance and how often you’re in touch. About 20 seconds a person.`],['detailed','Detailed',`Adds trust, reliability, reciprocity, depth and ease, plus how you’re in touch. About a minute a person.`]].map(([k,l,t])=>html`<button key=${k} type="button" aria-pressed=${d.depth===k} onClick=${()=>set('depth',k)}><span class="ob-tick"></span><span><b>${l}</b><br/><span class="small muted">${t}</span></span></button>`)}</div>
      <p class="small muted">You can always go deeper later from each person’s profile.</p><//>`;
  else if(id==='feel'&&p){const A=p.a||{};const sa=(k,v)=>upP(p.key,x=>({...x,a:{...x.a,[k]:v}}));const f=first(p);
    const rows=[['close','Emotional closeness','Distant','Deeply intimate'],['warmth','Warmth and affection','Neutral','Deeply affectionate'],['signif','Personal significance','Peripheral','Fundamental']];
    const extra=[['trust','Trust','Unestablished','Implicit'],['reliable','Reliability','Uncertain','Consistently dependable'],['recip','Reciprocity','One-sided','Mutually invested'],['intimacy','Depth and vulnerability','Surface-level','Deeply open'],['safety','Ease and safety','Guarded','Fully yourself']];
    body=html`<${Q} kicker=${`${pi+1} of ${ppl.length} · how it feels`} title=${p.name}>
      ${rows.map(([k,l,lo,hi])=>html`<${Assess} key=${k} id=${'as-'+k} label=${l} lo=${lo} hi=${hi} value=${A[k]} onChange=${v=>sa(k,v)}/>`)}
      ${d.depth==='detailed'||p.more?extra.map(([k,l,lo,hi])=>html`<${Assess} key=${k} id=${'as-'+k} label=${l} lo=${lo} hi=${hi} value=${A[k]} onChange=${v=>sa(k,v)}/>`)
        :html`<button type="button" class="link small" onClick=${()=>upP(p.key,x=>({...x,more:true}))}>Add trust, reliability, reciprocity and depth for ${f}</button>`}
      <p class="small muted">These can contradict each other. Someone can matter enormously while trust is low right now.</p><//>`}
  else if(id==='rhythm'&&p){const R=p.rh||{};const sr=(k,v)=>upP(p.key,x=>({...x,rh:{...x.rh,[k]:v}}));const f=first(p);
    body=html`<${Q} kicker=${`${pi+1} of ${ppl.length} · how you’re in touch`} title=${p.name}>
      <div class="field"><label>How often are you in contact?</label><${Chips} label="Contact frequency" multi=${false} opts=${FREQ.map(x=>[x[0],x[1]])} v=${R.freq} on=${v=>sr('freq',v)}/></div>
      ${R.freq&&R.freq!=='out'&&html`<div class="field"><label>How much of that is planned time together?</label><${Chips} label="Planned" multi=${false} opts=${PLANNED} v=${R.planned} on=${v=>sr('planned',v)}/><span class="small muted" style=${{marginTop:4}}>Seeing someone at home, work or class is different from choosing to spend time together.</span></div>`}
      <div class="field"><label>Where does ${f} live?</label><${Chips} label="Distance" multi=${false} opts=${DIST.map(x=>[x[0],x[1]])} v=${R.distance} on=${v=>sr('distance',v)}/></div>
      ${d.depth==='detailed'&&html`<div class="field"><label>Mostly in person, or through messages and calls?</label><${Chips} label="Mode" multi=${false} opts=${MODE} v=${R.mode} on=${v=>sr('mode',v)}/></div>`}<//>`}
  else if(id==='moment-circles')body=html`<div class="ob-moment"><div class="mono-s">Your circles</div><h1 class="disp ob-h">${list(d.circles.map(c=>c.name))}.</h1><p class="serif ob-lede">These are territories, not ranks. Nobody’s closeness depends on which circle they’re in.</p></div>`;
  else if(id==='moment-people'){const o=observations(build(d)).slice(0,2);body=html`<div class="ob-moment"><div class="mono-s">Taking shape</div><h1 class="disp ob-h">Your world, so far.</h1>${o.map(x=>html`<p key=${x.k} class="serif ob-lede">${x.text}</p>`)}</div>`}
  else if(id==='links'){const [a,b]=pair;const ex=a&&b&&d.links.find(l=>(l.a===a&&l.b===b)||(l.a===b&&l.b===a));const name=k=>first(d.people.find(x=>x.key===k)||{name:''});
    const setL=v=>setD(o=>{const rest=o.links.filter(l=>!((l.a===a&&l.b===b)||(l.a===b&&l.b===a)));return {...o,links:[...rest,{a,b,...v}]}});
    body=html`<${Q} title="Who knows whom?" lede="Choose two people, then say how they know each other. Only map the ones that matter; nobody needs every pair, and being in the same circle doesn’t mean people are close.">
      <div class="row">${ppl.map(x=>html`<button key=${x.key} type="button" class="chip" aria-pressed=${pair.includes(x.key)} onClick=${()=>setPair(pr=>pr.includes(x.key)?pr.filter(k=>k!==x.key):pr.length>=2?[pr[1],x.key]:[...pr,x.key])}>${x.name}</button>`)}</div>
      ${a&&b?html`<div class="ob-add"><b class="disp-m" style=${{fontSize:20}}>${name(a)} & ${name(b)}</b><${ConnFields} value=${ex||{}} onChange=${setL}/>
          <div class="row" style=${{justifyContent:'space-between'}}>${ex?html`<button type="button" class="link small muted" onClick=${()=>{setD(o=>({...o,links:o.links.filter(l=>l!==ex)}));setPair([])}}>Remove</button>`:html`<span></span>`}<button type="button" class="btn sm" onClick=${()=>{if(!ex)setL({s:'unknown'});setPair([])}}>Done</button></div></div>`
        :html`<p class="small muted">${a?`Now choose someone ${name(a)} knows.`:'Tap the first person.'}</p>`}
      ${d.links.length>0&&html`<div class="ob-list">${d.links.map((l,i)=>html`<button key=${i} type="button" class="ob-item" style=${{background:'none',borderLeft:0,borderRight:0,borderTop:0,textAlign:'left',cursor:'pointer'}} onClick=${()=>setPair([l.a,l.b])}>
        <span style=${{flex:1}}><b>${name(l.a)} & ${name(l.b)}</b> <span class="small muted">${[(CONN_S.find(c=>c[0]===l.s)||[])[1],l.type,l.mode==='viame'?'mostly through you':null].filter(Boolean).join(' · ').toLowerCase()}</span></span><span class="mono-s muted">Edit</span></button>`)}</div>`}<//>`}
  else if(id==='intents')body=html`<${Q} title="What do you want for each relationship?" lede="Where a relationship is now and what you want from it are different questions. Choose any intentions; boundaries and distance are respected everywhere in Milieu.">
      ${ppl.map(x=>html`<details key=${x.key} class="ob-person" open=${ppl.length<=3}>
        <summary><b>${x.name}</b><span class="small muted">${[x.season,...x.intents.map(t=>(TRAJ.find(q=>q[0]===t)||[])[1])].filter(Boolean).join(' · ')||'Not set'}</span></summary>
        <div class="field"><label>Right now it feels</label><${Chips} label="Current trajectory" multi=${false} opts=${Object.keys(SEASONS).map(k=>[k,k])} v=${x.season} on=${v=>upP(x.key,y=>({...y,season:v}))}/></div>
        <div class="field"><label>You’d like to</label><${Chips} label="Intentions" opts=${TRAJ.map(t=>[t[0],t[1]])} v=${x.intents} on=${v=>upP(x.key,y=>({...y,intents:v}))}/></div>
        <div class="field"><label>How often would you like to be in touch?</label><${Chips} label="Desired frequency" multi=${false} opts=${FREQ.filter(f=>f[0]!=='out').map(f=>[f[0],f[1]])} v=${x.rh&&x.rh.desired} on=${v=>upP(x.key,y=>({...y,rh:{...y.rh,desired:v}}))}/></div>
      </details>`)}<//>`;
  else if(id==='capacity')body=html`<${Q} title="And your rhythm overall?" lede=${L.energy?`From what you said about your energy, Milieu suggests ${(CAPS.find(c=>c[0]===ENERGY_CAP[L.energy])||[])[1]}. Change it now or any time.`:'This shapes how many suggestions you see and what kind.'}>
      <div class="ob-pick">${CAPS.map(([k,l,t])=>html`<button key=${k} type="button" aria-pressed=${(d.capacity||'cultivation')===k} onClick=${()=>set('capacity',k)}><span class="ob-tick"></span><span><b>${l}</b><br/><span class="small muted">${t}</span></span></button>`)}</div><//>`;
  else if(id==='reveal'){const st=build(d);const o=observations(st).slice(0,5);
    return html`<div class="ob-reveal"><div class="ob-reveal-map"><${Preview} d=${d} big=${true}/></div>
      <div class="ob-reveal-text"><div class="mono-s" style=${{color:'#9A9381'}}>Your Atlas</div>
        <h1 class="disp ob-h">This is your world${d.me.trim()?`, ${d.me.trim()}`:''}.</h1>
        ${o.length?o.map((x,i)=>html`<p key=${x.k} class="serif ob-obs" style=${{animationDelay:`${.6+i*.5}s`}}>${x.text}</p>`):html`<p class="serif ob-obs">${ppl.length} ${ppl.length===1?'person':'people'}, and room for more. Milieu will learn the shape of things as you log time together.</p>`}
        <p class="small ob-obs" style=${{color:'#9A9381',animationDelay:`${.6+o.length*.5}s`}}>Everything here is a starting portrait. People drift inward and outward as you check in, and you can move anyone by hand.</p>
        <div class="row" style=${{marginTop:8}}><button class="btn ob-enter" onClick=${finish}>Enter Milieu</button><button class="btn quiet ob-back" onClick=${back}>Back</button></div></div></div>`}
  else body=html`<p class="empty">Nothing to show here.</p>`;

  const phaseProgress=(ph+((screens.filter(s=>s[0]===ph).findIndex(s=>s===cur)+1)/Math.max(1,screens.filter(s=>s[0]===ph).length)))/PHASES.length;
  return html`<div class=${'ob'+(moment?' ob-is-moment':'')}>
    ${moment&&html`<div class="ob-stage"><${Preview} d=${d}/></div>`}
    <div class="ob-panel">
      <header class="ob-top">
        <div class="ob-prog" aria-label=${`Step ${ph+1} of ${PHASES.length}: ${PHASES[ph]}`}>
          <div class="ob-segs">${PHASES.map((t,i)=>html`<span key=${t} class=${i<ph?'done':i===ph?'on':''}><i style=${i===ph?{width:`${Math.round((phaseProgress*PHASES.length-ph)*100)}%`}:null}></i></span>`)}</div>
          <div class="mono-s"><b>${PHASES[ph]}</b> <span class="muted">· ${ph+1} of ${PHASES.length}</span></div></div>
        ${id!=='intro'&&html`<button type="button" class="link small muted" onClick=${()=>setPaused(true)}>Finish later</button>`}
      </header>
      <div class="ob-body" ref=${bodyRef}>${body}</div>
      <footer class="ob-foot">
        ${idx>0?html`<button class="btn quiet" onClick=${back}>Back</button>`:html`<button class="link small muted" onClick=${()=>{clearDraft();onDone({...seed(),v:4,onboarded:true,sample:true})}}>Explore sample people</button>`}
        <div class="row" style=${{gap:6,flexWrap:'nowrap'}}>${skippable&&html`<button class="btn quiet" onClick=${next}>Skip</button>`}
          <button class="btn" disabled=${!canGo} onClick=${next}>${id==='intro'?'Begin':id==='feel'||id==='rhythm'?(idx+1<screens.length&&screens[idx+1][1]===id||screens[idx+1]&&screens[idx+1][1]==='rhythm'?'Next':'Next'):id==='capacity'?'See my Atlas':'Continue'}</button></div>
      </footer>
    </div></div>`;
}
export {Onboarding};
