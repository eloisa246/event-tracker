import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {avg,clamp,first,list,r2} from '../lib/helpers.js';

function applyLog(n,e){
  n.ix.push(e);const out=[];
  for(const id of e.people){const p=n.people.find(x=>x.id===id);if(!p)continue;const ch=[];
    const f=e.feel&&e.feel[id];const W=e.level==='reflect'?.35:.25;
    const nudge=(k,target,why)=>{if(target==null)return;if(p.manual[k]){ch.push({k,kept:true,why:'You set this by hand, so it stays.'});return}
      const from=p.dims[k];const to=r2(from==null?target:from+(target-from)*W);p.dims[k]=to;(p.hist[k]=p.hist[k]||[]).push(to);
      if(from==null||Math.abs(to-from)>=.01)ch.push({k,from,to,why})};
    if(f){
      const t=[];if(f.energy!=null){const v=.5+.4*f.energy;t.push(v);nudge('companion',v,f.energy>0?'You left energised.':f.energy<0?'You left drained.':'It felt neutral.')}
      if(f.ease!=null){const v=(f.ease-1)/4;t.push(v);nudge('safety',v,`Ease ${f.ease} of 5.`)}
      if(t.length)nudge('warmth',clamp(avg(t)+(f.understood?.08:0)),'How the time felt overall.');
      if(f.mutual!=null)nudge('recip',f.mutual,f.mutual===1?'Curiosity felt mutual.':f.mutual===0?'Curiosity felt one-sided.':'Curiosity felt partly mutual.');
      if(f.learned!=null)nudge('intimacy',f.learned?.82:.45,f.learned?'You learned something meaningful about each other.':'Nothing new came up, which is normal.');
      if(f.understood!=null)nudge('valid',f.understood?.85:.4,f.understood?'You felt understood.':'You didn’t feel especially understood.');
      if(f.rely!=null)nudge('trust',f.rely?.88:.4,f.rely?'They followed through on something.':'Something they said they’d do didn’t happen.');
      if(f.support!=null)nudge('support',f.support?.86:.5,f.support?'Support was given or received.':'No support came up.');
      if(f.more!=null&&f.more!==0){const from=p.desire;p.desire=r2(clamp(p.desire+f.more*.07));ch.push({k:'desire',from,to:p.desire,why:f.more>0?'You’d like more time together.':'You’d like a little less.'})}
    }
    if(e.kind==='intentional'&&p.context==='contextual'){p.context='mixed';ch.push({k:'context',text:'Now exists partly outside its original context',why:'An intentional plan, not just a shared setting.'})}
    if(e.kind==='intentional'&&['Resting','Receding'].includes(p.season)){p.season='Rekindling';ch.push({k:'season',text:'Season is now Rekindling',why:'An intentional meeting after a quiet stretch.'})}
    out.push({id,ch});
  }
  if(e.remember&&e.remember.text)for(const id of e.people){const p=n.people.find(x=>x.id===id);if(!p)continue;const k=e.remember.type;
    if(k==='memories')p.archive.memories.unshift({d:e.date,t:e.remember.text});else if(k==='wants')p.archive.wants.push({t:e.remember.text,tag:e.remember.tag||''});else p.archive[k].push(e.remember.text)}
  if(e.followup)n.plans.push({id:'pl'+(n.nextId++),date:e.followup,title:`Follow up: ${e.what.toLowerCase()} with ${list(e.people.map(id=>first(n.people.find(x=>x.id===id))))}`,type:'follow-up',people:e.people,note:''});
  return out;
}


export {applyLog};
