import React,{useState,useEffect,useLayoutEffect,useMemo,useRef} from 'react';
import {flushSync} from 'react-dom';
import {html} from '../lib/html.js';
import {ago,avg,clamp,first,hash,r2} from '../lib/helpers.js';
import {layout,rad} from '../lib/layout.js';
import {COLORS,cv,TRAJ_D,FREQ_N,REL_L,CONN_S,DIMS,STAGES} from '../lib/vocab.js';
import {circleColor} from '../ui/atoms.js';

/* The Atlas as a living painting.
   Distance = closeness · size = significance · pigment = circle · luminosity = warmth.
   Circles are pools of pigment that reshape as people move. Everything else appears on request. */

const LENSES=[['closeness','Closeness','How close each person feels'],['trust','Trust','Distance shows trust instead'],['proximity','Proximity','Where people live, from your home outward'],['rhythm','Rhythm','How often you’re in touch, and how often you’d like to be'],['reciprocity','Reciprocity','Who reaches out'],['trajectory','Intentions','What you want for each relationship'],['momentum','Momentum','Which relationships are gathering or slowing']];
const RING_WORD=c=>c>=.8?'Inner circle':c>=.6?'Close':c>=.35?'Familiar':'At the edge';
const closeFromR=r=>clamp(1-(r-58)/350,.05,1);
const buzz=(s,ms=8)=>{if((s.prefs||{}).haptics===false)return;try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};

/* Paint one circle's pool of pigment to an offscreen canvas.
   Many jittered radial washes give a soft, irregular watercolour edge without SVG filters,
   so panning and breathing never re-rasterise it. */
const POOL_W=1400,POOL_SCALE=.55;
const hexRgb=h=>{h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return [(n>>16)&255,(n>>8)&255,n&255]};
/* All pools in one image: pigments multiply where circles overlap (screen in dark mode), computed once, not per frame. */
function paintPools(groups,dark,focus){
  const c=document.createElement('canvas');c.width=c.height=Math.round(POOL_W*POOL_SCALE);const g=c.getContext('2d');
  g.scale(POOL_SCALE,POOL_SCALE);g.translate(POOL_W/2,POOL_W/2);g.globalCompositeOperation=dark?'screen':'multiply';
  const css=getComputedStyle(document.documentElement);
  for(const {id,color,pts} of groups){const [R,G,B]=hexRgb(css.getPropertyValue('--'+color).trim()||'#888888');const a=(dark?1.9:1.25)*(focus&&focus!==id?.18:1);
  const wash=(x,y,rad,al)=>{const gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,`rgba(${R},${G},${B},${al*a})`);gr.addColorStop(.55,`rgba(${R},${G},${B},${al*.78*a})`);gr.addColorStop(.85,`rgba(${R},${G},${B},${al*.3*a})`);gr.addColorStop(1,`rgba(${R},${G},${B},0)`);g.fillStyle=gr;g.beginPath();g.arc(x,y,rad,0,Math.PI*2);g.fill()};
  // one pool centred on the circle's people…
  const cx=pts.reduce((t,q)=>t+q.x,0)/pts.length,cy=pts.reduce((t,q)=>t+q.y,0)/pts.length;
  const reach=Math.max(...pts.map(q=>Math.hypot(q.x-cx,q.y-cy)+q.rr));wash(cx,cy,reach+60,.12);
  // …with soft bumps where each person sits, so the edge follows the group organically
  for(const q of pts)for(let k=0;k<2;k++){const h1=hash(q.p.id+'x'+k),h2=hash(q.p.id+'y'+k);wash(q.x+(h1-.5)*14,q.y+(h2-.5)*14,q.rr+34+k*10,.05)}}
  return c.toDataURL('image/png');
}
const isDark=()=>{const t=document.documentElement.getAttribute('data-theme');return t?t==='dark':matchMedia('(prefers-color-scheme: dark)').matches};

const curve=(a,b)=>{const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,nx=-(b.y-a.y)*.12,ny=(b.x-a.x)*.12;return `M${a.x} ${a.y}Q${mx+nx} ${my+ny} ${b.x} ${b.y}`};
/* A person's relationship signature, drawn as their node.
   Disc: circle pigment, brighter when warmer (hollow when warmth is unknown).
   Rays: one per quality, clockwise from warmth at the top; length = strength; a dot = not yet known.
   Inner rings: relationship stage. Quiet stretches soften the whole signature. */
function Sig({p,r,col,quiet,unknown}){
  const w=typeof p.dims.warmth==='number'?p.dims.warmth:null;const si=STAGES.indexOf(p.stage);const rings=p.stage==='Dormant connection'?1:Math.max(1,Math.min(si+1,5));
  const r0=r+2.5,len=Math.max(7,r*.95),n=DIMS.length;
  return html`<g opacity=${quiet?.55:1}>
    ${DIMS.map((d,i)=>{const a=-Math.PI/2+i*Math.PI*2/n,v=p.dims[d.k];const cx=Math.cos(a),cy=Math.sin(a);
      return v==null?html`<circle key=${d.k} cx=${cx*(r0+3.5)} cy=${cy*(r0+3.5)} r="1.5" class="sig-dot" style=${{fill:`color-mix(in oklab, var(--${col}), var(--ink) 25%)`}}/>`
        :html`<line key=${d.k} x1=${cx*r0} y1=${cy*r0} x2=${cx*(r0+v*len)} y2=${cy*(r0+v*len)} class="sig-ray" style=${{stroke:`color-mix(in oklab, var(--${col}), var(--ink) 35%)`}}/>`})}
    <circle class="sig-disc" r=${r} style=${w==null?{fill:`color-mix(in oklab, var(--${col}) 52%, var(--bg))`,stroke:cv(col)}:{fill:`color-mix(in oklab, var(--${col}) ${Math.round(38+w*62)}%, var(--bg))`}} stroke-width=${w==null?1.2:0} stroke-dasharray=${unknown?'2 2.5':null}/>
    ${Array.from({length:rings},(_,i)=>html`<circle key=${i} r=${r*(1-(i+1)/(rings+1))} fill="none" class="sig-ring" style=${{stroke:`color-mix(in oklab, var(--${col}), var(--ink) ${w==null?45:10}%)`,opacity:w==null?.6:.55}}/>`)}
  </g>`;
}
function tint(s,p,st,lens){
  if(lens==='momentum')return st.mom>.12?'moss':st.mom<-.12?'peri':'slate';
  if(lens==='trajectory'){const t=p.traj;return ['closer','outside','integrate','time','repair','introduce'].includes(t)?'moss':t==='reconnect'?'amber':['boundaries','distance'].includes(t)?'peri':'slate'}
  if(lens==='reciprocity')return st.inits.length<2?'slate':st.share>.66?'ox':st.share<.34?'teal':'ochre';
  const c=circleColor(s,p);return c==='ink-3'?'slate':c;
}

function Atlas({ui}){
  const {s,ST,byId}=ui;
  const k0=typeof innerWidth!=='undefined'&&innerWidth<640?1.45:1;
  const [lens,setLens]=useState('closeness');
  const [view,setView]=useState({k:k0,x:0,y:0});
  const [sel,setSel]=useState(null);
  const [focus,setFocus]=useState(null);
  const [draw,setDraw]=useState(false);
  const [ghost,setGhost]=useState(null);
  const [edge,setEdge]=useState(null);
  const [menu,setMenu]=useState(null);
  const [past,setPast]=useState(false);
  const [dragPos]=useState(null);
  const [dragWord,setDragWord]=useState(null);
  const [ripple,setRipple]=useState(null);
  const [newEdge,setNewEdge]=useState(null);
  const gRef=useRef(),viewRef=useRef(null),commitT=useRef(0),wrapRef=useRef(),boxRef=useRef(),committed=useRef(null);
  const svgRef=useRef(),ptr=useRef(new Map()),drag=useRef(null),raf=useRef(0),born=useRef(Date.now());
  const mem=useRef({});
  const pos=useMemo(()=>layout(s,ST,lens,past,mem.current),[s.people,s.circles,s.pins,s.connections,s.ix,lens,past,ST]);
  if(!viewRef.current)viewRef.current=view;
  if(!committed.current)committed.current=view;
  /* During a gesture the whole map moves as one composited layer (no repaint); real coordinates settle on release. */
  const applyView=v=>{viewRef.current=v;const c=committed.current,w=wrapRef.current;if(!w)return;const {sc,ox,oy}=geom();const A=v.k/c.k;
    const bx=ox+(v.x+500)*sc-A*(ox+(c.x+500)*sc),by=oy+(v.y+500)*sc-A*(oy+(c.y+500)*sc);w.style.transform=`translate(${bx}px,${by}px) scale(${A})`};
  const commitView=()=>setView({...viewRef.current});
  useLayoutEffect(()=>{viewRef.current=view;committed.current=view;if(wrapRef.current)wrapRef.current.style.transform=''},[view]);
  const P=id=>dragPos&&dragPos.id===id&&pos[id]?{...pos[id],x:dragPos.x,y:dragPos.y}:pos[id];
  const neighbors=useMemo(()=>{const m=new Set();if(sel)s.connections.forEach(c=>{if(c[0]===sel)m.add(c[1]);if(c[1]===sel)m.add(c[0])});return m},[sel,s.connections]);
  const geom=()=>{const r=(boxRef.current||svgRef.current).getBoundingClientRect();const sc=Math.min(r.width,r.height)/1000;return {r,sc,ox:(r.width-1000*sc)/2,oy:(r.height-1000*sc)/2}};
  const toWorld=(cx,cy)=>{const {r,sc,ox,oy}=geom();const v=viewRef.current;return {x:((cx-r.left-ox)/sc-500-v.x)/v.k,y:((cy-r.top-oy)/sc-500-v.y)/v.k}};
  const toScreen=(wx,wy)=>{const {sc,ox,oy}=geom();const v=viewRef.current;return {x:ox+(wx*v.k+v.x+500)*sc,y:oy+(wy*v.k+v.y+500)*sc}};
  useEffect(()=>{const el=svgRef.current;if(!el)return;const f=e=>{e.preventDefault();const v=viewRef.current;applyView({...v,k:clamp(v.k*(e.deltaY<0?1.1:1/1.1),.5,3.4)});clearTimeout(commitT.current);commitT.current=setTimeout(commitView,160)};el.addEventListener('wheel',f,{passive:false});return()=>el.removeEventListener('wheel',f)},[]);
  useEffect(()=>()=>cancelAnimationFrame(raf.current),[]);

  /* soft resistance: the node follows the finger through a damped spring, not 1:1 */
  const springLoop=()=>{const d=drag.current;if(!d||d.type!=='node')return;const c=d.cur,t=d.target;c.vx=(c.vx+(t.x-c.x)*.16)*.62;c.vy=(c.vy+(t.y-c.y)*.16)*.62;c.x+=c.vx;c.y+=c.vy;
    if(!d.el){d.el=svgRef.current.querySelector(`[data-id="${d.id}"] .mv`);d.el&&d.el.classList.add('held');d.edges=[...svgRef.current.querySelectorAll(`path[data-a="${d.id}"],path[data-b="${d.id}"]`)]}
    if(d.el)d.el.style.transform=`translate(${c.x}px,${c.y}px)`;
    for(const p of d.edges){const other=p.getAttribute('data-a')===d.id?p.getAttribute('data-b'):p.getAttribute('data-a');const o=pos[other];if(!o)continue;const a=p.getAttribute('data-a')===d.id?c:o,b=p.getAttribute('data-a')===d.id?o:c;p.setAttribute('d',curve(a,b))}
    const w=RING_WORD(closeFromR(Math.hypot(c.x,c.y)));if(w!==d.word){d.word=w;setDragWord({name:first(byId[d.id]),word:w})}
    raf.current=requestAnimationFrame(springLoop)};

  const down=e=>{if(menu)setMenu(null);boxRef.current&&boxRef.current.classList.add('gesturing');const el=svgRef.current;el.setPointerCapture(e.pointerId);ptr.current.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const nid=e.target.closest&&e.target.closest('[data-id]')?.getAttribute('data-id');const eid=e.target.closest&&e.target.closest('[data-edge]')?.getAttribute('data-edge');
    if(ptr.current.size===2){const [a,b]=[...ptr.current.values()];drag.current={type:'pinch',d0:Math.hypot(a.x-b.x,a.y-b.y),k0:viewRef.current.k};return}
    if(draw&&nid){const q=pos[nid];drag.current={type:'draw',id:nid};setGhost({from:nid,x:q.x,y:q.y});return}
    if(nid&&!past&&lens==='closeness'){const q=pos[nid];drag.current={type:'node',id:nid,sx:e.clientX,sy:e.clientY,moved:false,start:{...q},cur:{x:q.x,y:q.y,vx:0,vy:0},target:{x:q.x,y:q.y},w0:toWorld(e.clientX,e.clientY)};return}
    drag.current={type:'pan',id:nid,edge:eid,sx:e.clientX,sy:e.clientY,v:{...viewRef.current},moved:false,cid:e.target.closest&&e.target.closest('[data-c]')?.getAttribute('data-c')}};
  const move=e=>{if(!ptr.current.has(e.pointerId))return;ptr.current.set(e.pointerId,{x:e.clientX,y:e.clientY});const d=drag.current;if(!d)return;
    if(d.type==='pinch'){const [a,b]=[...ptr.current.values()];if(!b)return;applyView({...viewRef.current,k:clamp(d.k0*Math.hypot(a.x-b.x,a.y-b.y)/d.d0,.5,3.4)});return}
    if(d.type==='draw'){const w=toWorld(e.clientX,e.clientY);setGhost(g=>g&&{...g,x:w.x,y:w.y});return}
    const dx=e.clientX-d.sx,dy=e.clientY-d.sy;if(!d.moved&&Math.hypot(dx,dy)>5){d.moved=true;if(d.type==='node'){setSel(null);raf.current=requestAnimationFrame(springLoop)}}if(!d.moved)return;
    if(d.type==='pan'){const {sc}=geom();applyView({...d.v,x:d.v.x+dx/sc,y:d.v.y+dy/sc})}
    else if(d.type==='node'){const w=toWorld(e.clientX,e.clientY);d.target={x:d.start.x+(w.x-d.w0.x),y:d.start.y+(w.y-d.w0.y)}}};
  const up=e=>{ptr.current.delete(e.pointerId);if(!ptr.current.size&&boxRef.current)boxRef.current.classList.remove('gesturing');const d=drag.current;if(!d)return;if(d.type==='pinch'){if(!ptr.current.size){drag.current=null;commitView()}return}drag.current=null;if(d.type==='pan'&&d.moved)commitView();cancelAnimationFrame(raf.current);
    if(d.type==='draw'){setGhost(null);const hit=document.elementFromPoint(e.clientX,e.clientY);const to=hit&&hit.closest&&hit.closest('[data-id]')?.getAttribute('data-id');
      if(to&&to!==d.id){const ex=s.connections.findIndex(c=>(c[0]===d.id&&c[1]===to)||(c[0]===to&&c[1]===d.id));
        if(ex<0){ui.upd(n=>{n.connections.push([d.id,to,.4,{s:'friendly',type:null,mode:null}])});setNewEdge(d.id+to);setEdge(s.connections.length);buzz(s,12)}else setEdge(ex)}return}
    if(d.type==='node'){if(!d.moved){choose(d.id);return}
      const {x,y}=d.cur;const c=r2(closeFromR(Math.hypot(x,y))),p=byId[d.id],was=typeof p.close==='number'?p.close:null;
      ui.upd(n=>{n.pins={};const q=n.people.find(z=>z.id===d.id);q.close=c;q.manual.close=true});
      if(d.el)d.el.classList.remove('held');setDragWord(null);buzz(s,10);
      ui.setToast(was==null?`${first(p)} placed: ${RING_WORD(c).toLowerCase()}.`:c>was+.04?`${first(p)} feels closer now.`:c<was-.04?`${first(p)} has moved outward.`:`${first(p)} settled.`);return}
    if(d.moved)return;
    if(d.edge!=null){setEdge(+d.edge);setSel(null);return}
    if(d.id){choose(d.id);return}
    setEdge(null);
    if(sel){setSel(null);return}
    setFocus(d.cid&&d.cid!==focus?d.cid:null)};
  const choose=id=>{setEdge(null);if(draw)return;setSel(id);const q=pos[id];setRipple({x:q.x,y:q.y,key:Date.now(),r:q.rr});buzz(s,6)};
  const open=id=>{const go=()=>ui.go('person',id);if(document.startViewTransition&&(s.prefs||{}).motion!=='reduced')document.startViewTransition(()=>flushSync(go));else go()};

  const visible=s.people.filter(p=>pos[p.id]);
  const poolImg=useMemo(()=>{const groups=s.circles.map(c=>({id:c.id,color:c.color,pts:visible.filter(p=>p.circles.includes(c.id)).map(p=>({...pos[p.id],p}))})).filter(g=>g.pts.length);return groups.length?paintPools(groups,isDark(),focus):null},[pos,s.circles,focus]);
  const inFocus=p=>!focus||(focus==='_'?!p.circles.length:p.circles.includes(focus));
  const pools=s.circles.map(c=>{const m=visible.filter(p=>p.circles.includes(c.id));if(!m.length)return null;const pts=m.map(p=>({...P(p.id),p}));const cx=avg(pts.map(q=>q.x)),cy=avg(pts.map(q=>q.y));
    const top=Math.min(...pts.map(q=>q.y-q.rr*2-12));return {c,pts,cx,cy,top,r:Math.max(70,...pts.map(q=>Math.hypot(q.x-cx,q.y-cy)+q.rr+40))}}).filter(Boolean);
  const layersRef=useRef([]);
  const poolLayers=useMemo(()=>{if(!poolImg)return [];const L=layersRef.current;if(L[L.length-1]!==poolImg)layersRef.current=[...L.slice(-1),poolImg];return layersRef.current},[poolImg]);
  const selP=sel&&byId[sel],selS=sel&&ST[sel];
  const showLabel=(p,r)=>view.k>1.3||r>=15||p.id===sel||neighbors.has(p.id)||(dragPos&&dragPos.id===p.id);
  const fresh=Date.now()-born.current<1200;
  const E=edge!=null&&s.connections[edge];
  const edgeAt=E&&P(E[0])&&P(E[1])&&svgRef.current?toScreen((P(E[0]).x+P(E[1]).x)/2,(P(E[0]).y+P(E[1]).y)/2):null;
  const lensNote={closeness:'Size is significance. Brighter means warmer; a hollow centre means warmth isn’t known yet. Faint dotted threads are loose ties.',trust:'People whose trust you haven’t described wait at the outer edge.',proximity:'Compare with Closeness: who is near but not close, and far but dear.',rhythm:'Rings show how often you’re in touch. The dotted amber ring is how often you’d like to be.',reciprocity:'Oxblood: mostly you reach out. Teal: mostly them. Ochre: both. A darker wedge shows their share.',trajectory:'Dotted circles show where you’d like each relationship to sit.',momentum:'Green is gathering, blue is slowing, slate is steady.'}[lens];

  return html`<div class="atlas painterly" ref=${boxRef}>
    <div class="mapwrap" ref=${wrapRef}><svg class="map" ref=${svgRef} viewBox="-500 -500 1000 1000" preserveAspectRatio="xMidYMid meet" onPointerDown=${down} onPointerMove=${move} onPointerUp=${up} onPointerCancel=${up} role="img" aria-label="Your Atlas. People are placed by how close they feel; drag to move them.">
      <defs>
        ${[...COLORS,'slate'].map(c=>html`<radialGradient key=${c} id=${'nd-'+c} cx=".36" cy=".32" r=".75"><stop offset="0" style=${{stopColor:`color-mix(in oklab, var(--${c}), white 55%)`}}/><stop offset=".55" style=${{stopColor:cv(c)}}/><stop offset="1" style=${{stopColor:`color-mix(in oklab, var(--${c}), black 28%)`}}/></radialGradient>`)}
        <radialGradient id="shade"><stop offset=".55" style=${{stopColor:'var(--ink)',stopOpacity:.18}}/><stop offset="1" style=${{stopColor:'var(--ink)',stopOpacity:0}}/></radialGradient>
        <radialGradient id="pearl" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#FFFDF7"/><stop offset=".6" stop-color="#E9E1D0"/><stop offset="1" stop-color="#B5AC98"/></radialGradient>
        <radialGradient id="glow"><stop offset="0" style=${{stopColor:'var(--amber)',stopOpacity:.18}}/><stop offset="1" style=${{stopColor:'var(--amber)',stopOpacity:0}}/></radialGradient>
      </defs>
      <g ref=${gRef} transform=${`translate(${view.x} ${view.y}) scale(${view.k})`}>
        <circle r="300" fill="url(#glow)"/>
        <g class="pools">${poolLayers.map((src,i)=>html`<image key=${src.length+":"+src.slice(-24)} class=${"pool-img"+(i===poolLayers.length-1?" pool-in":" pool-out")} href=${src} x=${-POOL_W/2} y=${-POOL_W/2} width=${POOL_W} height=${POOL_W}/>`)}
          ${pools.map(t=>html`<circle key=${'h'+t.c.id} data-c=${t.c.id} cx=${t.cx} cy=${t.cy} r=${t.r} fill="transparent"/>`)}</g>
        ${pools.map(t=>(view.k>.85||focus===t.c.id)&&html`<text key=${'l'+t.c.id} class="pool-name" x=${t.cx} y=${t.top-6} text-anchor="middle" style=${{fill:`color-mix(in oklab, var(--${t.c.color}), var(--ink) 40%)`,opacity:focus&&focus!==t.c.id?.2:.9}}>${t.c.name}</text>`)}
        <g class="edges">${s.connections.map((c,i)=>{const a=P(c[0]),b=P(c[1]);if(!a||!b)return null;const A=byId[c[0]],B=byId[c[1]];const hi=sel&&(c[0]===sel||c[1]===sel);const off=(A&&!inFocus(A))||(B&&!inFocus(B));
          const sv=c[2],m=c[3]||{};const loose=sv==null||sv<=.25||m.mode==='viame';const d=curve(a,b);
          return html`<g key=${c[0]+c[1]} class=${'edge'+(newEdge===c[0]+c[1]?' emerge':'')} style=${{opacity:off?.06:sel&&!hi?.12:edge===i?1:hi?.95:.6}}>
            <path d=${d} data-a=${c[0]} data-b=${c[1]} fill="none" class="edge-line" pathLength="1" style=${{stroke:m.type==='strained'?'var(--ox)':'var(--ink-2)'}} stroke-width=${.8+(sv??.2)*3.2} stroke-linecap="round" stroke-dasharray=${loose?'.004 .022':null} opacity=${loose?.75:.45}/>
            <path d=${d} data-edge=${i} data-a=${c[0]} data-b=${c[1]} fill="none" stroke="transparent" stroke-width="18"/></g>`})}</g>
        ${ghost&&P(ghost.from)&&html`<path class="ghost" d=${`M${P(ghost.from).x} ${P(ghost.from).y}L${ghost.x} ${ghost.y}`} fill="none" style=${{stroke:'var(--ink)'}} stroke-width="2" stroke-linecap="round"/>`}
        ${lens==='trajectory'&&visible.map(p=>{const q=P(p.id),dd=TRAJ_D[p.traj];if(!dd||typeof p.close!=='number')return null;const r0=Math.hypot(q.x,q.y)||1,r1=rad(clamp(p.close+dd)),tx=q.x/r0*r1,ty=q.y/r0*r1;
          return html`<g key=${'t'+p.id} class="whisper" style=${{opacity:inFocus(p)?.85:.1}}><path d=${`M${q.x} ${q.y}L${tx} ${ty}`} style=${{stroke:'var(--ink-3)'}} stroke-width="1" stroke-dasharray="1 5" stroke-linecap="round"/><circle cx=${tx} cy=${ty} r=${q.rr} fill="none" style=${{stroke:'var(--ink-3)'}} stroke-width="1" stroke-dasharray="1 5" stroke-linecap="round"/></g>`})}
        ${ripple&&html`<g key=${ripple.key} style=${{transform:`translate(${ripple.x}px,${ripple.y}px)`}}><circle class="ripple" r=${ripple.r+4} fill="none" style=${{stroke:'var(--ink)'}} stroke-width="1.2"/><circle class="ripple r2" r=${ripple.r+4} fill="none" style=${{stroke:'var(--ink)'}} stroke-width="1"/></g>`}
        <g class="nodes">${visible.map((p,i)=>{const q=P(p.id),st=ST[p.id],r=q.rr,col=tint(s,p,st,lens);const w=typeof p.dims.warmth==='number'?p.dims.warmth:null;const isSel=sel===p.id,isN=neighbors.has(p.id);
          const o=!inFocus(p)?.14:sel&&!isSel&&!isN?.4:1;const dragging=dragPos&&dragPos.id===p.id;const rh=p.rhythm||{};
          const ring=n=>n>=12?3:n>=4?2:n>=1?1:0;
          return html`<g key=${p.id} class="node" data-id=${p.id} style=${{opacity:o}}>
            <g class=${'mv'+(dragging?' held':'')} style=${{transform:`translate(${q.x}px,${q.y}px)`}}>
            <g class="bloom" style=${{animationDelay:fresh?`${i*55}ms`:'0ms'}}>
            <g class=${isN&&sel?'answer':''} style=${{animationDelay:`${160+hash(p.id)*240}ms`}}>
            <g class="breathe" style=${{animationDelay:`${-hash(p.id)*6}s`,animationDuration:`${5.5+hash(p.id+'b')*3}s`}}>
              <${Sig} p=${p} r=${r} col=${col} quiet=${st.quiet} unknown=${q.unknown}/>
              ${lens==='reciprocity'&&st.inits.length>=2&&html`<path d=${(()=>{const t=1-st.share,a=t*Math.PI*2;if(t>=.999)return `M0 ${-r}A${r} ${r} 0 1 1 -.01 ${-r}Z`;return `M0 0L0 ${-r}A${r} ${r} 0 ${a>Math.PI?1:0} 1 ${Math.sin(a)*r} ${-Math.cos(a)*r}Z`})()} style=${{fill:'var(--ink)'}} opacity=".3"/>`}
              ${lens==='rhythm'&&(()=>{const a=ring(rh.freq?FREQ_N[rh.freq]:st.freq),dd=rh.desired?ring(FREQ_N[rh.desired]):null;return html`<g>${Array.from({length:a},(_,k)=>html`<circle key=${k} r=${r+5+k*5} fill="none" style=${{stroke:cv(col)}} stroke-width="1.6" opacity=${.5-k*.12}/>`)}${dd!=null&&dd>a&&html`<circle r=${r+5+(dd-1)*5} fill="none" style=${{stroke:'var(--amber)'}} stroke-width="1.4" stroke-dasharray="1 4" stroke-linecap="round"/>`}</g>`})()}
            </g></g></g>
            ${showLabel(p,r)&&html`<text class="nm" y=${r+3+Math.max(7,r*.95)+13} text-anchor="middle">${first(p)}</text>`}
            ${dragging&&html`<text class="nm hint-word" y=${-r-10} text-anchor="middle">${RING_WORD(closeFromR(Math.hypot(q.x,q.y)))}</text>`}
            </g></g>`})}</g>
        <g aria-hidden="true" class="you"><circle r="30" fill="url(#glow)"/><circle r="15" fill="url(#pearl)"/><text y="32" text-anchor="middle" class="nm" style=${{fontStyle:'italic',fontFamily:'var(--serif)',fontSize:'15px'}}>you</text></g>
      </g>
    </svg></div>

    <div class="atlas-q">
      <button class="qbtn" aria-expanded=${menu==='lens'} onClick=${()=>setMenu(menu==='lens'?null:'lens')}>${LENSES.find(l=>l[0]===lens)[1]} <span aria-hidden="true">⌄</span></button>
      <button class=${'qbtn'+(draw?' on':'')} aria-pressed=${draw} onClick=${()=>{setDraw(!draw);setSel(null);if(!draw)ui.setToast('Drag from one person to another to connect them.')}}>${draw?'Done':'Draw'}</button>
      <button class="qbtn" aria-label="More" aria-expanded=${menu==='more'} onClick=${()=>setMenu(menu==='more'?null:'more')}>···</button>
    </div>
    ${dragWord&&html`<div class="qbtn focus-pill drag-word" role="status">${dragWord.name} · <i>${dragWord.word}</i></div>`}
    ${focus&&html`<button class="qbtn focus-pill" onClick=${()=>setFocus(null)}>${focus==='_'?'No circle':(s.circles.find(c=>c.id===focus)||{}).name} · show all</button>`}
    ${menu==='lens'&&html`<div class="menu-pop" role="menu">${LENSES.map(([k,l,d])=>html`<button key=${k} role="menuitemradio" aria-checked=${lens===k} onClick=${()=>{setLens(k);setMenu(null);setSel(null)}}><b>${l}</b><span>${d}</span></button>`)}
      <p class="small muted" style=${{padding:'8px 6px 2px'}}>${lensNote}</p></div>`}
    ${menu==='more'&&html`<${MorePanel} ui=${ui} focus=${focus} setFocus=${f=>{setFocus(f);setMenu(null)}} past=${past} setPast=${v=>{setPast(v);setSel(null)}} close=${()=>setMenu(null)}/>`}
    ${E&&edgeAt&&html`<${EdgePop} ui=${ui} c=${E} at=${edgeAt} close=${()=>{setEdge(null);setNewEdge(null)}}/>`}
    ${selP&&!past&&html`<div class="pv" role="region" aria-label=${`About ${selP.name}`} key=${sel}>
      <div style=${{display:'flex',justifyContent:'space-between',alignItems:'baseline',gap:10}}><h2 class="pv-name">${selP.name}</h2><button class="x" style=${{width:30,height:30,border:0}} onClick=${()=>setSel(null)} aria-label="Close">✕</button></div>
      <p class="pv-sub">${[...(selP.types||[]).slice(0,2).map(t=>REL_L[t]||t),selP.season].filter(Boolean).join(' · ')}</p>
      <p class="pv-line">${selS.last?`${selS.last.what}, ${ago(selS.since)}.`:typeof selP.close==='number'?`${RING_WORD(selP.close)}.`:'Closeness not set yet.'}${neighbors.size?` Knows ${[...neighbors].slice(0,3).map(id=>first(byId[id])).join(', ')}.`:''}</p>
      <div class="row"><button class="btn sm" onClick=${()=>open(selP.id)}>Open</button><button class="btn sm quiet" onClick=${()=>ui.log({people:[selP.id]})}>Log a moment</button></div></div>`}
    ${!selP&&!E&&!menu&&!focus&&!past&&lens==='closeness'&&html`<p class="atlas-hint">Tap someone to see them. Drag to move them closer or further. Tap a pool of colour to focus on that circle.</p>`}
    ${!selP&&!menu&&lens!=='closeness'&&!past&&html`<p class="atlas-hint">${lensNote}</p>`}
    ${past&&html`<p class="atlas-hint">A year ago. ${s.people.filter(p=>p.closePast==null).length} people here today hadn’t arrived yet. <button class="link" onClick=${()=>setPast(false)}>Back to now</button></p>`}
  </div>`;
}

function EdgePop({ui,c,at,close}){
  const {s,byId}=ui;const A=byId[c[0]],B=byId[c[1]];const cur=(c[3]&&c[3].s)||'unknown';
  const set=k=>{ui.upd(n=>{const x=n.connections.find(z=>z[0]===c[0]&&z[1]===c[1]);if(!x)return;const v=CONN_S.find(z=>z[0]===k);x[2]=v?v[2]:null;x[3]={...(x[3]||{}),s:k}});buzz(s,6)};
  if(!A||!B)return null;
  const W=typeof innerWidth!=='undefined'?innerWidth:400;
  return html`<div class="edge-pop" style=${{left:clamp(at.x,130,W-130),top:clamp(at.y,90,99999)}} role="dialog" aria-label=${`Connection between ${A.name} and ${B.name}`}>
    <div class="small"><b>${first(A)}</b> and <b>${first(B)}</b></div>
    <div class="strength" role="radiogroup" aria-label="Strength">${CONN_S.filter(z=>z[2]!=null).map(([k,l,v])=>html`<button key=${k} role="radio" aria-checked=${cur===k} aria-label=${l} title=${l} onClick=${()=>set(k)}><i style=${{width:6+v*14,height:6+v*14}}></i></button>`)}</div>
    <div class="small muted" style=${{textAlign:'center'}}>${(CONN_S.find(z=>z[0]===cur)||[0,'Strength unknown'])[1]}</div>
    <div class="row" style=${{justifyContent:'space-between'}}><button class="link small" onClick=${()=>{close();ui.setSheet({t:'conn',a:c[0],b:c[1]})}}>Kind and details</button><button class="link small muted" onClick=${()=>{ui.upd(n=>{n.connections=n.connections.filter(z=>!(z[0]===c[0]&&z[1]===c[1]))});close();ui.setToast('Connection removed.')}}>Remove</button></div>
    <button class="x" style=${{position:'absolute',top:6,right:6,width:26,height:26,border:0}} onClick=${close} aria-label="Close">✕</button>
  </div>`;
}

function MorePanel({ui,focus,setFocus,past,setPast,close}){
  const {s}=ui;const [nm,setNm]=useState('');
  const used=new Set(s.circles.map(c=>c.color));const col=COLORS.find(c=>!used.has(c))||COLORS[s.circles.length%COLORS.length];
  return html`<div class="menu-pop wide" role="menu">
    <div class="small muted" style=${{padding:'2px 6px 6px'}}>Focus on a circle</div>
    <div class="row" style=${{padding:'0 6px 10px'}}>${s.circles.map(c=>html`<button key=${c.id} class="chip sm" aria-pressed=${focus===c.id} onClick=${()=>setFocus(focus===c.id?null:c.id)}><span class="dot" style=${{background:cv(c.color)}}></span>${c.name}</button>`)}
      ${s.people.some(p=>!p.circles.length)&&html`<button class="chip sm" aria-pressed=${focus==='_'} onClick=${()=>setFocus(focus==='_'?null:'_')}>No circle</button>`}</div>
    <form class="row" style=${{padding:'0 6px 10px',flexWrap:'nowrap'}} onSubmit=${e=>{e.preventDefault();if(!nm.trim())return;ui.upd(n=>{n.circles.push({id:'c'+(n.nextId++),name:nm.trim(),color:col})});ui.setToast(`“${nm.trim()}” added. Add people to it from their profile.`);setNm('')}}>
      <input id="newcircle" type="text" placeholder="New circle" value=${nm} onChange=${e=>setNm(e.target.value)}/><button class="btn sm quiet">Add</button></form>
    ${s.people.some(p=>p.closePast!=null)&&html`<button onClick=${()=>{setPast(!past);close()}}><b>${past?'Back to now':'A year ago'}</b><span>${past?'':'How your world looked last year'}</span></button>`}
    ${Object.keys(s.pins).length>0&&html`<button onClick=${()=>{ui.upd(n=>{n.pins={}});close();ui.setToast('Everyone has settled. Closeness is kept.')}}><b>Let everyone settle</b><span>Clear hand placement</span></button>`}
  </div>`;
}
export {Atlas};
