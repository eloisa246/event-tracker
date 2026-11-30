import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {observations} from '../lib/observe.js';
import {addDays,cap,diff,first,fmt,list,nextBday,relDay,words} from '../lib/helpers.js';
import {KIND} from '../lib/intelligence.js';
import {CAPS,cv} from '../lib/vocab.js';
import {circleColor} from '../ui/atoms.js';

function briefing(s,ST){
  if(s.ix.filter(i=>i.date<=s.today).length<4){const o=observations(s);if(o.length)return o.slice(0,2).map(x=>x.text).join(' ')}
  if(s.ix.filter(i=>i.date<=s.today).length<4)return `Your Atlas holds ${s.people.length} ${s.people.length===1?'person':'people'} across ${s.circles.length} circle${s.circles.length===1?'':'s'}. Log a moment or two after time with people and Milieu will start to notice patterns. Nothing is expected of you today.`;
  const T=s.today,recent=s.people.filter(p=>diff(T,p.met.when)<=100);
  const byC={};recent.forEach(p=>(p.circles.length?p.circles:['_']).forEach(c=>byC[c]=(byC[c]||0)+1));
  const topC=Object.entries(byC).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([c])=>c==='_'?'chance meetings':(s.circles.find(x=>x.id===c)||{}).name);
  const outside=recent.filter(p=>p.context==='mixed');
  const ix30=s.ix.filter(i=>diff(T,i.date)<=30&&i.date<=T&&i.kind==='intentional');
  let newE=0,oldE=0;ix30.forEach(i=>i.people.forEach(id=>{const p=s.people.find(x=>x.id===id);if(!p)return;diff(T,p.met.when)<=100?newE++:oldE++}));
  const quiet=s.people.filter(p=>p.close>=.6&&ST[p.id].since!=null&&ST[p.id].since>=28);
  const a=`Your world is widening through ${list(topC)}.`;
  const b=outside.length?` ${cap(words(outside.length))} newer friendship${outside.length>1?'s have':' has'} begun to exist outside where ${outside.length>1?'they':'it'} started.`:'';
  const c=newE>oldE*1.4?` Most of your plans this month went to new connections, while ${quiet.length?`${list(quiet.map(first))} ${quiet.length>1?'are':'is'} in a quieter stretch`:'older friendships held steady'}.`:` Your time has been spread evenly between new and long-standing friendships.`;
  return a+b+c;
}
function MonthDial({s}){
  const T=s.today,R=88;const items=s.ix.filter(i=>diff(T,i.date)<=30&&i.date<=T);
  const col=id=>{const p=s.people.find(x=>x.id===id);return p?cv(circleColor(s,p)):'var(--ink)'};
  return html`<svg viewBox="-120 -128 240 248" style=${{width:'100%',maxWidth:260,justifySelf:'center'}} role="img" aria-label=${`${items.length} interactions in the last 30 days, arranged by day`}>
    <defs><filter id="blot" x="-60%" y="-60%" width="220%" height="220%"><feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/><feGaussianBlur in="d" stdDeviation="1.4"/></filter><filter id="grain" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.5 -0.75"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>
    ${Array.from({length:30},(_,d)=>{const a=-Math.PI/2+d/30*Math.PI*2;const L=d%7===0?10:5;return html`<line key=${d} x1=${Math.cos(a)*(R+6)} y1=${Math.sin(a)*(R+6)} x2=${Math.cos(a)*(R+6+L)} y2=${Math.sin(a)*(R+6+L)} stroke="#15140F" stroke-width="1"/>`})}
    ${items.map((i,k)=>{const d=diff(T,i.date),a=-Math.PI/2+d/30*Math.PI*2;return i.people.map((id,j)=>{const rr=R-10-j*11;return html`<circle key=${i.id+id} cx=${Math.cos(a)*rr} cy=${Math.sin(a)*rr} r=${i.kind==='intentional'?7:4.5} style=${{fill:col(id),opacity:i.kind==='intentional'?.85:.4}} filter="url(#blot)"/>`})})}
    <circle r="36" fill="#F8F4EC" opacity=".7" filter="url(#blot)"/>
    <text y="-3" text-anchor="middle" fill="#15140F" style=${{font:'400 30px var(--serif)',fontStretch:'125%'}}>${items.length}</text>
    <text y="16" text-anchor="middle" fill="#15140F" style=${{font:'italic 12px var(--serif)'}}>moments</text>
    <text x="0" y=${-R-14} text-anchor="middle" style=${{font:'italic 12px var(--serif)'}} fill="#15140F">today</text>
  </svg>`;
}
function RecItem({r,ui}){
  const [open,setOpen]=useState(false);const p=ui.byId[r.pid];const k=KIND[r.kind]||['Note','ink'];
  return html`<div class="rec">
    <div class="row" style=${{justifyContent:'space-between'}}><span class="kind mono-s"><span class="dot" style=${{background:cv(k[1])}}></span>${k[0]}</span>
      ${p&&html`<button class="link small" onClick=${()=>ui.go('person',p.id)}>${p.name}</button>`}</div>
    <div class="t">${r.title}</div><div class="b">${r.body}</div>
    ${open&&html`<div class="why">${r.why.map((w,i)=>html`<span key=${i}>${w}</span>`)}<span class="mono-s" style=${{marginTop:4}}>Mode: ${CAPS.find(c=>c[0]===ui.s.capacity)[1]}</span></div>`}
    <div class="row">
      <button class="btn sm" onClick=${()=>ui.actOn(r)}>${r.label}</button>
      <button class="btn sm quiet" onClick=${()=>setOpen(!open)} aria-expanded=${open}>${open?'Hide reasoning':'Why this?'}</button>
      <button class="btn sm quiet" onClick=${()=>{ui.upd(n=>{n.recs.snoozed[r.id]=addDays(n.today,7)});ui.setToast('Snoozed for a week.')}}>Later</button>
      <button class="btn sm quiet" onClick=${()=>ui.setSheet({t:'why',r})}>Not right</button>
    </div></div>`;
}
function Today({ui}){
  const {s,ST,byId,recs}=ui,T=s.today;
  const [all,setAll]=useState(false);
  const limit=s.capacity==='solitude'?1:s.capacity==='restoration'?2:3;
  const shown=all?recs:recs.slice(0,limit);
  const upcoming=useMemo(()=>{const pl=s.plans.filter(p=>p.date>=T&&diff(p.date,T)<=21&&p.type!=='follow-up').map(p=>({...p,k:'plan'}));
    const bd=s.people.map(p=>({p,d:nextBday(p,T)})).filter(x=>x.d!=null&&x.d<=21).map(x=>({id:'bd'+x.p.id,date:addDays(T,x.d),title:`${first(x.p)}’s birthday`,type:'birthday',people:[x.p.id]}));
    return [...pl,...bd].sort((a,b)=>a.date<b.date?-1:1).slice(0,5)},[s]);
  const pending=s.plans.filter(p=>p.date<T&&p.type==='plan'&&!p.done&&!p.skipped);
  const follow=s.plans.filter(p=>p.type==='follow-up'&&!p.done&&diff(p.date,T)<=7);
  const recent=[...s.ix].filter(i=>i.date<=T).sort((a,b)=>a.date<b.date?1:-1).slice(0,5);
  return html`<div class="page">
    <div class="datehead"><div><div class="mono muted">${fmt(T,{weekday:'long'})} · Week ${Math.ceil((diff(T,T.slice(0,4)+'-01-01')+1)/7)}</div><h1 class="disp">${fmt(T,{day:'numeric',month:'long'})}</h1></div>
      <button class="btn ghost" onClick=${()=>ui.go('atlas')}>Open your Atlas →</button></div>
    <section class="hero" aria-label="What’s happening">
      <div style=${{display:'flex',flexDirection:'column',gap:14}}><div class="mono">What’s happening</div><p class="brief">${briefing(s,ST)}</p>
        <div class="mono-s">${s.people.length} people · ${s.circles.length} circles · ${s.ix.filter(i=>diff(T,i.date)<=30&&i.date<=T).length} moments this month</div></div>
      <${MonthDial} s=${s}/>
    </section>
    <div class="grid3">
      <section><div class="sec-h"><h2>Worth your attention</h2><span class="mono-s muted">${recs.length?`${Math.min(limit,recs.length)} of ${recs.length}`:''}</span></div>
        ${shown.length?shown.map(r=>html`<${RecItem} key=${r.id} r=${r} ui=${ui}/>`):html`<p class="empty">Nothing needs you right now. That’s a good sign, not a gap.</p>`}
        ${recs.length>limit&&html`<button class="link small" onClick=${()=>setAll(!all)}>${all?'Show fewer':`See ${recs.length-limit} more, ignoring your ${CAPS.find(c=>c[0]===s.capacity)[1].toLowerCase()} limit`}</button>`}
      </section>
      <section><div class="sec-h"><h2>Looking forward to</h2><button class="link small" onClick=${()=>ui.plan({})}>New plan</button></div>
        <div class="rows">${upcoming.length?upcoming.map(x=>html`<div class="rowi" key=${x.id}><div class="datebox"><span class="mono-s">${fmt(x.date,{month:'short'})}</span><b class="num">${+x.date.slice(8)}</b></div>
          <div style=${{minWidth:0}}><div class="t">${x.title}</div><div class="s">${relDay(x.date,T)} · ${x.people.map(id=>byId[id]&&first(byId[id])).filter(Boolean).join(', ')||x.type}</div></div><span class="tag">${x.type}</span></div>`):html`<p class="empty">Nothing planned in the next three weeks.</p>`}</div>
        ${follow.length>0&&html`<div style=${{marginTop:18}}><div class="mono-s muted" style=${{marginBottom:4}}>Follow-ups</div>${follow.map(f=>html`<div class="rowi" key=${f.id}><span class="dot" style=${{background:'var(--amber)'}}></span><div><div class="t" style=${{fontWeight:500}}>${f.title}</div><div class="s">${relDay(f.date,T)}</div></div><button class="btn sm quiet" onClick=${()=>{ui.upd(n=>{n.plans.find(x=>x.id===f.id).done=true});ui.setToast('Done.')}}>Done</button></div>`)}</div>`}
      </section>
      <section><div class="sec-h"><h2>${pending.length?'Did these happen?':'Recently'}</h2></div>
        ${pending.map(pl=>html`<div class="rec" key=${pl.id}><div class="t" style=${{fontSize:16}}>${pl.title}</div><div class="small muted">Planned for ${relDay(pl.date,T).toLowerCase()}</div>
          <div class="row"><button class="btn sm" onClick=${()=>{ui.upd(n=>{n.plans.find(x=>x.id===pl.id).done=true});ui.log({people:pl.people,what:pl.title,kind:'intentional',date:pl.date},'checkin')}}>Yes, check in</button>
          <button class="btn sm quiet" onClick=${()=>{ui.upd(n=>{n.plans.find(x=>x.id===pl.id).skipped=true});ui.setToast('Marked as not happening. Plans fall through; that’s fine.')}}>It didn’t</button></div></div>`)}
        <div class="rows" style=${{marginTop:pending.length?12:0}}>${recent.map(i=>html`<div class="rowi" key=${i.id}><span class="mono-s muted num" style=${{width:46}}>${fmt(i.date)}</span><div style=${{minWidth:0}}><div class="t" style=${{fontWeight:500}}>${i.what}</div><div class="s">${i.people.map(id=>byId[id]&&first(byId[id])).filter(Boolean).join(', ')} · ${i.kind}</div></div><span class="tag">${i.level==='quick'?'log':i.level==='reflect'?'reflection':'check-in'}</span></div>`)}</div>
        <button class="link small" style=${{marginTop:8}} onClick=${()=>ui.go('plans')}>Full journal</button>
      </section>
    </div>
    <section><div class="sec-h"><h2>Recent changes in your Atlas</h2></div>
      <div class="rows">${s.changes.slice(0,4).map((c,i)=>html`<div class="rowi" key=${i}><span class="mono-s muted num" style=${{width:46}}>${fmt(c.date)}</span><div>${c.text}</div><span></span></div>`)}</div></section>
  </div>`;
}


export {briefing,MonthDial,RecItem,Today};
