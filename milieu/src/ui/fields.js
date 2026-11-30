import React,{useRef} from 'react';
import {html} from '../lib/html.js';
import {CONN_S,CONN_T,CONN_M} from '../lib/vocab.js';

/* Assessment slider. value: number 0–1, null (not set), or 'getting'/'unsure' (explicitly unknown).
   Unknown never becomes a midpoint. */
function Assess({id,label,lo,hi,value,onChange,help}){
  const ref=useRef();
  const num=typeof value==='number';
  const set=x=>{const b=ref.current.getBoundingClientRect();onChange(Math.round(Math.max(0,Math.min(1,(x-b.left)/b.width))*20)/20)};
  return html`<div class="as" id=${id}>
    <div class="as-h"><span class="as-l">${label}</span><span class="mono-s muted">${value==='getting'?'Still getting to know them':value==='unsure'?'Unsure':num?'':'Not set'}</span></div>
    <div class="as-track" ref=${ref} role="slider" tabIndex="0" aria-label=${label} aria-valuemin="0" aria-valuemax="100" aria-valuenow=${num?Math.round(value*100):null} aria-valuetext=${num?`${Math.round(value*100)} of 100`:'not set'}
      onPointerDown=${e=>{e.currentTarget.setPointerCapture(e.pointerId);set(e.clientX)}} onPointerMove=${e=>{if(e.buttons)set(e.clientX)}}
      onKeyDown=${e=>{const v=num?value:.5;if(e.key==='ArrowRight'||e.key==='ArrowUp'){e.preventDefault();onChange(Math.min(1,Math.round((v+.05)*20)/20))}if(e.key==='ArrowLeft'||e.key==='ArrowDown'){e.preventDefault();onChange(Math.max(0,Math.round((v-.05)*20)/20))}}}>
      <div class="as-line"></div>${num&&html`<div class="as-fill" style=${{width:`${value*100}%`}}></div>`}
      ${[0,.25,.5,.75,1].map(t=>html`<i key=${t} style=${{left:`${t*100}%`}}></i>`)}
      ${num&&html`<div class="as-knob" style=${{left:`${value*100}%`}}></div>`}
    </div>
    <div class="as-ends"><span>${lo}</span><span>${hi}</span></div>
    <div class="as-u">${[['getting','Still getting to know them'],['unsure','Unsure']].map(([k,l])=>html`<button key=${k} type="button" aria-pressed=${value===k} onClick=${()=>onChange(value===k?null:k)}>${l}</button>`)}
      ${num&&html`<button type="button" onClick=${()=>onChange(null)}>Clear</button>`}</div>
    ${help&&html`<p class="small muted">${help}</p>`}
  </div>`;
}
const asNum=v=>typeof v==='number'?v:null;

function Chips({opts,v,on,multi=true,label,small=true}){
  const sel=multi?(v||[]):v;
  return html`<div class="row" role="group" aria-label=${label}>${opts.map(([k,l])=>{const on1=multi?sel.includes(k):sel===k;
    return html`<button key=${k} type="button" class=${'chip'+(small?' sm':'')} aria-pressed=${on1} onClick=${()=>on(multi?(on1?sel.filter(x=>x!==k):[...sel,k]):(on1?null:k))}>${l}</button>`})}</div>`;
}

/* The nature of a connection between two other people. value: {s:key,type,mode} */
function ConnFields({value,onChange}){
  const v=value||{};const up=(k,x)=>onChange({...v,[k]:x});
  return html`<div style=${{display:'flex',flexDirection:'column',gap:14}}>
    <div class="field"><label>How strong is it?</label><${Chips} label="Strength" multi=${false} opts=${CONN_S.map(c=>[c[0],c[1]])} v=${v.s} on=${x=>up('s',x)}/></div>
    <div class="field"><label>What kind?</label><${Chips} label="Kind" multi=${false} opts=${CONN_T} v=${v.type} on=${x=>up('type',x)}/></div>
    <div class="field"><label>How do they know each other?</label><${Chips} label="How" multi=${false} opts=${CONN_M} v=${v.mode} on=${x=>up('mode',x)}/></div>
  </div>`;
}
const connStrength=k=>{const c=CONN_S.find(x=>x[0]===k);return c?c[2]:null};
const connKey=n=>n==null?'unknown':(CONN_S.filter(c=>c[2]!=null).reduce((a,c)=>Math.abs(c[2]-n)<Math.abs(a[2]-n)?c:a)[0]);

export {Assess,asNum,Chips,ConnFields,connStrength,connKey};
