import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {addDays,ago,avg,cap,clamp,diff,first,fmt,hash,list,nextBday,pr,relDay,words} from '../lib/helpers.js';
import {GATHER,STAGES,TRAJ_L,USER} from '../lib/vocab.js';
import {HOLD,FREQ,FREQ_N,FREQ_L,DIST_L,FAMILY_T} from '../lib/vocab.js';

function stats(s,p){
  const T=s.today;
  const ix=s.ix.filter(i=>i.people.includes(p.id)&&i.date<=T).sort((a,b)=>a.date<b.date?1:a.date>b.date?-1:0);
  const last=ix[0], since=last?diff(T,last.date):null;
  const within=(i,a,b)=>{const d=diff(T,i.date);return d>=a&&d<=b};
  const in90=ix.filter(i=>within(i,0,90));
  const freq=in90.length>=2||!p.baseline||p.baseline.freq==null?in90.length/3:p.baseline.freq;
  const intent=ix.filter(i=>i.kind==='intentional');
  const intentShare=ix.length?intent.length/ix.length:0;
  const ownShare=ix.length?ix.filter(i=>(i.setting||(i.kind==='intentional'?'own':'shared'))==='own').length/ix.length:0;
  const inits=intent.filter(i=>i.init!=='na').slice(0,8);
  const me=inits.filter(i=>i.init==='me').length, mu=inits.filter(i=>i.init==='mutual').length, them=inits.length-me-mu;
  const share=inits.length?(me+mu*.5)/inits.length:.5;
  const w=i=>i.kind==='intentional'?1:.4;
  const a=ix.filter(i=>within(i,0,30)).reduce((t,i)=>t+w(i),0);
  const b=ix.filter(i=>within(i,31,120)).reduce((t,i)=>t+w(i),0)/3;
  const checks=ix.filter(i=>i.feel&&i.feel[p.id]);
  let mom=(a-b)/(a+b+1.2);
  const rf=checks.slice(0,3).map(i=>i.feel[p.id].energy??0);
  if(rf.length)mom+=.15*avg(rf);
  mom=clamp(mom,-1,1);
  const yrs=Math.max(0,diff(T,p.met.when)/365);
  const conf=clamp(.12+checks.length*.09+Math.min(yrs,4)*.12,.1,1);
  const theirs=clamp(.5*(inits.length>=2?(1-share)*1.6:.5)+.5*(p.dims.recip??.5));
  const align=1-Math.abs(p.desire-theirs);
  const alignOk=inits.length>=4&&checks.length>=2;
  const intent60=intent.filter(i=>within(i,0,60)&&i.fmt==='one').length;
  const intent30=intent.filter(i=>within(i,0,30)).length;
  // opportunity
  const factors=[];
  if(p.city===USER.city)factors.push(['You live in the same city',.35]);else factors.push([`${p.city}, so time together needs planning`,0]);
  const ctxActive=p.context!=='independent'&&ix.some(i=>i.kind==='incidental'&&within(i,0,21));
  if(ctxActive)factors.push(['You already cross paths every week or so',.2]);
  const shared=p.interests.filter(t=>USER.interests.includes(t));
  if(shared.length)factors.push([`Shared interest${shared.length>1?'s':''}: ${list(shared)}`,Math.min(shared.length,3)*.07]);
  const opp=clamp(.12+factors.reduce((t,f)=>t+f[1],0));
  const deg=s.connections.filter(c=>c[0]===p.id||c[1]===p.id).length;
  return {ix,last,since,freq,intentShare,ownShare,alignOk,inits,me,mu,them,share,mom,checks:checks.length,conf,theirs,align,opp,factors,shared,intent60,intent30,deg,n:ix.length,quiet:((since==null&&!p.baseline)||(since==null&&p.baseline&&p.baseline.freq!=null&&p.baseline.freq<.25)||since>60||p.season==='Dormant'||p.season==='Drifting'||p.stage==='Dormant connection')};
}
const momWord=m=>m>.35?'Rising':m>.12?'Gathering':m<-.35?'Receding':m<-.12?'Slowing':'Steady';
const confWord=c=>c<.35?'Tentative':c<.65?'Forming':'Settled';
function desireText(p){const v=p.desire;return v>.72?'You’d like this to grow.':v>.45?'You’re glad of it as it is, and open to more.':'You’re not looking for more right now.'}
function investText(p,st){const f=first(p);if(st.inits.length<2)return 'Too few plans logged to see a pattern yet.';
  if(st.share>.68)return `You started ${st.me+(st.mu?` (plus ${st.mu} mutual)`:'')} of the last ${st.inits.length} plans.`;
  if(st.share<.32)return `${f} started ${st.them} of the last ${st.inits.length} plans.`;return 'Initiative has moved both ways.'}
function alignText(p,st){const f=first(p),P=pr(p);
  if(!st.alignOk)return `Too early to say. Milieu waits for at least four plans and two check-ins before comparing (so far: ${st.inits.length} and ${st.checks}). Until then it won’t guess at what ${f} puts in.`;
  const base=` Based on ${st.inits.length} plans and ${st.checks} check-ins, and only what you’ve observed.`;
  return alignTextCore(p,st,f,P)+base}
function alignTextCore(p,st,f,P){
  if(st.align>.78)return 'What you want and what you each put in look compatible.';
  if(p.desire>st.theirs)return `You may want a little more than this has room for right now. That describes the pattern, not how ${f} feels.`;
  return `${cap(P.s)} seem${P.s==='they'?'':'s'} to be reaching toward you more than you are reaching back. Worth noticing whether that suits you.`}
function stageSuggest(p,st){
  const i=STAGES.indexOf(p.stage);let to=null,why='';
  if(st.since!=null&&st.since>180&&p.stage!=='Dormant connection'&&p.type!=='family'){to='Dormant connection';why=`No contact logged in ${Math.round(st.since/30)} months.`}
  else if(i===0&&st.n>=3){to='Familiar acquaintance';why=`${cap(words(st.n))} interactions logged so far.`}
  else if(i>=0&&i<=2&&st.intent60>=2&&(p.dims.warmth??0)>=.6){to='Burgeoning friendship';why=`${cap(words(st.intent60))} one-on-one plans in the last two months, and warmth reads high.`}
  else if(i===3&&(p.dims.intimacy??0)>=.6&&(p.dims.trust??0)>=.65&&st.checks>=4){to='Established friend';why=`Intimacy and trust have both held at a high level across ${st.checks} check-ins.`}
  else if(p.stage==='Dormant connection'&&st.since!=null&&st.since<30&&st.intent30>0){to='Familiar acquaintance';why='You’ve been back in touch on purpose.'}
  if(!to||p.stageDismissed[to])return null;return {to,why};
}
function ctxName(s,p){const c=s.circles.find(c=>c.id===p.circles[0]);return {uni:'seminar',studio:'the studio',home:'the house',union:'union meetings',shop:'work'}[p.circles[0]]||(c?c.name:'where you met')}

function recommendations(s,ST){
  const T=s.today,out=[],byId=Object.fromEntries(s.people.map(p=>[p.id,p]));
  for(const p of s.people){
    const st=ST[p.id],f=first(p),P=pr(p);
    const tr=p.traj; if((p.intents||[tr]).some(t=>HOLD.has(t)))continue; // your boundaries override every suggestion
    const bd=nextBday(p,T);
    if(bd!=null&&bd<=10){const g=p.archive.gifts[0];out.push({id:`bd-${p.id}-${T.slice(0,4)}`,kind:'date',pid:p.id,w:bd<=3?9:6,
      title:bd===0?`It’s ${f}’s birthday today.`:`${f}’s birthday is ${bd===1?'tomorrow':relDay(addDays(T,bd),T).startsWith('T')?'in '+bd+' days':(bd<7?'on '+fmt(addDays(T,bd),{weekday:'long'}):'in '+bd+' days')}.`,
      body:g?`From your archive: “${g}”`:'Nothing in your gift notes yet.',why:[`Birthday saved as ${fmt(`2000-${p.bday}`,{day:'numeric',month:'long'})}.`],
      act:{t:'plan',title:`${f}’s birthday`,type:'reminder',date:addDays(T,Math.max(0,bd-1)),people:[p.id]},label:'Set a reminder'})}
    const last3=st.inits.slice(0,3);
    if(last3.length===3&&last3.every(i=>i.init==='them')&&!HOLD.has(tr))
      out.push({id:`rc-${p.id}-${last3[0].id}`,kind:'reciprocate',pid:p.id,w:7,title:`${f} started your last three plans.`,body:`This could be a good moment to suggest the next one yourself.`,why:last3.map(i=>`${fmt(i.date)} · ${i.what}, ${f}’s idea`),act:{t:'plan',title:`Something with ${f}`,type:'plan',people:[p.id]},label:'Suggest a plan'});
    if(st.inits.length>=4&&st.share>=.8&&(p.dims.recip??.5)<.55)
      out.push({id:`sp-${p.id}-${st.inits[0].id}`,kind:'space',pid:p.id,w:6,title:`You’ve started ${st.me} of the last ${st.inits.length} plans with ${f}.`,body:`Consider leaving some room for ${P.o} to reach out. People show interest at different speeds, so this isn’t a verdict on anything.`,why:[`Initiative: ${st.me} you, ${st.them} ${f}`,`Reciprocity reads ${(p.dims.recip??.5)<.4?'low':'mixed'} from your check-ins`],act:{t:'space'},label:'Leave some space'});
    if(p.context==='contextual'&&st.mom>.15&&(p.intents||[tr]).some(t=>['outside','closer','integrate','time'].includes(t)))
      out.push({id:`mo-${p.id}-${T.slice(0,7)}`,kind:'momentum',pid:p.id,w:8,title:`There’s momentum with ${f}.`,body:`Consider inviting ${P.o} to something outside ${ctxName(s,p)}.`,why:[`Momentum: ${momWord(st.mom).toLowerCase()}, ${st.ix.filter(i=>diff(T,i.date)<=30).length} meetings this month`,`Every meeting so far has happened at ${ctxName(s,p)}`,`Your goal: ${TRAJ_L[tr].toLowerCase()}`],act:{t:'plan',title:`Something with ${f} outside ${ctxName(s,p)}`,type:'plan',people:[p.id]},label:'Plan something'});
    {const rh=p.rhythm||{},ints=p.intents||[tr];const fi=FREQ.findIndex(f=>f[0]===rh.freq),di=FREQ.findIndex(f=>f[0]===rh.desired);
     if(fi>=0&&di>=0&&di<fi)out.push({id:`rh-${p.id}-${T.slice(0,7)}`,kind:'rhythm',pid:p.id,w:6,title:`You’d like to be in touch with ${f} ${FREQ_L[rh.desired].toLowerCase()}. Lately it’s ${FREQ_L[rh.freq].toLowerCase()}.`,
       body:['far','abroad','region'].includes(rh.distance)?`With the distance, a standing call might hold more than waiting for a visit.`:`One small recurring plan closes that gap more easily than waiting for the right moment.`,
       why:[`Actual rhythm: ${FREQ_L[rh.freq]}`,`Desired rhythm: ${FREQ_L[rh.desired]}`,rh.distance?`Distance: ${DIST_L[rh.distance]}`:'Distance not noted'],act:{t:'plan',title:`A regular time with ${f}`,type:'plan',people:[p.id]},label:'Plan something'});
     if(['live','daily','several'].includes(rh.freq)&&['passing','none'].includes(rh.planned)&&ints.some(t=>['time','closer','outside'].includes(t)))
       out.push({id:`pp-${p.id}-${T.slice(0,7)}`,kind:'momentum',pid:p.id,w:7,title:`You see ${f} often, but rarely on purpose.`,body:`Time you choose together tends to count for more than time you happen to share. Consider one plan that isn’t about ${rh.freq==='live'?'the house':'the usual setting'}.`,
         why:[`Contact: ${FREQ_L[rh.freq].toLowerCase()}`,`Planned time: ${rh.planned==='none'?'almost never':'mostly in passing'}`,`Your intention: ${ints.map(t=>TRAJ_L[t]).filter(Boolean).join(', ').toLowerCase()}`],act:{t:'plan',title:`Something with ${f}, on purpose`,type:'plan',people:[p.id]},label:'Plan something'});
     if(ints.includes('repair'))out.push({id:`rp-${p.id}-${T.slice(0,7)}`,kind:'repair',pid:p.id,w:4,title:`Rebuilding trust with ${f} happens in small, reliable steps.`,body:`Keep one modest promise, and let that be enough for now.`,why:[`Your intention: repair or rebuild trust`],act:{t:'ack'},label:'Noted'});}
    if(p.close>=.75&&st.since!=null&&st.since>=28){
      if(p.season==='Stable'&&(['far','abroad','region'].includes(p.rhythm&&p.rhythm.distance)||p.city!==USER.city))out.push({id:`st-${p.id}-${T.slice(0,7)}`,kind:'steady',pid:p.id,w:3,title:`It’s been ${Math.round(st.since/7)} weeks since you and ${f} spoke.`,body:'The friendship has looked steady through quieter stretches before. No action needed.',why:[`Known ${Math.round(diff(T,p.met.when)/365)} years`,`Season: steady`,`Last time: ${st.last.what.toLowerCase()}, ${ago(st.since)}`],act:{t:'ack'},label:'Good to know'});
      else out.push({id:`iq-${p.id}-${T.slice(0,7)}`,kind:'reconnect',pid:p.id,w:7,title:`You haven’t connected with ${f} in ${Math.round(st.since/7)} weeks.`,body:`${f} is in your inner circle. A short message is enough.`,why:[`Closeness: inner circle`,`Last time: ${ago(st.since)}`],act:{t:'log',people:[p.id],what:'Texts',kind:'intentional',init:'me'},label:'Log a message'});
    }
    if(tr==='reconnect'&&st.since!=null&&st.since>45){const hook=p.interests.find(t=>USER.interests.includes(t));
      out.push({id:`re-${p.id}-${T.slice(0,7)}`,kind:'reconnect',pid:p.id,w:6,title:`You said you’d like to reconnect with ${f}.`,body:`It’s been ${ago(st.since).replace(' ago','')}. ${st.last&&st.last.note?`Last time, “${st.last.note}”`:hook?`You both care about ${hook}.`:''}`,why:[`Your goal: reconnect`,`Season: ${p.season.toLowerCase()}`],act:{t:'log',people:[p.id],what:'Phone call',kind:'intentional',init:'me'},label:'Log a call'})}
  }
  for(const pl of s.plans){const d=diff(pl.date,T);if(pl.type==='milestone'&&d>=0&&d<=2&&pl.people.length){const p=byId[pl.people[0]];if(!p||(p.intents||[p.traj]).some(t=>HOLD.has(t)))continue;
    out.push({id:`ms-${pl.id}`,kind:'moment',pid:p.id,w:10,title:`${pl.title}, ${d===0?'today':d===1?'tomorrow':'in two days'}.`,body:`Send ${pr(p).o} a little encouragement.`,why:[`From your plans: ${pl.title}`],act:{t:'log',people:pl.people,what:'Texts',kind:'intentional',init:'me'},label:'Log a message'})}}
  const PO=possibilities(s,ST).slice(0,1);
  for(const x of PO)out.push({id:`po-${x.id}`,kind:'intro',pid:x.people[0],w:5,title:x.title,body:x.body,why:x.why,act:{t:'plan',title:x.plan,type:'plan',people:x.people},label:'Make it a plan'});
  const MW={expansion:{rhythm:1,repair:.5,intro:1.6,momentum:1.4,reciprocate:1.1,reconnect:.6,steady:.5},cultivation:{momentum:1.4,reciprocate:1.3,intro:1.1,reconnect:.9,steady:.6},maintenance:{reconnect:1.5,date:1.2,steady:1.1,momentum:.7,intro:.5},restoration:{date:1,moment:.9,steady:1,space:1,repair:.6},solitude:{date:1,steady:1}};
  const mw=MW[s.capacity];const strict=['restoration','solitude'].includes(s.capacity);
  return out.filter(r=>!s.recs.dismissed[r.id]&&!(s.recs.snoozed[r.id]&&s.recs.snoozed[r.id]>T))
    .map(r=>({...r,score:r.w*(mw[r.kind]??(strict?0:1))*landscapeWeight(s,r.kind)})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score);
}
const KIND={rhythm:['Rhythm','teal'],repair:['Repair','rose'],date:['A date','amber'],moment:['A moment','amber'],reciprocate:['Reciprocity','peri'],space:['Space','slate'],momentum:['Momentum','moss'],reconnect:['Reconnect','ox'],steady:['Steady','moss'],intro:['Possibility','plum']};

function landscapeWeight(s,kind){const L=s.landscape;if(!L)return 1;const pr=L.priorities||[],m=L.missing||[];let w=1;
  if(pr.includes('deepen')&&['momentum','reciprocate','rhythm'].includes(kind))w*=1.3;
  if(pr.includes('new')&&kind==='intro')w*=1.5;
  if(pr.includes('maintain')&&['reconnect','steady','date','rhythm'].includes(kind))w*=1.3;
  if(pr.includes('community')&&kind==='intro')w*=1.4;
  if(m.includes('nearby')&&kind==='momentum')w*=1.2;
  if(L.energy==='low'&&!['date','steady','moment'].includes(kind))w*=.6;
  return w}
function possibilities(s,ST){
  const out=[],live=s.people.filter(p=>!(p.intents||[p.traj]).some(t=>HOLD.has(t))&&p.stage!=='Dormant connection');
  const cname=id=>(s.circles.find(c=>c.id===id)||{}).name||'Unsorted';
  const pc=p=>p.circles[0]?cname(p.circles[0]):'people you’ve just met';
  const connected=(a,b)=>s.connections.some(c=>(c[0]===a&&c[1]===b)||(c[0]===b&&c[1]===a));
  for(const p of s.people)for(const w of p.archive.wants)if(w.tag){
    const os=live.filter(q=>q.id!==p.id&&q.interests.includes(w.tag)&&q.city===USER.city).sort((a,b)=>{const ba=a.circles.some(c=>p.circles.includes(c))?0:1,bb=b.circles.some(c=>p.circles.includes(c))?0:1;return bb-ba||b.desire-a.desire});
    const q=os[0];if(!q)continue;const bridge=!q.circles.some(c=>p.circles.includes(c));
    out.push({id:`w-${p.id}-${Math.round(hash(w.t)*1e6)}`,kind:'wish',people:[p.id,q.id],circles:[p.circles[0],q.circles[0]],
      title:`${first(p)} mentioned wanting to ${w.t}. ${first(q)} shares an interest in ${w.tag}.`,
      body:bridge?`One plan could deepen two friendships and bring ${pc(p)} and ${pc(q)} together.`:`An easy plan for the three of you.`,
      why:[`From ${first(p)}’s archive: things they want to do`,`${first(q)}’s interests include ${w.tag}`,bridge?`They don’t share a circle yet`:`They already know each other`],plan:w.t.length<48?cap(w.t):`${cap(w.tag)} with ${first(p)} and ${first(q)}`,score:(bridge?2:1)+p.desire+q.desire});
  }
  const tags=[...new Set(live.flatMap(p=>p.interests))];
  for(const t of tags){const m=live.filter(p=>p.interests.includes(t)&&p.city===USER.city).sort((a,b)=>b.desire-a.desire).slice(0,4);
    const cs=[...new Set(m.map(p=>p.circles[0]||'_'))];if(m.length<3||cs.length<2||!GATHER[t])continue;
    out.push({id:`g-${t}-${m.map(p=>p.id).join('')}`,kind:'gather',people:m.map(p=>p.id),circles:cs,title:`A ${GATHER[t]} for ${list(m.map(first))}.`,
      body:`They come from ${list(cs.map(c=>c==='_'?'people you’ve just met':cname(c)))}, so this would connect circles that don’t currently meet. Shared interest is a starting point, not a promise anyone will click.`,
      why:m.map(p=>`${first(p)}: ${p.interests.join(', ')}`),plan:cap(GATHER[t]),score:cs.length+m.length*.3});}
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j];if(a.city!==USER.city||b.city!==USER.city||connected(a.id,b.id))continue;
    if(a.circles.some(c=>b.circles.includes(c)))continue;const sh=a.interests.filter(t=>b.interests.includes(t));if(sh.length<2)continue;
    out.push({id:`in-${a.id}-${b.id}`,kind:'intro',people:[a.id,b.id],circles:[a.circles[0],b.circles[0]],title:`${first(a)} and ${first(b)} might enjoy meeting.`,body:`They share ${list(sh)}, and they’re in different parts of your life.`,why:[`${first(a)}: ${pc(a)}`,`${first(b)}: ${pc(b)}`,`No known connection between them`],plan:`Introduce ${first(a)} and ${first(b)}`,score:sh.length*.8});}
  for(const p of live)if(p.context==='contextual'&&p.traj==='outside')out.push({id:`oc-${p.id}`,kind:'context',people:[p.id],circles:[p.circles[0]],title:`Take ${first(p)} beyond ${ctxName(s,p)}.`,body:`So far you only see each other at ${ctxName(s,p)}. Friendships often deepen once they have a life of their own.${p.archive.wants[0]?` ${first(p)} mentioned wanting to ${p.archive.wants[0].t}.`:''}`,why:[`Every meeting so far was incidental`,`Your goal: develop outside its original context`],plan:`Something with ${first(p)} outside ${ctxName(s,p)}`,score:1.6});
  return out.filter(x=>!s.possDismissed[x.id]).sort((a,b)=>b.score-a.score);
}

function architecture(s,ST){
  const T=s.today,counts={};let tot=0;
  for(const i of s.ix){if(diff(T,i.date)>60||i.date>T)continue;for(const id of i.people){const p=s.people.find(x=>x.id===id);if(!p)continue;const cs=p.circles.length?p.circles:['_'];cs.forEach(c=>{counts[c]=(counts[c]||0)+1/cs.length;tot+=1/cs.length})}}
  const bridges=s.people.filter(p=>p.circles.length>1||s.connections.some(c=>{const o=c[0]===p.id?c[1]:c[1]===p.id?c[0]:null;if(!o)return false;const q=s.people.find(x=>x.id===o);return q&&!q.circles.some(cc=>p.circles.includes(cc))}));
  const ctxOnly=s.people.filter(p=>ST[p.id].n>=2&&ST[p.id].ownShare===0);
  const pockets=s.circles.map(c=>({c,n:s.people.filter(p=>p.circles.includes(c.id)&&diff(T,p.met.when)<120).length})).filter(x=>x.n>=2);
  const top=Object.entries(counts).sort((a,b)=>b[1]-a[1])[0];
  return {counts,tot,bridges,ctxOnly,pockets,top};
}


export {stats,momWord,confWord,desireText,investText,alignText,stageSuggest,ctxName,recommendations,KIND,possibilities,architecture};
