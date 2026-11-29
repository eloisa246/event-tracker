import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {STAGES} from '../lib/vocab.js';
import {ago,clamp} from '../lib/helpers.js';
import {momWord} from '../lib/intelligence.js';
import {TRAJ_L,cv} from '../lib/vocab.js';
import {Glyph,Seg,circleColor} from '../ui/atoms.js';

function People({ui}){
  const {s,ST}=ui;const [q,setQ]=useState('');const [c,setC]=useState(null);const [st,setSt]=useState(null);const [sort,setSort]=useState('close');
  const ql=q.trim().toLowerCase();
  const ppl=s.people.filter(p=>{if(c&&!(c==='_'?!p.circles.length:p.circles.includes(c)))return false;if(st&&p.stage!==st&&p.season!==st)return false;if(!ql)return true;
    const hay=[p.name,p.pron,p.city,p.stage,p.season,p.rel,TRAJ_L[p.traj],p.notes,...p.interests,...p.circles.map(id=>(s.circles.find(x=>x.id===id)||{}).name)].join(' ').toLowerCase();return hay.includes(ql)})
   .sort((a,b)=>sort==='close'?b.close-a.close:sort==='name'?a.name.localeCompare(b.name):sort==='recent'?(ST[a.id].since??9999)-(ST[b.id].since??9999):ST[b.id].mom-ST[a.id].mom);
  return html`<div class="page">
    <div class="datehead"><h1 class="disp" style=${{fontSize:'clamp(46px,9vw,88px)'}}>People</h1><button class="btn" onClick=${()=>ui.setSheet({t:'person'})}>Add a person</button></div>
    <div style=${{display:'flex',flexDirection:'column',gap:10}}>
      <input id="search" type="search" placeholder="Search names, interests, circles, stages, cities" value=${q} onChange=${e=>setQ(e.target.value)} aria-label="Search people"/>
      <div class="scrollx">${s.circles.map(x=>html`<button key=${x.id} class="chip sm" aria-pressed=${c===x.id} onClick=${()=>setC(c===x.id?null:x.id)}><span class="dot" style=${{background:cv(x.color)}}></span>${x.name}</button>`)}</div>
      <div class="scrollx">${['Emerging','Flourishing','Steady','Resting','Receding',...STAGES].map(x=>html`<button key=${x} class="chip sm" aria-pressed=${st===x} onClick=${()=>setSt(st===x?null:x)}>${x}</button>`)}</div>
      <div class="row"><span class="mono-s muted">Sort</span><${Seg} opts=${[['close','Closeness'],['recent','Last contact'],['momentum','Momentum'],['name','Name']]} v=${sort} on=${setSort}/></div>
    </div>
    <div class="rows" style=${{borderTop:'2px solid var(--ink)'}}>
      ${ppl.length?ppl.map(p=>{const x=ST[p.id];return html`<button key=${p.id} class="rowi" onClick=${()=>ui.go('person',p.id)}>
        <${Glyph} p=${p} size=${46} color=${cv(circleColor(s,p))}/>
        <div style=${{minWidth:0}}><div class="t">${p.name} <span class="muted small" style=${{fontWeight:400}}>${p.pron}</span></div>
          <div class="s">${p.type==='family'||p.type==='professional'?p.rel+' · ':''}${p.stage} · ${p.season} · ${p.circles.map(id=>(s.circles.find(c=>c.id===id)||{}).name).join(', ')||'Unsorted'}</div></div>
        <div style=${{textAlign:'right'}}><div class="mono-s">${momWord(x.mom)}</div><div class="s num">${x.since==null?'—':ago(x.since)}</div></div></button>`}):html`<p class="empty">No one matches. Try an interest like “film” or a circle name.</p>`}
    </div></div>`;
}


export {People};
