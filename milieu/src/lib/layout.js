import {hash} from './helpers.js';

/* The Atlas lays itself out as a small living system.
   1. Closeness to you      → distance from the centre (or trust / proximity in those lenses)
   2. Circle membership     → people gather toward their circle's anchor; a bridge sits between anchors
   3. Ties between circles  → circles that share people, friendships or recent time together drift
                              toward each other around the centre; unrelated circles drift apart
   Every run starts from the previous positions, so changes appear as slow, meaningful drift. */

const rad=c=>58+(1-c)*350;
function nodeR(p,st,lens){if(lens==='connect')return 6+Math.min(st.deg,5)*3.2;return 7+(typeof p.signif==='number'?p.signif:.3)*13}
const DISTV={home:1,near:.85,city:.65,region:.4,far:.2,abroad:.08};
function lensVal(p,lens,past){if(past)return p.closePast;if(lens==='proximity')return DISTV[p.rhythm&&p.rhythm.distance]??null;if(lens==='trust')return typeof p.dims.trust==='number'?p.dims.trust:null;return typeof p.close==='number'?p.close:null}

/* How strongly each pair of circles is woven together. */
function circleTies(s){
  const ids=s.circles.map(c=>c.id),W={};const key=(a,b)=>a<b?a+'|'+b:b+'|'+a;
  const add=(a,b,w)=>{if(a===b)return;const k=key(a,b);W[k]=(W[k]||0)+w};
  const byId=Object.fromEntries(s.people.map(p=>[p.id,p]));
  for(const p of s.people)for(let i=0;i<p.circles.length;i++)for(let j=i+1;j<p.circles.length;j++)add(p.circles[i],p.circles[j],2.5); // shared members
  for(const c of s.connections){const A=byId[c[0]],B=byId[c[1]];if(!A||!B)continue;const w=(c[2]??.3);for(const a of A.circles)for(const b of B.circles)add(a,b,w)}  // friendships across circles
  const T=s.today;for(const i of s.ix||[]){if(!i.date||i.date>T)continue;const age=(new Date(T)-new Date(i.date))/864e5;if(age>90)continue;
    const cs=[...new Set(i.people.flatMap(id=>(byId[id]||{circles:[]}).circles))];for(let a=0;a<cs.length;a++)for(let b=a+1;b<cs.length;b++)add(cs[a],cs[b],.6*(1-age/90))} // time spent together across circles
  return {ids,W,get:(a,b)=>W[key(a,b)]||0};
}

/* Place circle anchors on the unit circle: tied circles attract, all circles gently repel. */
function anchors(s,prev){
  const {ids,get}=circleTies(s);const n=ids.length;
  const P=ids.map((id,i)=>{const pa=prev&&prev[id];const a=pa!=null?pa:i/Math.max(n,1)*Math.PI*2-Math.PI/2;return {id,x:Math.cos(a),y:Math.sin(a)}});
  for(let it=0;it<140;it++){
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const A=P[i],B=P[j];const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.001;
      const w=get(A.id,B.id);const f=w*.012*d-.018/(d*d+.05);A.x+=dx/d*f;A.y+=dy/d*f;B.x-=dx/d*f;B.y-=dy/d*f}
    for(const A of P){const d=Math.hypot(A.x,A.y)||.001;A.x/=d;A.y/=d}}
  return Object.fromEntries(P.map(A=>[A.id,Math.atan2(A.y,A.x)]));
}

function layout(s,ST,lens,past,mem){
  mem=mem||{};
  const ppl=s.people.filter(p=>!past||p.closePast!=null);
  const anc=anchors(s,mem.anchors);
  const byId=Object.fromEntries(ppl.map(p=>[p.id,p]));
  const N=ppl.map(p=>{
    const v=lensVal(p,lens,past);const tr=v==null?rad(0)+28:rad(v);
    let ax=0,ay=0;for(const c of p.circles){if(anc[c]==null)continue;ax+=Math.cos(anc[c]);ay+=Math.sin(anc[c])}
    let ta;if(ax||ay)ta=Math.atan2(ay,ax);else ta=hash(p.id)*Math.PI*2; // no circle: their own quiet place
    const spread=(hash(p.id+'s')-.5)*.55;ta+=spread;
    const prev=mem.pos&&mem.pos[p.id];const start=prev||{x:Math.cos(ta)*tr,y:Math.sin(ta)*tr};
    return {id:p.id,tr,ta,unknown:v==null,x:start.x,y:start.y,rr:nodeR(p,ST[p.id],lens),bridge:p.circles.length>1}});
  const idx=Object.fromEntries(N.map((A,i)=>[A.id,i]));
  const links=s.connections.filter(c=>idx[c[0]]!=null&&idx[c[1]]!=null);
  for(let it=0;it<180;it++){const cool=1-it/220;
    for(const A of N){ // closeness (radius) and belonging (angle toward the circle's anchor)
      const d=Math.hypot(A.x,A.y)||.01;const kr=(A.tr-d)/d*.22;A.x+=A.x*kr;A.y+=A.y*kr;
      const tx=Math.cos(A.ta)*A.tr,ty=Math.sin(A.ta)*A.tr;const kc=A.bridge?.05:.035;A.x+=(tx-A.x)*kc*cool;A.y+=(ty-A.y)*kc*cool}
    for(const c of links){const A=N[idx[c[0]]],B=N[idx[c[1]]];const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;const ideal=A.rr+B.rr+70;if(d<=ideal)continue;
      const f=(d-ideal)/d*.012*(c[2]??.3)*cool;A.x+=dx*f;A.y+=dy*f;B.x-=dx*f;B.y-=dy*f}
    for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const A=N[i],B=N[j];const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;const m=A.rr+B.rr+34; // signatures + names never overlap
      if(d<m){const k=(m-d)/2/d;A.x-=dx*k;A.y-=dy*k;B.x+=dx*k;B.y+=dy*k}}}
  const pos={};for(const A of N){const pin=!past&&lens==='closeness'&&s.pins[A.id];pos[A.id]=pin?{x:pin.x,y:pin.y,rr:A.rr,unknown:A.unknown}:{x:+A.x.toFixed(1),y:+A.y.toFixed(1),rr:A.rr,unknown:A.unknown}}
  mem.anchors=anc;mem.pos=Object.fromEntries(Object.entries(pos).map(([k,v])=>[k,{x:v.x,y:v.y}]));
  return pos;
}

export {rad,nodeR,layout,lensVal,circleTies};
