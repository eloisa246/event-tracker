import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {ago,cap,first,fmt} from '../lib/helpers.js';
import {alignText,confWord,desireText,investText,momWord,stageSuggest} from '../lib/intelligence.js';
import {DIMS,SEASONS,STAGES,TRAJ,TRAJ_L,TYPES,cv,onC,REL_TYPES,REL_L,FAMILY_T,FREQ,FREQ_L,FREQ_N,PLANNED,MODE,DIST,DIST_L} from '../lib/vocab.js';
import {Chips,Assess} from '../ui/fields.js';
import {Glyph,Spark,Track,circleColor} from '../ui/atoms.js';

function Profile({ui,p}){
  const {s,ST}=ui;const st=ST[p.id];const [tab,setTab]=useState('overview');const col=circleColor(s,p);const sug=stageSuggest(p,st);
  const set=fn=>ui.upd(n=>{fn(n.people.find(x=>x.id===p.id),n)});
  return html`<div class="page" style=${{gap:24}}>
    <button class="link small" style=${{alignSelf:'flex-start'}} onClick=${()=>history.length>1?history.back():ui.go('people')}>← Back</button>
    <header class="phead" style=${{background:cv(col),color:onC(col)}}>
      <${Glyph} p=${p} size=${148} color=${'transparent'} ink=${onC(col)} on=${onC(col)}/>
      <div style=${{display:'flex',flexDirection:'column',gap:10,minWidth:0}}>
        <div class="mono" style=${{opacity:.8}}>${p.pron}${p.rel?' · '+p.rel:''} · ${p.city}</div>
        <h1 class="disp">${p.name}</h1>
        <div class="row">${[...(p.types||[]).map(t=>REL_L[t]||t),p.season].map(t=>html`<span key=${t} class="tag" style=${{borderColor:'currentColor'}}>${t}</span>`)}</div>
        <div class="row" style=${{marginTop:4}}><button class="btn sm" style=${{background:onC(col),color:cv(col),borderColor:onC(col)}} onClick=${()=>ui.log({people:[p.id]},'quick')}>Log</button>
          <button class="btn sm" style=${{background:onC(col),color:cv(col),borderColor:onC(col)}} onClick=${()=>ui.log({people:[p.id]},'checkin')}>Check in</button>
          <button class="btn sm ghost" style=${{borderColor:onC(col),color:onC(col)}} onClick=${()=>ui.plan({people:[p.id],title:`Something with ${first(p)}`})}>Plan</button></div>
      </div>
    </header>
    ${sug&&html`<div class="banner"><div style=${{flex:1,minWidth:200}}><b>Suggested stage: ${sug.to}.</b> <span>${sug.why}</span></div>
      <button class="btn sm" onClick=${()=>{set((x,n)=>{x.stage=sug.to;n.changes.unshift({date:n.today,text:`${first(x)} moved to ${sug.to}.`})});ui.setToast(`${first(p)} is now ${sug.to}.`)}}>Accept</button>
      <button class="btn sm ghost" onClick=${()=>set(x=>{x.stageDismissed[sug.to]=1})}>Not yet</button></div>`}
    <div class="tabs" role="tablist">${[['overview','Overview'],['read','The read'],['archive','Archive'],['history','History'],['details','Details']].map(([k,l])=>html`<button key=${k} role="tab" aria-selected=${tab===k} onClick=${()=>setTab(k)}>${l}</button>`)}</div>
    ${tab==='overview'&&html`<${Overview} ui=${{...ui,setTab}} p=${p} st=${st} set=${set}/>`}
    ${tab==='read'&&html`<${Read} ui=${ui} p=${p} st=${st} set=${set}/>`}
    ${tab==='archive'&&html`<${Archive} p=${p} set=${set}/>`}
    ${tab==='history'&&html`<${History} ui=${ui} p=${p} st=${st}/>`}
    ${tab==='details'&&html`<${Details} ui=${ui} p=${p} set=${set}/>`}
  </div>`;
}
function rhythmNote(p){const r=p.rhythm||{},f=first(p),c=typeof p.close==='number'?p.close:null;
  if(['live','daily','several'].includes(r.freq)&&['passing','none'].includes(r.planned))return `You see ${f} often, but little of it is planned. Frequency and closeness are different things.`;
  if(['far','abroad'].includes(r.distance)&&c!=null&&c>=.7)return `${f} is far away and still one of the people closest to you.`;
  if(r.desired&&r.freq&&FREQ_N[r.desired]>FREQ_N[r.freq])return `You’d like to be in touch ${FREQ_L[r.desired].toLowerCase()}; lately it’s ${FREQ_L[r.freq].toLowerCase()}.`;
  if(r.freq==='out')return `You’re out of touch right now. That can be a pause, not an ending.`;
  return ''}
function Overview({ui,p,st,set}){
  const f=first(p);
  const missing=[!p.bday&&'birthday',!p.interests.length&&'what they love',!(p.rhythm&&p.rhythm.freq)&&'how often you’re in touch',DIMS.filter(d=>p.dims[d.k]==null).length>4&&'a fuller read'].filter(Boolean);
  return html`<div style=${{display:'flex',flexDirection:'column',gap:26}}>
    ${missing.length>0&&html`<div class="gentle"><span>Not known yet: ${missing.join(', ')}. Add these whenever they come to mind.</span><button class="btn sm quiet" onClick=${()=>ui.setTab&&ui.setTab('details')}>Add details</button></div>`}
    <div class="four">
      <div><div class="mono-s muted">Desire · yours</div><h3>${p.desire>.72?'Growing':p.desire>.45?'Open':'Content'}</h3><${Track} v=${p.desire} onSet=${v=>set(x=>{x.desire=v})}/><p class="small">${desireText(p)} <span class="muted">Tap the line to adjust.</span></p></div>
      <div><div class="mono-s muted">Investment · both of you</div><h3>${st.inits.length<2?'Unclear':st.share>.68?'Mostly you':st.share<.32?`Mostly ${f}`:'Shared'}</h3>
        <div class="inits" aria-label="Who started recent plans, newest first">${st.inits.map(i=>html`<i key=${i.id} class=${i.init==='me'?'me':i.init==='mutual'?'mu':''} title=${`${fmt(i.date)}: ${i.init==='me'?'you':i.init==='mutual'?'both':f}`}></i>`)}<span class="mono-s muted" style=${{marginLeft:6}}>● you ○ ${f} ◐ both</span></div>
        <p class="small">${investText(p,st)}</p></div>
      <div><div class="mono-s muted">Alignment</div><h3>${!st.alignOk?'Too early':st.align>.78?'In step':st.align>.55?'Near':'Worth watching'}</h3>${st.alignOk&&html`
        <div class="track"><div class="ln"></div><div class="band" style=${{left:`${Math.min(p.desire,st.theirs)*100}%`,width:`${Math.abs(p.desire-st.theirs)*100}%`,background:'var(--amber)',opacity:.6}}></div>
          <div class="mk" style=${{left:`${p.desire*100}%`,background:'var(--ink)'}} title="What you want"></div><div class="mk" style=${{left:`${st.theirs*100}%`,background:'var(--bg)'}} title="What they seem to put in"></div></div>
        `}<p class="small">${alignText(p,st)}</p>${st.alignOk&&html`<p class="mono-s muted">● your desire ○ what you’ve observed from them</p>`}</div>
      <div><div class="mono-s muted">Opportunity</div><h3>${st.opp>.7?'Natural':st.opp>.45?'Possible':'Takes effort'}</h3>
        <div class="small" style=${{display:'flex',flexDirection:'column',gap:3}}>${st.factors.map((x,i)=>html`<span key=${i}>${x[1]>0?'＋':'·'} ${x[0]}</span>`)}</div></div>
    </div>
    <p class="small muted" style=${{maxWidth:'70ch'}}>These four readings come from your own logs and check-ins. Milieu can describe patterns; it can’t know how ${f} feels. Confidence: <b>${confWord(st.conf).toLowerCase()}</b>, from ${st.checks} check-in${st.checks===1?'':'s'}${st.n?` across ${st.n} logged moments`:''}.</p>
    <section><div class="sec-h"><h2>What you want for it</h2><span class="mono-s muted">Choose any</span></div>
      <${Chips} label="Intentions" opts=${TRAJ.map(t=>[t[0],t[1]])} v=${p.intents||[p.traj]} on=${v=>{set(x=>{x.intents=v;x.traj=v[0]||'natural'});ui.setToast(v.some(t=>['boundaries','distance'].includes(t))?`Milieu won’t suggest contact with ${f}.`:`Suggestions for ${f} will follow this.`)}}/></section>
    <section><div class="sec-h"><h2>How you’re in touch</h2>${rhythmNote(p)&&html`<span class="mono-s muted">Noticed</span>`}</div>
      ${rhythmNote(p)&&html`<p class="serif" style=${{fontSize:19,lineHeight:1.3,marginBottom:12,maxWidth:'46ch'}}>${rhythmNote(p)}</p>`}
      <div class="facts">${[['freq','Actual contact',FREQ],['desired','Contact you’d like',FREQ],['planned','Planned or in passing',PLANNED],['mode','In person or digital',MODE],['distance','Where they live',DIST]].map(([k,l,o])=>html`<div class="field" key=${k}><label for=${'rh-'+k}>${l}</label><select id=${'rh-'+k} value=${(p.rhythm||{})[k]||''} onChange=${e=>{const v=e.target.value||null;set(x=>{x.rhythm={...(x.rhythm||{}),[k]:v}})}}><option value="">Not noted</option>${o.map(x=>html`<option key=${x[0]} value=${x[0]}>${x[1]}</option>`)}</select></div>`)}</div></section>
    <div class="facts">
      <div class="field"><label for="stage">Stage</label><select id="stage" value=${p.stage} onChange=${e=>set(x=>{x.stage=e.target.value})}>${STAGES.map(t=>html`<option key=${t}>${t}</option>`)}</select></div>
      <div class="field"><label for="season">Current trajectory</label><select id="season" value=${p.season} onChange=${e=>set(x=>{x.season=e.target.value})}>${Object.keys(SEASONS).map(t=>html`<option key=${t}>${t}</option>`)}</select><span class="small muted" style=${{marginTop:4}}>${SEASONS[p.season]}</span></div>

      <div class="field"><label>Last time</label><div>${st.last?`${st.last.what}, ${ago(st.since)}`:'Nothing logged'}</div><span class="small muted">${st.last?(st.last.init==='me'?'You reached out':st.last.init==='them'?`${f} reached out`:st.last.init==='mutual'?'Mutual':'In passing'):''}</span></div>
      <div class="field"><label>Rhythm</label><div class="num">${st.freq<.4?'Less than monthly':st.freq<1.5?'About monthly':st.freq<3.5?'A few times a month':'Weekly or more'}</div><span class="small muted">Momentum ${momWord(st.mom).toLowerCase()}</span></div>
      <div class="field"><label>Where it lives</label><div class="stack" style=${{height:12,marginTop:4}}><div style=${{width:`${st.ownShare*100}%`,background:'var(--ink)'}}></div><div style=${{flex:1,background:'var(--sunk)'}}></div></div>
        <span class="small muted" style=${{marginTop:4}}>${Math.round(st.ownShare*100)}% of time together happens away from where you usually cross paths</span></div>
    </div>
  </div>`;
}
function Read({p,st,set}){
  const group=src=>DIMS.filter(d=>d.src===src);
  const row=d=>html`<div class="dimrow" key=${d.k}><div><div style=${{fontWeight:600,fontSize:14}}>${d.l}</div><div class="small muted" style=${{lineHeight:1.3}}>${d.d}</div></div>
    <div><${Track} v=${p.dims[d.k]} conf=${st.conf} onSet=${v=>set(x=>{x.dims[d.k]=v;x.manual[d.k]=true;(x.hist[d.k]=x.hist[d.k]||[]).push(v)})}/>
      ${p.dims[d.k]==null?html`<div class="mono-s muted">Not enough yet</div>`:p.manual[d.k]?html`<button class="link mono-s" onClick=${()=>set(x=>{delete x.manual[d.k]})}>Set by you · let check-ins update it</button>`:null}</div>
    <${Spark} vals=${p.hist[d.k]}/></div>`;
  return html`<div class="pcols">
    <div><div class="sec-h"><h2>How it feels to you</h2><span class="mono-s muted">Subjective</span></div>${group('felt').map(row)}
      <div class="sec-h" style=${{marginTop:26}}><h2>What you’ve seen</h2><span class="mono-s muted">Behaviour</span></div>${group('observed').map(row)}
      <div class="dimrow"><div><div style=${{fontWeight:600,fontSize:14}}>Momentum</div><div class="small muted">Direction and pace, computed</div></div><div><${Track} v=${(st.mom+1)/2} conf=${st.conf}/></div><span class="mono-s">${momWord(st.mom)}</span></div>
    </div>
    <aside style=${{display:'flex',flexDirection:'column',gap:14}}>
      <div class="sec-h"><h2>Signature</h2></div>
      <div style=${{display:'flex',justifyContent:'center'}}><${Glyph} p=${p} size=${220} color=${'var(--sunk)'} on=${'var(--ink-3)'}/></div>
      <p class="small">Eight rays, one per quality, read clockwise from Warmth at the top. A dot means unknown. Inner rings count the stage. The dashed ring marks where you’d like this to go.</p>
      <p class="small muted">The grey band around each marker shows uncertainty, which narrows as you log more. Tap any line to set a value yourself; Milieu will keep your setting. Illustrative scoring, not a validated assessment.</p>
    </aside></div>`;
}
const ARCH=[['memories','Shared memories'],['taught','Things they’ve taught you'],['jokes','Running jokes'],['recs','Recommendations'],['wants','Things they want to do'],['gifts','Gift ideas'],['details','Little details']];
function Archive({p,set}){
  const [draft,setDraft]=useState({});const [tag,setTag]=useState('');
  return html`<div style=${{display:'flex',flexDirection:'column',gap:26}}>
    <div><div class="mono-s muted">How you met · ${fmt(p.met.when,{month:'long',year:'numeric'})}</div><p class="serif" style=${{fontSize:28,lineHeight:1.2,maxWidth:'32ch',marginTop:6}}>${p.met.how}.</p></div>
    <div style=${{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))',gap:'26px 30px'}}>
    ${ARCH.map(([k,l])=>{const items=p.archive[k];return html`<section key=${k}><div class="sec-h"><h2>${l}</h2><span class="mono-s muted num">${items.length}</span></div>
      ${items.length?html`<ul style=${{margin:0,padding:0,listStyle:'none',display:'flex',flexDirection:'column',gap:8}}>${items.map((it,i)=>html`<li key=${i} style=${{display:'grid',gridTemplateColumns:'1fr auto',gap:8}}>
        <span>${k==='memories'?html`<span class="mono-s muted">${fmt(it.d,{month:'short',year:'numeric'})} </span>${it.t}`:k==='wants'?html`${cap(it.t)}${it.tag?html` <span class="tag">${it.tag}</span>`:''}`:it}</span>
        <button class="link small muted" aria-label="Remove" onClick=${()=>set(x=>{x.archive[k].splice(i,1)})}>✕</button></li>`)}</ul>`:html`<p class="empty">Nothing yet.</p>`}
      <form class="row" style=${{marginTop:10,flexWrap:'nowrap'}} onSubmit=${e=>{e.preventDefault();const v=(draft[k]||'').trim();if(!v)return;set((x,n)=>{if(k==='memories')x.archive.memories.unshift({d:n.today,t:v});else if(k==='wants')x.archive.wants.push({t:v.replace(/^to /,''),tag:tag.trim().toLowerCase()});else x.archive[k].push(v)});setDraft({...draft,[k]:''});setTag('')}}>
        <input id=${'arch-'+k} type="text" placeholder=${k==='wants'?'e.g. see the Kiarostami series':'Add…'} value=${draft[k]||''} onChange=${e=>setDraft({...draft,[k]:e.target.value})}/>
        ${k==='wants'&&html`<input id="arch-tag" type="text" placeholder="interest" value=${tag} onChange=${e=>setTag(e.target.value)} style=${{width:90}} aria-label="Related interest"/>`}
        <button class="btn sm quiet">Add</button></form></section>`})}
    </div>
    <p class="small muted">Wishes with an interest attached feed your Possibilities.</p>
  </div>`;
}
function History({ui,p,st}){
  return html`<div class="rows">${st.ix.length?st.ix.map(i=>{const f=i.feel&&i.feel[p.id];return html`<div class="rowi" key=${i.id} style=${{gridTemplateColumns:'64px 1fr auto'}}>
    <span class="mono-s num">${fmt(i.date,{day:'numeric',month:'short',year:'2-digit'})}</span>
    <div style=${{minWidth:0}}><div class="t" style=${{fontWeight:500}}>${i.what}</div><div class="s">${i.kind} · ${i.fmt==='group'?'group':'one-on-one'} · ${i.init==='me'?'you started it':i.init==='them'?`${first(p)} started it`:i.init==='mutual'?'mutual':'in passing'}${f?` · ${f.energy>0?'energised':f.energy<0?'drained':'neutral'}, ease ${f.ease}/5`:''}</div>${i.note&&html`<div class="small" style=${{marginTop:3}}>${i.note}</div>`}</div>
    <span class="tag">${i.level==='quick'?'log':i.level==='reflect'?'reflection':'check-in'}</span></div>`}):html`<p class="empty">Nothing logged yet. <button class="link" onClick=${()=>ui.log({people:[p.id]})}>Log the first moment</button></p>`}</div>`;
}
function Details({ui,p,set}){
  const {s}=ui;const [d,setD]=useState(()=>structuredClone(p));const [confirm,setConfirm]=useState(false);
  const F=(k,l,type='text')=>html`<div class="field"><label for=${'d-'+k}>${l}</label><input id=${'d-'+k} type=${type} value=${k.includes('.')?d[k.split('.')[0]][k.split('.')[1]]:d[k]} onChange=${e=>{const v=e.target.value;setD(o=>{const n={...o};if(k.includes('.')){const [a,b]=k.split('.');n[a]={...n[a],[b]:v}}else n[k]=v;return n})}}/></div>`;
  return html`<form style=${{display:'flex',flexDirection:'column',gap:22}} onSubmit=${e=>{e.preventDefault();set(x=>{Object.assign(x,{...d,interests:typeof d.interests==='string'?d.interests.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean):d.interests,close:+d.close,signif:+d.signif,type:(d.types||[]).some(t=>FAMILY_T.has(t))?'family':'friend'});if(+d.close!==p.close)x.manual.close=true});ui.setToast('Saved.')}}>
    <div class="form">${F('name','Name')}${F('pron','Pronouns')}

      ${F('rel','Role (optional, e.g. Sister, Advisor)')}${F('city','City')}${F('contact.phone','Phone','tel')}${F('contact.email','Email','email')}
      <div class="field"><label for="d-bday">Birthday (MM-DD)</label><input id="d-bday" type="text" placeholder="03-14" value=${d.bday} onChange=${e=>setD({...d,bday:e.target.value})}/></div>
      ${F('met.how','How you met')}${F('met.when','When you met','date')}
      <div class="field"><label for="d-int">Interests, comma separated</label><input id="d-int" type="text" value=${Array.isArray(d.interests)?d.interests.join(', '):d.interests} onChange=${e=>setD({...d,interests:e.target.value})}/></div>
    </div>
    <div class="field"><label>Relationship · any that fit</label><${Chips} label="Relationship types" opts=${[...REL_TYPES,...(d.types||[]).filter(t=>!REL_L[t]).map(t=>[t,t])]} v=${d.types||[]} on=${v=>setD({...d,types:v})}/>
      <form class="row" style=${{marginTop:8,flexWrap:'nowrap'}} onSubmit=${e=>{e.preventDefault();const t=e.target.elements.ct.value.trim();if(t){setD({...d,types:[...(d.types||[]),t]});e.target.reset()}}}><input name="ct" id="d-ct" type="text" placeholder="Your own, e.g. Godparent"/><button class="btn sm quiet">Add</button></form></div>
    <div class="field"><label>Circles <span class="muted">· optional, any number</span></label><div class="row">${s.circles.map(c=>html`<button type="button" key=${c.id} class="chip sm" aria-pressed=${d.circles.includes(c.id)} onClick=${()=>setD({...d,circles:d.circles.includes(c.id)?d.circles.filter(x=>x!==c.id):[...d.circles,c.id]})}><span class="dot" style=${{background:cv(c.color)}}></span>${c.name}</button>`)}</div></div>
    <div class="form"><div class="field"><label for="d-close">How close you feel</label><input id="d-close" type="range" min="0.05" max="1" step="0.01" value=${d.close} onChange=${e=>setD({...d,close:e.target.value})}/><span class="small muted">Sets distance from the centre of your Atlas</span></div>
      <div class="field"><label for="d-sig">Significance in your life right now</label><input id="d-sig" type="range" min="0" max="1" step="0.01" value=${d.signif} onChange=${e=>setD({...d,signif:e.target.value})}/><span class="small muted">Sets circle size. Says nothing about their worth.</span></div></div>
    <div class="field"><label for="d-notes">Notes</label><textarea id="d-notes" value=${d.notes} onChange=${e=>setD({...d,notes:e.target.value})}></textarea></div>
    <div class="row" style=${{justifyContent:'space-between'}}><button class="btn">Save changes</button>
      ${confirm?html`<div class="row"><span class="small">Remove ${first(p)} and their history? This can’t be undone.</span><button type="button" class="btn sm" style=${{background:'var(--ox)',borderColor:'var(--ox)',color:'var(--on-deep)'}} onClick=${()=>{ui.upd(n=>{n.people=n.people.filter(x=>x.id!==p.id);n.connections=n.connections.filter(c=>c[0]!==p.id&&c[1]!==p.id);n.ix.forEach(i=>i.people=i.people.filter(x=>x!==p.id));n.ix=n.ix.filter(i=>i.people.length);delete n.pins[p.id]});ui.go('people');ui.setToast('Removed.')}}>Remove</button><button type="button" class="btn sm quiet" onClick=${()=>setConfirm(false)}>Keep</button></div>`
      :html`<button type="button" class="link small muted" onClick=${()=>setConfirm(true)}>Remove from Milieu</button>`}</div>
  </form>`;
}


export {Profile,Overview,Read,ARCH,Archive,History,Details};
