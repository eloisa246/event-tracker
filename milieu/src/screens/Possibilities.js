import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {clamp,first} from '../lib/helpers.js';
import {architecture,possibilities} from '../lib/intelligence.js';
import {cv} from '../lib/vocab.js';
import {People} from '../screens/People.js';

function Venn({s,circles}){const cs=[...new Set(circles)].slice(0,3);const col=id=>{const c=s.circles.find(x=>x.id===id);return c?cv(c.color):'var(--ink-3)'};
  return html`<svg viewBox="0 0 140 100" style=${{width:'100%',maxWidth:140}} aria-hidden="true">${cs.map((c,i)=>html`<circle key=${i} cx=${cs.length===1?70:44+i*(52/(cs.length-1||1))} cy=${50} r=${cs.length===1?40:34} style=${{fill:col(c),mixBlendMode:'multiply'}} opacity=".85"/>`)}${cs.length>1&&html`<circle cx="70" cy="50" r="4" style=${{fill:'var(--ink)'}}/>`}</svg>`}
function Possible({ui}){
  const {s,ST,byId}=ui;const poss=useMemo(()=>possibilities(s,ST),[s,ST]);const A=useMemo(()=>architecture(s,ST),[s,ST]);const [n,setN]=useState(5);
  const cname=id=>id==='_'?'Unsorted':(s.circles.find(c=>c.id===id)||{}).name;const ccol=id=>{const c=s.circles.find(x=>x.id===id);return c?cv(c.color):'var(--ink-3)'};
  const KL={wish:'A wish, shared',gather:'A gathering',intro:'An introduction',context:'Beyond the setting'};
  return html`<div class="page">
    <div class="poss-hero"><svg class="poss-dots" viewBox="0 0 300 120" aria-hidden="true">${poss.slice(0,9).map((x,i)=>{const cx=24+i*32,cy=30+(i%3)*30,r=18+(x.people.length*2);const t=x.kind==='gather'?.5:x.kind==='wish'?.3:.18;return html`<g key=${x.id}><circle cx=${cx} cy=${cy} r=${r} fill="#F7F4ED" opacity=".9"/><path d=${`M${cx} ${cy}L${cx} ${cy-r}A${r} ${r} 0 0 1 ${cx+Math.sin(t*6.283)*r} ${cy-Math.cos(t*6.283)*r}Z`} fill="#B8262A"/><path d=${`M${cx} ${cy}L${cx} ${cy-r}L${cx+3} ${cy-r}Z`} fill="#15140F"/></g>`})}</svg><h1 class="disp" style=${{fontSize:'clamp(46px,9vw,88px)'}}>Possibilities</h1><p class="serif" style=${{fontSize:22,maxWidth:'40ch',marginTop:10}}>Openings drawn from what people have told you, what they love, and who doesn’t know whom yet.</p></div>
    <section>${poss.slice(0,n).map(x=>html`<div class="poss" key=${x.id}><${Venn} s=${s} circles=${x.circles}/>
      <div style=${{display:'flex',flexDirection:'column',gap:8,minWidth:0}}><span class="mono-s muted">${KL[x.kind]}</span><div class="t">${x.title}</div><p class="small" style=${{color:'var(--ink-2)'}}>${x.body}</p>
        <div class="row">${x.people.map(id=>byId[id]&&html`<button key=${id} class="chip sm" onClick=${()=>ui.go('person',id)}><span class="dot" style=${{background:ccol(byId[id].circles[0])}}></span>${byId[id].name}</button>`)}</div>
        <div class="row"><button class="btn sm" onClick=${()=>ui.plan({title:x.plan,people:x.people,type:'plan'})}>Make it a plan</button><button class="btn sm quiet" onClick=${()=>{ui.upd(m=>{m.possDismissed[x.id]=1});ui.setToast('Set aside.')}}>Not now</button></div></div></div>`)}
      ${poss.length>n&&html`<button class="link small" onClick=${()=>setN(n+5)}>Show more (${poss.length-n})</button>`}
      ${!poss.length&&html`<p class="empty">Add wishes and interests to people’s archives and openings will appear here.</p>`}</section>
    <section><div class="sec-h"><h2>Social architecture</h2><span class="mono-s muted">Last 60 days</span></div>
      <div class="pcols">
        <div style=${{display:'flex',flexDirection:'column',gap:12}}>
          <div class="mono-s muted">Where your time went, by circle</div>
          <div class="stack">${Object.entries(A.counts).sort((a,b)=>b[1]-a[1]).map(([c,v])=>html`<div key=${c} title=${`${cname(c)}: ${Math.round(v/A.tot*100)}%`} style=${{width:`${v/A.tot*100}%`,background:ccol(c)}}></div>`)}</div>
          <div class="row">${Object.entries(A.counts).sort((a,b)=>b[1]-a[1]).map(([c,v])=>html`<span key=${c} class="small"><span class="dot" style=${{background:ccol(c)}}></span> ${cname(c)} <span class="muted num">${Math.round(v/A.tot*100)}%</span></span>`)}</div>
          ${A.top&&A.top[1]/A.tot>.3&&html`<p class="small">${cname(A.top[0])} accounts for ${Math.round(A.top[1]/A.tot*100)}% of your recent time. That’s natural in a first year somewhere new; it also means much of your support sits in one place.</p>`}
          <div class="mono-s muted" style=${{marginTop:10}}>Emerging pockets of belonging</div>
          ${A.pockets.map(x=>html`<p key=${x.c.id} class="small"><span class="dot" style=${{background:cv(x.c.color)}}></span> <b>${x.c.name}</b>: ${x.n} people met since the summer.</p>`)}
        </div>
        <div style=${{display:'flex',flexDirection:'column',gap:12}}>
          <div class="mono-s muted">Bridges between circles</div>
          <div class="row">${A.bridges.map(p=>html`<button key=${p.id} class="chip sm" onClick=${()=>ui.go('person',p.id)}>${p.name}</button>`)}</div>
          <p class="small muted">People who know someone outside their own circle, or belong to more than one.</p>
          <div class="mono-s muted" style=${{marginTop:10}}>Only in a shared setting so far</div>
          <div class="row">${A.ctxOnly.map(p=>html`<button key=${p.id} class="chip sm" onClick=${()=>ui.go('person',p.id)}>${p.name}</button>`)}</div>
          <p class="small muted">Every meeting has been at class, work, the studio or the house. Some will stay that way, and that’s fine.</p>
        </div></div></section>
  </div>`;
}


export {Venn,Possible};
