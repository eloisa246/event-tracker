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
  for(const c of s.connections){const A=byId[c[0]],B=byId[c[1]];if(!A||!B)continue;const w=1.2+(c[2]??.3)*1.5;for(const a of A.circles)for(const b of B.circles)add(a,b,w)}  // friendships across circles
  const T=s.today;for(const i of s.ix||[]){if(!i.date||i.date>T)continue;const age=(new Date(T)-new Date(i.date))/864e5;if(age>90)continue;
    const cs=[...new Set(i.people.flatMap(id=>(byId[id]||{circles:[]}).circles))];for(let a=0;a<cs.length;a++)for(let b=a+1;b<cs.length;b++)add(cs[a],cs[b],.6*(1-age/90))} // time spent together across circles
  return {ids,W,get:(a,b)=>W[key(a,b)]||0};
}

/* Place circle anchors around you.
   The order is built from the ties themselves: start from the most connected circle and keep
   attaching the circle most tied to either end of the chain, so connected circles become neighbours.
   Tied neighbours sit closer together than untied ones. The whole ring is then rotated to stay as
   near as possible to where circles were before, so changes read as circles drifting, not spinning. */
function anchors(s,prev){
  const {ids,get}=circleTies(s);const n=ids.length;if(!n)return {};
  const total=id=>ids.reduce((t,o)=>t+get(id,o),0);
  const left=[...ids].sort((a,b)=>total(b)-total(a)||ids.indexOf(a)-ids.indexOf(b));
  const chain=[left.shift()];
  while(left.length){let best=null,bw=-1,side=1;
    for(const c of left){const wl=get(c,chain[0]),wr=get(c,chain[chain.length-1]);if(wr>bw){bw=wr;best=c;side=1}if(wl>bw){bw=wl;best=c;side=0}}
    if(bw<=0){best=left[0];side=1}
    left.splice(left.indexOf(best),1);side?chain.push(best):chain.unshift(best)}
  const gaps=chain.map((c,i)=>{const nx=chain[(i+1)%n];return get(c,nx)>0?.6:1});
  const sum=gaps.reduce((a,b)=>a+b,0);let acc=0;const base={};chain.forEach((c,i)=>{base[c]=acc/sum*Math.PI*2;acc+=gaps[i]});
  let rot=-Math.PI/2;
  if(prev){let sx=0,sy=0;for(const c of chain){if(prev[c]==null)continue;const d=prev[c]-base[c];sx+=Math.cos(d);sy+=Math.sin(d)}if(sx||sy)rot=Math.atan2(sy,sx)}
  return Object.fromEntries(chain.map(c=>[c,base[c]+rot]));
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
    const spread=(hash(p.id+'s')-.5)*.22;ta+=spread;
    const prev=mem.pos&&mem.pos[p.id];const start=prev||{x:Math.cos(ta)*tr,y:Math.sin(ta)*tr};
    return {id:p.id,tr,ta,unknown:v==null,x:start.x,y:start.y,rr:nodeR(p,ST[p.id],lens),bridge:p.circles.length>1}});
  const idx=Object.fromEntries(N.map((A,i)=>[A.id,i]));
  const links=s.connections.filter(c=>idx[c[0]]!=null&&idx[c[1]]!=null);
  const groups={};N.forEach(A=>{for(const c of byId[A.id].circles)(groups[c]=groups[c]||[]).push(A)});
  for(let it=0;it<260;it++){const cool=Math.max(.15,1-it/260);
    for(const A of N){ // closeness: keep each person at their distance from you
      const d=Math.hypot(A.x,A.y)||.01;const kr=(A.tr-d)/d*.25;A.x+=A.x*kr;A.y+=A.y*kr}
    for(const A of N){ // belonging: drift toward the circle's place around you
      const tx=Math.cos(A.ta)*A.tr,ty=Math.sin(A.ta)*A.tr;const kc=.05*cool;A.x+=(tx-A.x)*kc;A.y+=(ty-A.y)*kc}
    for(const c in groups){const g=groups[c];if(g.length<2)continue; // a circle holds together around its own middle
      const cx=g.reduce((t,A)=>t+A.x,0)/g.length,cy=g.reduce((t,A)=>t+A.y,0)/g.length;for(const A of g){const k=.06*cool/(byId[A.id].circles.length||1);A.x+=(cx-A.x)*k;A.y+=(cy-A.y)*k}}
    for(const c of links){const A=N[idx[c[0]]],B=N[idx[c[1]]];const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;const ideal=A.rr+B.rr+48;if(d<=ideal)continue; // every line wants to be short
      const f=(d-ideal)/d*.05*(.5+(c[2]??.3))*cool;A.x+=dx*f;A.y+=dy*f;B.x-=dx*f;B.y-=dy*f}
    for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const A=N[i],B=N[j];const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;const m=A.rr+B.rr+34; // signatures + names never overlap
      if(d<m){const k=(m-d)/2/d;A.x-=dx*k;A.y-=dy*k;B.x+=dx*k;B.y+=dy*k}}}
  for(const A of N){const d=Math.hypot(A.x,A.y)||.01;const k=1+(A.tr-d)/d*.6;A.x*=k;A.y*=k} // settle back onto true closeness
  for(let it=0;it<40;it++){for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const A=N[i],B=N[j];const dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;const m=A.rr+B.rr+34;
      if(d<m){const k=(m-d)/2/d;A.x-=dx*k;A.y-=dy*k;B.x+=dx*k;B.y+=dy*k}}
    for(const A of N){const d=Math.hypot(A.x,A.y)||.01;const k=1+(A.tr-d)/d*.05;A.x*=k;A.y*=k}} // final pass: clear overlaps, closeness barely bent
  const pos={};for(const A of N){pos[A.id]={x:+A.x.toFixed(1),y:+A.y.toFixed(1),rr:A.rr,unknown:A.unknown}}
  mem.anchors=anc;mem.pos=Object.fromEntries(Object.entries(pos).map(([k,v])=>[k,{x:v.x,y:v.y}]));
  return pos;
}

export {rad,nodeR,layout,lensVal,circleTies};
