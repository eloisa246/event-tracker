import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {Today} from '../screens/Today.js';

const T0='2026-11-29', DAY=864e5;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const r2=v=>Math.round(v*100)/100;
const toD=s=>new Date(s+'T12:00:00Z');
const iso=d=>d.toISOString().slice(0,10);
const addDays=(s,n)=>iso(new Date(toD(s).getTime()+n*DAY));
const diff=(a,b)=>Math.round((toD(a)-toD(b))/DAY);
const fmt=(s,o={day:'numeric',month:'short'})=>toD(s).toLocaleDateString('en-GB',{...o,timeZone:'UTC'});
const hash=str=>{let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return (h>>>0)/4294967295};
const first=p=>p?p.name.split(' ')[0]:'';
const pr=p=>{const s=(p.pron||'they').split('/')[0].trim().toLowerCase();return s==='she'?{s:'she',o:'her',p:'her'}:s==='he'?{s:'he',o:'him',p:'his'}:{s:'they',o:'them',p:'their'}};
const words=n=>['no','one','two','three','four','five','six','seven','eight','nine','ten'][n]??String(n);
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const ago=d=>d==null?'never logged':d===0?'today':d===1?'yesterday':d<14?`${d} days ago`:d<60?`${Math.round(d/7)} weeks ago`:d<365?`${Math.round(d/30)} months ago`:`${(d/365).toFixed(1)} years ago`;
const relDay=(s,T)=>{const d=diff(s,T);return d===0?'Today':d===1?'Tomorrow':d===-1?'Yesterday':d>1&&d<7?fmt(s,{weekday:'long'}):fmt(s,{weekday:'short',day:'numeric',month:'short'})};
function nextBday(p,T){if(!p.bday)return null;const y=+T.slice(0,4);let d=diff(`${y}-${p.bday}`,T);if(d<0)d=diff(`${y+1}-${p.bday}`,T);return d}


export {T0,clamp,avg,r2,toD,iso,addDays,diff,fmt,hash,first,pr,words,cap,list,ago,relDay,nextBday};
