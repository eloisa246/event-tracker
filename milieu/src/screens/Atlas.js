import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {ago,avg,clamp,first,hash,iso,list,r2} from '../lib/helpers.js';
import {momWord} from '../lib/intelligence.js';
import {layout,rad} from '../lib/layout.js';
import {COLORS,STAGES,cv,onC,TRAJ_D,FREQ_N} from '../lib/vocab.js';
import {Glyph,Seg,circleColor} from '../ui/atoms.js';

const LENSES=[['closeness','Closeness'],['trust','Trust'],['proximity','Proximity'],['reciprocity','Reciprocity'],['rhythm','Rhythm'],['trajectory','Intentions'],['momentum','Momentum'],['connect','Interconnected']];
function lensFill(s,p,st,lens){
  if(lens==='momentum')return st.mom>.12?'var(--moss)':st.mom<-.12?'var(--peri)':'var(--ink-3)';
  if(lens==='reciprocity'||lens==='rhythm')return 'var(--ink-3)';
  if(lens==='connect')return `color-mix(in oklab, var(--sunk), var(--moss) ${Math.min(100,25+st.deg*20)}%)`;
  if(lens==='trajectory'){const t=p.traj;return ['closer','outside','integrate','time','repair','introduce'].includes(t)?'var(--moss)':t==='reconnect'?'var(--amber)':['boundaries','distance'].includes(t)?'var(--peri)':'var(--ink-3)'}
  const w=p.dims.warmth;if(typeof w!=='number')return 'none';
  return `color-mix(in oklab, ${cv(circleColor(s,p))} ${Math.round(30+w*70)}%, var(--bg))`;
}
const LEGEND={
 closeness:'Distance from the centre is emotional closeness. Size is how significant someone is to you, not their worth. Colour is their circle; brighter means warmer. Hollow means warmth is unknown, a dashed outline means closeness is unknown. Solid lines are strong bonds between people, dashed lines looser ones. Stippling marks quiet stretches.',
 trust:'Distance from the centre is trust instead of closeness. People whose trust you haven’t assessed wait at the outer edge.',
 proximity:'Distance from the centre is where people live: your home at the centre, other countries at the edge. Compare it with Closeness to see who is near but not close, and far but dear.',
 rhythm:'Solid rings show how often you’re in touch; the dashed ring shows how often you’d like to be. A gap between them is where a small plan helps.',
 momentum:'Green is gathering pace, blue is slowing, grey is steady. Based on the last 30 days against the three months before.',
 reciprocity:'The dark wedge is the share of recent plans they started. Half filled means initiative moves both ways.',
 connect:'Size and colour show how many people they know in your Atlas. Bridges between circles are worth noticing.',
 trajectory:'Green: you want it to grow. Amber: reconnecting. Blue: boundaries or distance, which Milieu respects. The dashed ring shows where you’d like it to sit.'};
function Atlas({ui}){
  const {s,ST,byId}=ui;
  const [lens,setLens]=useState('closeness');
  const k0=typeof innerWidth!=='undefined'&&innerWidth<640?1.55:1;
  const [view,setView]=useState({k:k0,x:0,y:0});
  const [sel,setSel]=useState(null);
  const [mode,setMode]=useState('look'); // look | arrange | connect
  const [linkA,setLinkA]=useState(null);
  const [past,setPast]=useState(false);
  const [level,setLevel]=useState('people');
  const [iso,setIso]=useState(null);
  const [legend,setLegend]=useState(true);
  const [dragPos,setDragPos]=useState(null);
  const [panel,setPanel]=useState(false);
  const svgRef=useRef(),ptr=useRef(new Map()),drag=useRef(null);
  const pos=useMemo(()=>layout(s,ST,lens,past),[s.people,s.circles,s.pins,s.connections,lens,past,ST]);
  const P=id=>dragPos&&dragPos.id===id?{...pos[id],...dragPos}:pos[id];
  const neighbors=useMemo(()=>{const m=new Set();if(sel)s.connections.forEach(c=>{if(c[0]===sel)m.add(c[1]);if(c[1]===sel)m.add(c[0])});return m},[sel,s.connections]);
  const unit=()=>{const r=svgRef.current.getBoundingClientRect();return 1000/Math.min(r.width,r.height)};
  useEffect(()=>{const el=svgRef.current;if(!el)return;const f=e=>{e.preventDefault();setView(v=>({...v,k:clamp(v.k*(e.deltaY<0?1.12:1/1.12),.5,3.2)}))};el.addEventListener('wheel',f,{passive:false});return()=>el.removeEventListener('wheel',f)},[level]);
  const down=e=>{const el=svgRef.current;el.setPointerCapture(e.pointerId);ptr.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const nid=e.target.closest&&e.target.closest('[data-id]')?.getAttribute('data-id');
    if(ptr.current.size===2){const [a,b]=[...ptr.current.values()];drag.current={type:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y),k0:view.k};return}
    drag.current={type:mode==='arrange'&&nid&&level==='people'?'node':'pan',id:nid,sx:e.clientX,sy:e.clientY,v:{...view},start:nid&&pos[nid]?{...pos[nid]}:null,moved:false}};
  const move=e=>{if(!ptr.current.has(e.pointerId))return;ptr.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const d=drag.current;if(!d)return;
    if(d.type==='pinch'){const [a,b]=[...ptr.current.values()];if(!b)return;setView(v=>({...v,k:clamp(d.k0*Math.hypot(a.x-b.x,a.y-b.y)/d.d0,.5,3.2)}));return}
    const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(Math.hypot(dx,dy)>4)d.moved=true;if(!d.moved)return;const u=unit();
    if(d.type==='pan')setView({...d.v,x:d.v.x+dx*u,y:d.v.y+dy*u});
    else if(d.type==='node')setDragPos({id:d.id,x:d.start.x+dx*u/view.k,y:d.start.y+dy*u/view.k})};
  const up=e=>{ptr.current.delete(e.pointerId);const d=drag.current;if(!d)return;if(d.type==='pinch'){if(ptr.current.size===0)drag.current=null;return}drag.current=null;
    if(d.type==='node'&&d.moved&&dragPos){const {x,y}=dragPos;ui.upd(n=>{n.pins[d.id]={x:r2(x),y:r2(y)}});setDragPos(null);return}
    if(d.moved)return;
    const id=d.id;
    if(level==='communities'){const cid=e.target.closest&&e.target.closest('[data-c]')?.getAttribute('data-c');if(cid){setIso(cid);setLevel('people')}return}
    if(!id){setSel(null);setLinkA(null);return}
    if(mode==='connect'){if(!linkA){setLinkA(id);return}if(linkA===id){setLinkA(null);return}
      ui.setSheet({t:'conn',a:linkA,b:id});setLinkA(null);return}
    setSel(id)};
  const visible=s.people.filter(p=>pos[p.id]);
  const dim=p=>iso&&!p.circles.includes(iso)&&!(iso==='_'&&!p.circles.length);
  const terr=s.circles.map(c=>{const m=visible.filter(p=>p.circles.includes(c.id));if(!m.length)return null;const pts=m.map(p=>P(p.id));const cx=avg(pts.map(q=>q.x)),cy=avg(pts.map(q=>q.y));
    const r=Math.max(40,...pts.map(q=>Math.hypot(q.x-cx,q.y-cy)+q.rr+16));return {c,cx,cy,r,n:m.length}}).filter(Boolean);
  const selP=sel&&byId[sel],selS=sel&&ST[sel];
  const showLabel=(p,r)=>view.k>1.25||r>=15||p.id===sel||neighbors.has(p.id)||linkA===p.id;
  // community view
  const comm=useMemo(()=>{const n=s.circles.length;const C=s.circles.map((c,i)=>{const a=i/n*Math.PI*2-Math.PI/2;const m=s.people.filter(p=>p.circles.includes(c.id));const cl=m.length?avg(m.map(p=>p.close)):0;const r=rad(cl)*.9+30;return {c,x:Math.cos(a)*r,y:Math.sin(a)*r,m,R:18+Math.sqrt(m.length)*14,cl}});
    const L=[];for(let i=0;i<C.length;i++)for(let j=i+1;j<C.length;j++){const a=C[i],b=C[j];const shared=a.m.filter(p=>b.m.includes(p)).length;const links=s.connections.filter(c=>{const A=byId[c[0]],B=byId[c[1]];return A&&B&&((A.circles.includes(a.c.id)&&B.circles.includes(b.c.id))||(A.circles.includes(b.c.id)&&B.circles.includes(a.c.id)))}).length;if(shared+links)L.push({a,b,w:shared*2+links})}
    return {C,L}},[s]);
  return html`<div class="atlas">
    <svg class="map" ref=${svgRef} viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid meet" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} role="img" aria-label="Social Atlas: people arranged by closeness around you">
      <defs>
        <filter id="g2" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" result="t"/><feColorMatrix in="t" type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1.6 -0.8"/><feComposite in2="SourceAlpha" operator="in"/></filter>
        <pattern id="stip" width="3.2" height="3.2" patternUnits="userSpaceOnUse"><circle cx="1.6" cy="1.6" r=".75" style=${{fill:'var(--bg)'}}/></pattern>
        <radialGradient id="sph" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#6d6a62"/><stop offset=".6" stop-color="#1d1c18"/><stop offset="1" stop-color="#0c0c0a"/></radialGradient>
      </defs>
      <g transform=${`translate(${view.x} ${view.y}) scale(${view.k})`}>
        ${Array.from({length:120},(_,i)=>{const a=i/120*Math.PI*2,L=i%10===0?14:6;return html`<line key=${i} x1=${Math.cos(a)*440} y1=${Math.sin(a)*440} x2=${Math.cos(a)*(440+L)} y2=${Math.sin(a)*(440+L)} style=${{stroke:'var(--ink-3)'}} stroke-width=".8"/>`})}
        ${[['Inner',.85],['Close',.6],['Familiar',.35],['Periphery',.1]].map(([l,c])=>html`<g key=${l}><circle r=${rad(c)} fill="none" style=${{stroke:'var(--rule)'}} stroke-width="1" stroke-dasharray=${l==='Inner'?null:'1 5'}/><text x="4" y=${-rad(c)-5} style=${{fill:'var(--ink-3)',font:'9.5px var(--mono)',letterSpacing:'.08em'}}>${l.toUpperCase()}</text></g>`)}
        ${level==='communities'?html`<g>
          ${comm.L.map((l,i)=>html`<line key=${i} x1=${l.a.x} y1=${l.a.y} x2=${l.b.x} y2=${l.b.y} style=${{stroke:'var(--ink)'}} stroke-width=${.8+l.w*.9} opacity=".55"/>`)}
          ${comm.C.map(c=>html`<g key=${c.c.id} data-c=${c.c.id} class="node" transform=${`translate(${c.x} ${c.y})`}><circle r=${c.R} style=${{fill:cv(c.c.color)}} opacity=".9"/>
            ${c.m.map((p,i)=>{const a=i/c.m.length*Math.PI*2;return html`<circle key=${p.id} cx=${Math.cos(a)*c.R*.6} cy=${Math.sin(a)*c.R*.6} r="3" style=${{fill:onC(c.c.color)}}/>`})}
            <text y=${c.R+16} text-anchor="middle" style=${{fill:'var(--ink)',font:'600 13px var(--display)'}}>${c.c.name}</text>
            <text y=${c.R+29} text-anchor="middle" style=${{fill:'var(--ink-3)',font:'9px var(--mono)'}}>${c.m.length} PEOPLE</text></g>`)}
        </g>`:html`<g>
          ${!past&&terr.map(t=>html`<g key=${t.c.id} opacity=${iso&&iso!==t.c.id?.25:1}><circle class="terr" cx=${t.cx} cy=${t.cy} r=${t.r} style=${{fill:cv(t.c.color),stroke:cv(t.c.color)}} fill-opacity=".09" stroke-opacity=".5" stroke-dasharray="2 4"/>
            <text x=${t.cx} y=${t.cy-t.r-6} text-anchor="middle" style=${{fill:cv(t.c.color),font:'600 10px var(--mono)',letterSpacing:'.08em'}}>${t.c.name.toUpperCase()}</text></g>`)}
          ${s.connections.map((c,i)=>{const a=P(c[0]),b=P(c[1]);if(!a||!b)return null;const hi=sel&&(c[0]===sel||c[1]===sel);const A=byId[c[0]],B=byId[c[1]];const d=(A&&dim(A))||(B&&dim(B));
            const sv=c[2],m=c[3]||{};const dash=sv==null?'1 5':sv<=.25?'5 5':m.mode==='viame'?'2 6':null;
            return html`<line key=${i} class="edge" x1=${a.x} y1=${a.y} x2=${b.x} y2=${b.y} style=${{stroke:m.type==='strained'?'var(--ox)':'var(--ink)'}} stroke-dasharray=${dash} stroke-width=${.6+(sv??.25)*2.8} opacity=${hi?.9:sel?.08:d?.05:.3} stroke-linecap="round"/>`})}
          ${lens==='trajectory'&&visible.map(p=>{const q=P(p.id),dd=TRAJ_D[p.traj];if(!dd||typeof p.close!=='number')return null;const r0=Math.hypot(q.x,q.y)||1,r1=rad(clamp(p.close+dd));const tx=q.x/r0*r1,ty=q.y/r0*r1;
            return html`<g key=${'t'+p.id} opacity=${dim(p)?.15:1}><line x1=${q.x} y1=${q.y} x2=${tx} y2=${ty} style=${{stroke:'var(--ink)'}} stroke-width=".8"/><circle cx=${tx} cy=${ty} r=${q.rr} fill="none" style=${{stroke:'var(--ink)'}} stroke-dasharray="2 3"/></g>`})}
          ${visible.map(p=>{const q=P(p.id),st=ST[p.id],r=q.rr,f=lensFill(s,p,st,lens);const o=dim(p)?.14:sel&&sel!==p.id&&!neighbors.has(p.id)?.35:1;const si=STAGES.indexOf(p.stage),rings=p.stage==='Dormant connection'?1:Math.min(si+1,5);
            return html`<g key=${p.id} class="node" data-id=${p.id} opacity=${o}><g class="mv" style=${{transform:`translate(${q.x}px,${q.y}px)`}}><g class=${dragPos&&dragPos.id===p.id?'':'drift'} style=${{animationDelay:`${-hash(p.id)*7}s`}}>
              ${(sel===p.id||linkA===p.id)&&html`<circle r=${r+6} fill="none" style=${{stroke:'var(--ink)'}} stroke-width="1.5"/>`}
              ${neighbors.has(p.id)&&html`<circle r=${r+4} fill="none" style=${{stroke:'var(--ink)'}} stroke-width="1" stroke-dasharray="2 2"/>`}
              <circle r=${r} style=${{fill:f==='none'?'var(--bg)':f,stroke:f==='none'||q.unknown?'var(--ink-2)':'none'}} stroke-dasharray=${q.unknown?'2 3':null} stroke-width="1.2"/>
              ${lens==='reciprocity'&&st.inits.length>=2&&html`<path d=${(()=>{const t=1-st.share,a=t*Math.PI*2;if(t>=.999)return `M0 ${-r}A${r} ${r} 0 1 1 -.01 ${-r}Z`;return `M0 0L0 ${-r}A${r} ${r} 0 ${a>Math.PI?1:0} 1 ${Math.sin(a)*r} ${-Math.cos(a)*r}Z`})()} style=${{fill:'var(--ink)'}}/>`}
              ${lens==='rhythm'&&(()=>{const rh=p.rhythm||{};const ring=n=>n>=12?4:n>=4?3:n>=1?2:n>=.15?1:0;const a=ring(rh.freq?FREQ_N[rh.freq]:st.freq),d=rh.desired?ring(FREQ_N[rh.desired]):null;
                return html`<g>${Array.from({length:a},(_,i)=>html`<circle key=${i} r=${r+3+i*3.5} fill="none" style=${{stroke:'var(--ink-2)'}} stroke-width=".8"/>`)}${d!=null&&d!==a&&html`<circle r=${r+3+(d-1)*3.5+1.5} fill="none" style=${{stroke:'var(--amber)'}} stroke-width="1.2" stroke-dasharray="2 2.5"/>`}</g>`})()}
              ${lens==='momentum'&&Math.abs(st.mom)>.12&&html`<path d=${st.mom>0?`M${-r*.4} ${r*.25}L0 ${-r*.35}L${r*.4} ${r*.25}`:`M${-r*.4} ${-r*.25}L0 ${r*.35}L${r*.4} ${-r*.25}`} fill="none" style=${{stroke:'var(--on-bright)'}} stroke-width="1.6"/>`}
              ${['closeness','connect'].includes(lens)&&Array.from({length:rings},(_,i)=>html`<circle key=${i} r=${r*(1-(i+1)/(rings+1))} fill="none" style=${{stroke:'var(--paper)'}} stroke-width=".7" opacity=".8"/>`)}
              ${st.quiet&&html`<circle r=${r} fill="url(#stip)"/>`}
              ${showLabel(p,r)&&html`<text y=${r+13} text-anchor="middle" style=${{fill:'var(--ink)',font:`${sel===p.id?600:500} 10.5px var(--display)`,paintOrder:'stroke',stroke:'var(--bg)',strokeWidth:3}}>${first(p)}</text>`}
            </g></g></g>`})}
        </g>`}
        <g aria-hidden="true"><circle r="17" fill="url(#sph)"/><circle r="17" fill="#fff" filter="url(#g2)" opacity=".3"/><line x1="-26" x2="26" style=${{stroke:'var(--ink)'}} stroke-width=".6"/><line y1="-26" y2="26" style=${{stroke:'var(--ink)'}} stroke-width=".6"/>
          <text y="34" text-anchor="middle" style=${{fill:'var(--ink)',font:'600 9px var(--mono)',letterSpacing:'.1em'}}>YOU</text></g>
      </g>
    </svg>
    <div class="ctl">
      <div class="scrollx" role="group" aria-label="Lens">${LENSES.map(([k,l])=>html`<button key=${k} class="chip sm lens" aria-pressed=${lens===k} onClick=${()=>{setLens(k);setLegend(true)}}>${l}</button>`)}</div>
      <div class="modebar">
        <${Seg} opts=${[['people','People'],['communities','Circles']]} v=${level} on=${setLevel}/>
        ${s.people.some(p=>p.closePast!=null)&&html`<${Seg} opts=${[[false,'Now'],[true,'A year ago']]} v=${past} on=${v=>{setPast(v);setSel(null)}}/>`}
        <button class="chip sm lens" aria-pressed=${panel} onClick=${()=>setPanel(!panel)}>Edit Atlas</button>
        ${iso&&html`<button class="chip sm" aria-pressed="true" onClick=${()=>setIso(null)}>${iso==='_'?'Unsorted':(s.circles.find(c=>c.id===iso)||{}).name} ✕</button>`}
      </div>
      ${panel&&html`<${AtlasPanel} ui=${ui} mode=${mode} setMode=${m=>{setMode(m);setLinkA(null)}} iso=${iso} setIso=${setIso}/>`}
      ${mode==='arrange'&&html`<div class="hint">Drag people to place them where they feel right.</div>`}
      ${mode==='connect'&&html`<div class="hint">${linkA?`Now tap someone ${first(byId[linkA])} knows.`:'Tap one person, then another, to describe how they know each other.'}</div>`}
      ${past&&html`<div class="hint">A year ago. ${s.people.filter(p=>p.closePast==null).length} people in your Atlas today hadn’t met you yet.</div>`}
    </div>
    <div class="zoom"><button onClick=${()=>setView(v=>({...v,k:clamp(v.k*1.25,.5,3.2)}))} aria-label="Zoom in">+</button><button onClick=${()=>setView(v=>({...v,k:clamp(v.k/1.25,.5,3.2)}))} aria-label="Zoom out">−</button><button onClick=${()=>setView({k:k0,x:0,y:0})} aria-label="Reset view" style=${{fontSize:14}}>⟲</button></div>
    ${selP&&!past?html`<div class="preview" role="region" aria-label=${`Preview of ${selP.name}`}>
        <${Glyph} p=${selP} size=${72} color=${lensFill(s,selP,selS,'closeness')}/>
        <div style=${{minWidth:0,display:'flex',flexDirection:'column',gap:3}}>
          <div class="row" style=${{justifyContent:'space-between',flexWrap:'nowrap'}}><b class="disp-m" style=${{fontSize:20}}>${selP.name}</b><button class="x" style=${{width:28,height:28}} onClick=${()=>setSel(null)} aria-label="Close preview">✕</button></div>
          <div class="mono-s muted">${selP.type==='family'?selP.rel:selP.stage} · ${selP.season}</div>
          <div class="small">${selS.last?`${selS.last.what}, ${ago(selS.since)}${selS.last.kind==='intentional'?'':' (in passing)'}`:'Nothing logged yet'}. Momentum ${momWord(selS.mom).toLowerCase()}.</div>
          <div class="small muted">${neighbors.size?`Knows ${list([...neighbors].map(id=>first(byId[id])))}`:'No known connections in your Atlas'}</div>
          <div class="row" style=${{marginTop:6}}><button class="btn sm" onClick=${()=>ui.go('person',selP.id)}>Open profile</button><button class="btn sm ghost" onClick=${()=>ui.log({people:[selP.id]})}>Log</button></div>
        </div></div>`
      :legend&&html`<div class="legend"><div class="mono-s"><span>${LENSES.find(l=>l[0]===lens)[1]}</span><button class="link mono-s" onClick=${()=>setLegend(false)}>Hide</button></div>${level==='communities'?'Each disc is a circle, sized by the people in it. Lines show shared members and friendships across circles. Tap one to open it.':LEGEND[lens]}</div>`}
    ${!legend&&!selP&&html`<button class="chip sm lens" style=${{position:'absolute',left:12,bottom:14,background:'var(--paper)'}} onClick=${()=>setLegend(true)}>Legend</button>`}
  </div>`;
}
function AtlasPanel({ui,mode,setMode,iso,setIso}){
  const {s}=ui;const [nm,setNm]=useState('');const [col,setCol]=useState('plum');
  return html`<div style=${{background:'var(--paper)',border:'1px solid var(--ink)',padding:12,maxWidth:420,display:'flex',flexDirection:'column',gap:10,borderRadius:2}}>
    <div class="row"><span class="mono-s muted" style=${{width:'100%'}}>Mode</span><${Seg} opts=${[['look','Explore'],['arrange','Arrange'],['connect','Connect']]} v=${mode} on=${setMode}/>
      ${Object.keys(s.pins).length>0&&html`<button class="link small" onClick=${()=>{ui.upd(n=>{n.pins={}});ui.setToast('Placement reset.')}}>Reset placement</button>`}</div>
    <div><div class="mono-s muted" style=${{marginBottom:6}}>Circles · tap to isolate</div><div class="row">
      ${s.circles.map(c=>html`<button key=${c.id} class="chip sm" aria-pressed=${iso===c.id} onClick=${()=>setIso(iso===c.id?null:c.id)}><span class="dot" style=${{background:cv(c.color)}}></span>${c.name}</button>`)}
      <button class="chip sm" aria-pressed=${iso==='_'} onClick=${()=>setIso(iso==='_'?null:'_')}>Unsorted</button></div></div>
    <form class="row" onSubmit=${e=>{e.preventDefault();if(!nm.trim())return;ui.upd(n=>{n.circles.push({id:'c'+(n.nextId++),name:nm.trim(),color:col})});ui.setToast(`Added the circle “${nm.trim()}”. Add people to it from their profile.`);setNm('')}}>
      <input id="newcircle" type="text" placeholder="New circle, e.g. Running club" value=${nm} onChange=${e=>setNm(e.target.value)} style=${{flex:1,minWidth:140}}/>
      <div class="row" role="group" aria-label="Circle colour">${COLORS.map(c=>html`<button type="button" key=${c} aria-label=${c} aria-pressed=${col===c} onClick=${()=>setCol(c)} style=${{width:20,height:20,borderRadius:'50%',background:cv(c),border:col===c?'2px solid var(--ink)':'1px solid var(--rule)',cursor:'pointer',padding:0}}></button>`)}</div>
      <button class="btn sm">Add</button></form>
  </div>`;
}


export {LENSES,lensFill,LEGEND,Atlas,AtlasPanel};
