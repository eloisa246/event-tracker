import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {hash} from '../lib/helpers.js';

const rad=c=>58+(1-c)*350;
function nodeR(p,st,lens){if(lens==='connect')return 6+Math.min(st.deg,5)*3.2;return 7+(typeof p.signif==='number'?p.signif:.3)*13}
const DISTV={home:1,near:.85,city:.65,region:.4,far:.2,abroad:.08};
function lensVal(p,lens,past){if(past)return p.closePast;if(lens==='proximity')return DISTV[p.rhythm&&p.rhythm.distance]??null;if(lens==='trust')return typeof p.dims.trust==='number'?p.dims.trust:null;return typeof p.close==='number'?p.close:null}
function layout(s,ST,lens,past){
  const cs=s.circles,n=cs.length+1;
  const ang=id=>{const i=cs.findIndex(c=>c.id===id);return (i<0?cs.length:i)/n*Math.PI*2-Math.PI/2};
  const ppl=s.people.filter(p=>!past||p.closePast!=null);
  const N=ppl.map(p=>{let vx=0,vy=0;(p.circles.length?p.circles:['_']).forEach(c=>{vx+=Math.cos(ang(c));vy+=Math.sin(ang(c))});
    const a=Math.atan2(vy,vx)+(hash(p.id)-.5)*.75;const v=lensVal(p,lens,past);const r=v==null?rad(0)+28:rad(v);return {id:p.id,tr:r,unknown:v==null,x:Math.cos(a)*r,y:Math.sin(a)*r,rr:nodeR(p,ST[p.id],lens)}});
  for(let it=0;it<160;it++){for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const A=N[i],B=N[j];let dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||.01;const m=A.rr+B.rr+24;
      if(d<m){const k=(m-d)/2/d;A.x-=dx*k;A.y-=dy*k;B.x+=dx*k;B.y+=dy*k}}
    for(const A of N){const d=Math.hypot(A.x,A.y)||.01;const k=1+(A.tr-d)/d*.35;A.x*=k;A.y*=k}}
  const pos={};for(const A of N){const pin=!past&&lens!=='proximity'&&lens!=='trust'&&s.pins[A.id];pos[A.id]=pin?{...pin,rr:A.rr,unknown:A.unknown}:{x:A.x,y:A.y,rr:A.rr,unknown:A.unknown}}
  return pos;
}


export {rad,nodeR,layout,lensVal};
