import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {addDays,clamp,diff,first,fmt,iso,nextBday,toD} from '../lib/helpers.js';
import {Seg} from '../ui/atoms.js';

function Plans({ui}){
  const {s,byId}=ui,T=s.today;const [tab,setTab]=useState('upcoming');const [day,setDay]=useState(T);const [who,setWho]=useState('');
  const items=useMemo(()=>{const pl=s.plans.map(p=>({...p,k:'plan'}));const bd=[];
    s.people.forEach(p=>{const d=nextBday(p,T);if(d!=null&&d<=90)bd.push({id:'bd'+p.id,date:addDays(T,d),title:`${first(p)}’s birthday`,type:'birthday',people:[p.id]})});
    return [...pl,...bd].sort((a,b)=>a.date<b.date?-1:1)},[s]);
  const up=items.filter(x=>x.date>=T&&!x.done&&!x.skipped);
  const groups={};up.forEach(x=>{const d=diff(x.date,T);const g=d<7?'This week':d<14?'Next week':d<31?'Later this month':'Further out';(groups[g]=groups[g]||[]).push(x)});
  const m0=T.slice(0,8)+'01',startDow=(toD(m0).getUTCDay()+6)%7,daysIn=new Date(Date.UTC(+T.slice(0,4),+T.slice(5,7),0)).getUTCDate();
  const [mo,setMo]=useState(0);const mStart=iso(new Date(Date.UTC(+T.slice(0,4),+T.slice(5,7)-1+mo,1)));const mDow=(toD(mStart).getUTCDay()+6)%7;const mDays=new Date(Date.UTC(+mStart.slice(0,4),+mStart.slice(5,7),0)).getUTCDate();
  const dayItems=d=>[...items.filter(x=>x.date===d),...s.ix.filter(i=>i.date===d).map(i=>({id:i.id,title:i.what,type:'logged',people:i.people,date:d}))];
  const journal=[...s.ix].filter(i=>i.date<=T&&(!who||i.people.includes(who))).sort((a,b)=>a.date<b.date?1:-1);
  const jg={};journal.forEach(i=>{const k=fmt(i.date,{month:'long',year:'numeric'});(jg[k]=jg[k]||[]).push(i)});
  const wk=Math.floor(diff(T,'2026-01-05')/7);const wkKey='w'+wk;
  const row=x=>html`<div class="rowi" key=${x.id}><div class="datebox"><span class="mono-s">${fmt(x.date,{weekday:'short'})}</span><b class="num">${+x.date.slice(8)}</b></div>
    <div style=${{minWidth:0}}><div class="t">${x.title}</div><div class="s">${x.people.map(id=>byId[id]&&first(byId[id])).filter(Boolean).join(', ')}${x.note?' · '+x.note:''}</div></div>
    <div class="row" style=${{justifyContent:'flex-end'}}><span class="tag">${x.type}</span>${x.k==='plan'&&html`<button class="link small muted" aria-label=${`Delete ${x.title}`} onClick=${()=>{ui.upd(n=>{n.plans=n.plans.filter(p=>p.id!==x.id)});ui.setToast('Removed.')}}>✕</button>`}</div></div>`;
  return html`<div class="page">
    <div class="datehead"><h1 class="disp" style=${{fontSize:'clamp(46px,9vw,88px)'}}>Plans</h1><button class="btn" onClick=${()=>ui.plan({date:tab==='month'?day:undefined})}>New plan or reminder</button></div>
    <${Seg} opts=${[['upcoming','Upcoming'],['month','Month'],['journal','Journal']]} v=${tab} on=${setTab}/>
    ${tab==='upcoming'&&html`<div style=${{display:'flex',flexDirection:'column',gap:24}}>${Object.entries(groups).map(([g,xs])=>html`<section key=${g}><div class="sec-h"><h2>${g}</h2><span class="mono-s muted">${xs.length}</span></div><div class="rows">${xs.map(row)}</div></section>`)}${!up.length&&html`<p class="empty">Nothing ahead. A quiet calendar can be a choice.</p>`}</div>`}
    ${tab==='month'&&html`<div class="pcols"><div>
        <div class="row" style=${{justifyContent:'space-between',marginBottom:8}}><button class="btn sm quiet" onClick=${()=>setMo(mo-1)} aria-label="Previous month">←</button><b class="disp-m" style=${{fontSize:20}}>${fmt(mStart,{month:'long',year:'numeric'})}</b><button class="btn sm quiet" onClick=${()=>setMo(mo+1)} aria-label="Next month">→</button></div>
        <div class="cal">${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=>html`<div key=${d} class="dh">${d}</div>`)}
          ${Array.from({length:mDow},(_,i)=>html`<div key=${'e'+i} style=${{cursor:'default'}}></div>`)}
          ${Array.from({length:mDays},(_,i)=>{const d=addDays(mStart,i);const it=dayItems(d);return html`<div key=${d} role="button" tabIndex="0" class=${(d===T?'today ':'')+(d===day?'sel':'')} onClick=${()=>setDay(d)} onKeyDown=${e=>{if(e.key==='Enter')setDay(d)}} aria-label=${`${fmt(d,{day:'numeric',month:'long'})}, ${it.length} items`}>
            <span class="num" style=${{fontWeight:d===T?700:400}}>${i+1}</span><div style=${{display:'flex',gap:3,flexWrap:'wrap',marginTop:4}}>${it.slice(0,5).map(x=>html`<span key=${x.id} class="dot" style=${{width:6,height:6,background:x.type==='logged'?'var(--ink-3)':x.type==='birthday'?'var(--amber)':x.type==='milestone'?'var(--ox)':'var(--moss)'}}></span>`)}</div></div>`})}
        </div><p class="mono-s muted" style=${{marginTop:8}}><span class="dot" style=${{background:'var(--moss)'}}></span> plan <span class="dot" style=${{background:'var(--amber)'}}></span> birthday <span class="dot" style=${{background:'var(--ox)'}}></span> milestone <span class="dot" style=${{background:'var(--ink-3)'}}></span> logged</p></div>
      <div><div class="sec-h"><h2>${fmt(day,{weekday:'long',day:'numeric',month:'long'})}</h2></div><div class="rows">${dayItems(day).length?dayItems(day).map(row):html`<p class="empty">Nothing on this day.</p>`}</div></div></div>`}
    ${tab==='journal'&&html`<div class="pcols"><div>
        <div class="row" style=${{marginBottom:10}}><label class="mono-s muted" for="jwho">Person</label><select id="jwho" value=${who} onChange=${e=>setWho(e.target.value)} style=${{maxWidth:240}}><option value="">Everyone</option>${[...s.people].sort((a,b)=>a.name.localeCompare(b.name)).map(p=>html`<option key=${p.id} value=${p.id}>${p.name}</option>`)}</select></div>
        ${Object.entries(jg).map(([m,xs])=>html`<section key=${m} style=${{marginBottom:20}}><div class="sec-h"><h2>${m}</h2><span class="mono-s muted">${xs.length}</span></div><div class="rows">${xs.map(i=>html`<div class="rowi" key=${i.id} style=${{gridTemplateColumns:'52px 1fr auto'}}><span class="mono-s num">${fmt(i.date)}</span>
          <div style=${{minWidth:0}}><div class="t" style=${{fontWeight:500}}>${i.what} <span class="muted small" style=${{fontWeight:400}}>with ${i.people.map(id=>byId[id]&&first(byId[id])).filter(Boolean).join(', ')}</span></div>${i.note&&html`<div class="s">${i.note}</div>`}</div><span class="tag">${i.kind}</span></div>`)}</div></section>`)}</div>
      <aside><div class="sec-h"><h2>This week, in a sentence</h2></div><textarea id="weekref" placeholder="What stood out about the people in your week?" value=${s.reflections[wkKey]||''} onChange=${e=>{const v=e.target.value;ui.upd(n=>{n.reflections[wkKey]=v})}}></textarea>
        <p class="small muted" style=${{marginTop:6}}>Saved as you type. Optional, always.</p>
        ${Object.entries(s.reflections).filter(([k,v])=>k!==wkKey&&v).map(([k,v])=>html`<p key=${k} class="small" style=${{marginTop:10}}><span class="mono-s muted">Week ${k.slice(1)}</span><br/>${v}</p>`)}</aside></div>`}
  </div>`;
}


export {Plans};
