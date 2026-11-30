import {first,list} from './helpers.js';
import {FREQ_N} from './vocab.js';

/* Observations drawn from what the user actually told Milieu.
   Written to notice, never to grade. Returns an ordered list of {k, text}. */
function observations(s){
  const P=s.people||[],L=s.landscape||{},out=[];
  const cname=id=>(s.circles.find(c=>c.id===id)||{}).name;
  const names=a=>a.length>3?`${a.slice(0,3).map(first).join(', ')} and ${a.length-3} more`:list(a.map(first));
  const num=v=>typeof v==='number'?v:null;
  const far=P.filter(p=>['far','abroad','region'].includes(p.rhythm&&p.rhythm.distance)&&(num(p.close)??0)>=.7);
  if(far.length)out.push({k:'far',text:`${names(far)} ${far.length>1?'live':'lives'} far from you and ${far.length>1?'are':'is'} still among the people closest to you. Distance hasn’t decided who matters.`});
  const daily=P.filter(p=>['live','daily','several'].includes(p.rhythm&&p.rhythm.freq)&&num(p.close)!=null&&p.close<.5);
  if(daily.length)out.push({k:'daily',text:`You see ${names(daily)} most days, though ${daily.length>1?'none feels':'it doesn’t feel'} especially close yet. Shared space is a beginning, not a verdict.`});
  const gap=P.filter(p=>num(p.signif)!=null&&num(p.close)!=null&&p.signif-p.close>=.3);
  if(gap.length)out.push({k:'gap',text:`${names(gap)} ${gap.length>1?'matter':'matters'} more to you than your current closeness suggests. That gap is often where intention is worth spending.`});
  const newWarm=P.filter(p=>(p.dims.warmth??0)>=.65&&(p.dims.trust==null||p.dims.trust<.5));
  if(newWarm.length)out.push({k:'warm',text:`With ${names(newWarm)} there is real warmth while trust is still forming. That is how most friendships begin.`});
  const strained=P.filter(p=>p.season==='Strained'||(p.intents||[]).includes('repair'));
  if(strained.length)out.push({k:'strain',text:`Something with ${names(strained)} is difficult right now. Milieu won’t push contact there; it will only help when you choose to.`});
  // circle concentration
  const counts={};P.forEach(p=>p.circles.forEach(c=>counts[c]=(counts[c]||0)+1));
  const top=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
  if(top&&P.length>=5&&top[1]/P.length>.5)out.push({k:'conc',text:`More than half of your people come through ${cname(top[0])}. If something there changes, much of your world moves with it.`});
  // bridges
  const crossLinks=(s.connections||[]).filter(c=>{const A=P.find(p=>p.id===c[0]),B=P.find(p=>p.id===c[1]);return A&&B&&A.circles.length&&B.circles.length&&!A.circles.some(x=>B.circles.includes(x))});
  const multi=P.filter(p=>p.circles.length>1);
  if(multi.length)out.push({k:'bridge',text:`${names(multi)} ${multi.length>1?'belong':'belongs'} to more than one of your circles. People like this are how separate parts of a life start to meet.`});
  else if(s.circles.length>=3&&!crossLinks.length)out.push({k:'islands',text:`Your circles don’t touch yet: no one you’ve mapped connects one to another. That’s common, and it’s where gatherings can do the most.`});
  const loose=P.filter(p=>!p.circles.length);
  if(loose.length&&loose.length<P.length)out.push({k:'loose',text:`${names(loose)} ${loose.length>1?'don’t':'doesn’t'} belong to any circle. Some of the most personal friendships stand on their own.`});
  // landscape ties
  const miss=L.missing||[];
  if(miss.includes('nearby')){const near=P.filter(p=>['home','near','city'].includes(p.rhythm&&p.rhythm.distance)&&(p.dims.warmth??0)>=.55&&(num(p.close)??0)<.75);
    if(near.length)out.push({k:'nearby',text:`You said you’d like friends nearby. ${names(near)} ${near.length>1?'are':'is'} already close at hand and warm. That may be where it begins.`})}
  if(miss.includes('hardday')){const inner=P.filter(p=>(p.dims.trust??0)>=.7&&(num(p.close)??0)>=.7);
    out.push({k:'hardday',text:inner.length?`You said you want someone to call on a hard day. By your own answers, ${names(inner)} already ${inner.length>1?'feel':'feels'} trusted and close. It may be less missing than it feels.`:`You said you want someone to call on a hard day. No one you’ve mapped feels both close and fully trusted yet, which is worth knowing gently, not fixing tonight.`})}
  if(miss.includes('group')&&s.circles.length)out.push({k:'group',text:`You’d like a group that gathers. Possibilities will look for people across your circles who share interests.`});
  const ph=L.phase||[];
  if(ph.includes('transition'))out.push({k:'transition',text:`You’re in a period of change. Milieu will keep suggestions small and won’t treat quiet stretches as problems.`});
  if(ph.includes('isolated'))out.push({k:'isolated',text:`You said you’re more alone than you’d like. The people you mapped are a real starting point, even the ones at the edge.`});
  const desiredMore=P.filter(p=>p.rhythm&&p.rhythm.desired&&p.rhythm.freq&&FREQ_N[p.rhythm.desired]>FREQ_N[p.rhythm.freq]);
  if(desiredMore.length)out.push({k:'more',text:`You’d like more time with ${names(desiredMore)}. Milieu will suggest small, specific ways to make that easier, not reminders to try harder.`});
  return out;
}
export {observations};
