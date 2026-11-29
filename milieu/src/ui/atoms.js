import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {clamp,r2} from '../lib/helpers.js';
import {DIMS,STAGES,TRAJ_D} from '../lib/vocab.js';

const Ic={
 today:html`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><path d="M12 4v3M12 17v3M4 12h3M17 12h3"/></svg>`,
 atlas:html`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="10" stroke-dasharray="1.5 2.5"/><circle cx="18" cy="8" r="1.8" fill="currentColor"/></svg>`,
 people:html`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6h16M4 12h16M4 18h10"/><circle cx="19" cy="18" r="1.6" fill="currentColor"/></svg>`,
 poss:html`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="9" cy="12" r="5.5"/><circle cx="15" cy="12" r="5.5"/></svg>`,
 plans:html`<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>`};

function Glyph({p,size=64,color,ink='var(--ink)',on}){
  const r=size/2, base=r*.44, si=STAGES.indexOf(p.stage), rings=p.stage==='Dormant connection'?1:si+1;
  const fill=color||'var(--ink-3)';
  const des=clamp(base*(1+TRAJ_D[p.traj]*2.4),base*.5,r*.98);
  return html`<svg width=${size} height=${size} viewBox=${`0 0 ${size} ${size}`} aria-label=${`Relationship signature for ${p.name}`} role="img" style=${{flex:'none',display:'block'}}>
    ${DIMS.map((d,i)=>{const a=-Math.PI/2+i*Math.PI*2/8,v=p.dims[d.k];const r0=base+3,r1=r0+(v==null?0:v*(r-r0-2));
      return v==null?html`<circle key=${d.k} cx=${r+Math.cos(a)*(r0+4)} cy=${r+Math.sin(a)*(r0+4)} r=${1} style=${{fill:ink}} opacity=".5"/>`
      :html`<line key=${d.k} x1=${r+Math.cos(a)*r0} y1=${r+Math.sin(a)*r0} x2=${r+Math.cos(a)*r1} y2=${r+Math.sin(a)*r1} style=${{stroke:ink}} stroke-width=${size>80?1.6:1.1} stroke-linecap="round"/>`})}
    <circle cx=${r} cy=${r} r=${base} style=${{fill}}/>
    ${Array.from({length:rings},(_,i)=>html`<circle key=${i} cx=${r} cy=${r} r=${base*(1-(i+1)/(rings+1))} fill="none" style=${{stroke:on||'var(--paper)'}} stroke-width=".8" opacity=".85"/>`)}
    ${TRAJ_D[p.traj]!==0&&html`<circle cx=${r} cy=${r} r=${des} fill="none" style=${{stroke:ink}} stroke-width="1" stroke-dasharray="2 3"/>`}
  </svg>`;
}
function Track({v,conf=1,onSet,marker='var(--ink)',hollow}){
  const ref=useRef();const band=(1-conf)*.32;
  const set=e=>{if(!onSet)return;const b=ref.current.getBoundingClientRect();onSet(r2(clamp((e.clientX-b.left)/b.width)))};
  return html`<div class="track" ref=${ref} onClick=${set} role=${onSet?'slider':null} aria-valuenow=${v==null?null:Math.round(v*100)} tabIndex=${onSet?0:null}
    onKeyDown=${e=>{if(!onSet)return;if(e.key==='ArrowRight')onSet(r2(clamp((v??.5)+.05)));if(e.key==='ArrowLeft')onSet(r2(clamp((v??.5)-.05)))}}>
    <div class="ln"></div>${[0,.25,.5,.75,1].map(t=>html`<div key=${t} class="tk" style=${{left:`${t*100}%`}}></div>`)}
    ${v!=null&&band>.02&&html`<div class="band" style=${{left:`${clamp(v-band)*100}%`,width:`${(clamp(v+band)-clamp(v-band))*100}%`}}></div>`}
    ${v!=null&&html`<div class="mk" style=${{left:`${v*100}%`,background:hollow?'var(--bg)':marker}}></div>`}
  </div>`;
}
function Spark({vals,w=56,h=18}){if(!vals||vals.length<2)return html`<span class="mono-s muted">—</span>`;
  const pts=vals.slice(-8).map((v,i,a)=>[i/(a.length-1)*(w-4)+2,h-2-v*(h-4)]);
  return html`<svg width=${w} height=${h} aria-hidden="true"><polyline points=${pts.map(p=>p.join(',')).join(' ')} fill="none" style=${{stroke:'var(--ink-2)'}} stroke-width="1.2"/><circle cx=${pts.at(-1)[0]} cy=${pts.at(-1)[1]} r="2" style=${{fill:'var(--ink)'}}/></svg>`}
function Sheet({title,kicker,onClose,children,wide}){
  useEffect(()=>{const k=e=>{if(e.key==='Escape')onClose()};addEventListener('keydown',k);return()=>removeEventListener('keydown',k)},[]);
  return html`<div class="scrim" onClick=${e=>{if(e.target===e.currentTarget)onClose()}}><div class="sheet" role="dialog" aria-modal="true" aria-label=${title} style=${wide?{maxWidth:760}:null}>
    <div class="sheet-h"><div>${kicker&&html`<div class="mono muted">${kicker}</div>`}<h2 class="disp">${title}</h2></div><button class="x" onClick=${onClose} aria-label="Close">✕</button></div>${children}</div></div>`;
}
function Seg({opts,v,on}){return html`<div class="seg" role="group">${opts.map(([k,l])=>html`<button key=${String(k)} aria-pressed=${v===k} onClick=${()=>on(k)}>${l}</button>`)}</div>`}
function circleColor(s,p){const c=s.circles.find(c=>c.id===p.circles[0]);return c?c.color:'ink-3'}


export {Ic,Glyph,Track,Spark,Sheet,Seg,circleColor};
