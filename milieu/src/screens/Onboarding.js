import React,{useState,useMemo} from 'react';
import {html} from '../lib/html.js';
import {addDays,clamp,first,hash,iso,list} from '../lib/helpers.js';
import {CAPS,COLORS,TRAJ,cv} from '../lib/vocab.js';
import {P,seed} from '../lib/seed.js';
import {rad} from '../lib/layout.js';

/* Onboarding: you begin alone at the centre and build the Atlas outward.
   Everything typed here becomes the user's real data (stored only in this browser). */

const CIRCLE_IDEAS=['Family','Close friends','Work','University','Hometown','Neighbourhood','Creative community','Faith or community group','Sports or club','Online'];
const RINGS=[['inner','Inner circle',.88],['close','Close',.65],['familiar','Familiar',.4],['edge','At the edge',.18]];
const YEARS=[['new','Under a year',.5],['few','1–5 years',3],['long','5–10 years',7],['life','10+ years',13]];
const OFTEN=[['weekly','Weekly or more',4],['monthly','About monthly',1],['seasonal','A few times a year',.25],['rarely','Rarely',.05]];
const REACH=[['me','Mostly me',.35],['both','Both of us',.7],['them','Mostly them',.6],['unsure','Not sure',null]];
const LIVES=[['contextual','Only where we cross paths'],['mixed','Both'],['independent','Its own life']];
const DESIRE={closer:.8,maintain:.6,outside:.7,integrate:.65,reconnect:.7,romance:.8,boundaries:.3,space:.25,natural:.5,letgo:.15};
const STEPS=['You','Circles','People','Details','Connections','Rhythm','Atlas'];

function Choice({opts,v,on,label}){return html`<div class="ob-choice" role="group" aria-label=${label}>${opts.map(o=>html`<button key=${o[0]} type="button" aria-pressed=${v===o[0]} onClick=${()=>on(v===o[0]?null:o[0])}>${o[1]}</button>`)}</div>`}

function Preview({d,step}){
  const cs=d.circles,n=Math.max(cs.length,1);
  const ang=id=>{const i=cs.findIndex(c=>c.id===id);return (i<0?n:i)/(n+1)*Math.PI*2-Math.PI/2};
  const pos={};d.people.forEach(p=>{let vx=0,vy=0;(p.circles.length?p.circles:['_']).forEach(c=>{vx+=Math.cos(ang(c));vy+=Math.sin(ang(c))});
    const a=Math.atan2(vy,vx)+(hash(p.key)-.5)*.9;const r=rad(RINGS.find(x=>x[0]===p.ring)[2])*.9;pos[p.key]={x:Math.cos(a)*r,y:Math.sin(a)*r}});
  return html`<svg class="ob-atlas" viewBox="-370 -370 740 740" role="img" aria-label=${`Your Atlas so far: ${d.people.length} people in ${cs.length} circles`}>
    <defs><radialGradient id="obsph" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a867c"/><stop offset=".6" stop-color="#EDE8DC"/><stop offset="1" stop-color="#c9c3b5"/></radialGradient></defs>
    ${Array.from({length:120},(_,i)=>{const a=i/120*Math.PI*2,L=i%10===0?16:6;return html`<line key=${i} x1=${Math.cos(a)*335} y1=${Math.sin(a)*335} x2=${Math.cos(a)*(335+L)} y2=${Math.sin(a)*(335+L)} stroke="#EDE8DC" stroke-opacity=".35"/>`})}
    ${RINGS.map(r=>html`<circle key=${r[0]} r=${rad(r[2])*.9} fill="none" stroke="#EDE8DC" stroke-opacity=${step===2?.4:.14} stroke-dasharray=${r[0]==='inner'?null:'1 6'}/>`)}
    ${cs.map((c,i)=>{const a=ang(c.id);const m=d.people.filter(p=>p.circles.includes(c.id));
      const cx=m.length?m.reduce((t,p)=>t+pos[p.key].x,0)/m.length:Math.cos(a)*240, cy=m.length?m.reduce((t,p)=>t+pos[p.key].y,0)/m.length:Math.sin(a)*240;
      const r=m.length?Math.max(46,...m.map(p=>Math.hypot(pos[p.key].x-cx,pos[p.key].y-cy)+34)):34;
      return html`<g key=${c.id} class="ob-in"><circle class="terr" cx=${cx} cy=${cy} r=${r} style=${{fill:cv(c.color),stroke:cv(c.color)}} fill-opacity=".16" stroke-opacity=".7" stroke-dasharray="2 5"/>
        <text x=${cx} y=${cy-r-8} text-anchor="middle" style=${{fill:cv(c.color),font:'600 13px var(--mono)',letterSpacing:'.08em'}}>${c.name.toUpperCase()}</text></g>`})}
    ${d.links.map(([a,b])=>pos[a]&&pos[b]&&html`<line key=${a+b} class="ob-in" x1=${pos[a].x} y1=${pos[a].y} x2=${pos[b].x} y2=${pos[b].y} stroke="#EDE8DC" stroke-opacity=".55" stroke-width="1.6"/>`)}
    ${d.people.map(p=>{const c=cs.find(x=>x.id===p.circles[0]);const q=pos[p.key];return html`<g key=${p.key} class="ob-in"><g class="mv" style=${{transform:`translate(${q.x}px,${q.y}px)`}}>
      <circle r="15" style=${{fill:c?cv(c.color):'#9A9381'}}/>${p.ring==='inner'&&html`<circle r="8" fill="none" stroke="#12120F" stroke-opacity=".5"/>`}
      <text y="32" text-anchor="middle" style=${{fill:'#EDE8DC',font:'500 15px var(--display)'}}>${first({name:p.name})}</text></g></g>`})}
    <circle r="22" fill="url(#obsph)"/><text y="44" text-anchor="middle" style=${{fill:'#EDE8DC',font:'600 11px var(--mono)',letterSpacing:'.12em'}}>${(d.me||'YOU').toUpperCase()}</text>
  </svg>`;
}

function Onboarding({onDone}){
  const [step,setStep]=useState(0);
  const [d,setD]=useState({me:'',city:'',circles:[],people:[],links:[],interests:'',capacity:'cultivation'});
  const [nc,setNc]=useState('');
  const [np,setNp]=useState({name:'',pron:'',circles:[],ring:null});
  const [pi,setPi]=useState(0);
  const set=(k,v)=>setD(o=>({...o,[k]:v}));
  const addCircle=name=>{name=name.trim();if(!name||d.circles.some(c=>c.name.toLowerCase()===name.toLowerCase())||d.circles.length>=6)return;
    set('circles',[...d.circles,{id:'c'+Math.round(hash(name+Date.now())*1e8),name,color:COLORS[(d.circles.length+[3,0,2,1,5,4,6][d.circles.length%7])%7]}])};
  const addPerson=()=>{if(!np.name.trim()||!np.ring)return;setD(o=>({...o,people:[...o.people,{key:'k'+Date.now(),...np,name:np.name.trim(),pron:np.pron||'they/them',years:null,often:null,reach:null,lives:null,traj:'natural',likes:'',bday:''}]}));setNp({name:'',pron:'',circles:[],ring:null})};
  const upP=(i,k,v)=>setD(o=>({...o,people:o.people.map((p,j)=>j===i?{...p,[k]:v}:p)}));
  const toggleLink=(a,b)=>setD(o=>{const ex=o.links.find(l=>(l[0]===a&&l[1]===b)||(l[0]===b&&l[1]===a));return {...o,links:ex?o.links.filter(l=>l!==ex):[...o.links,[a,b]]}});
  const can=[true,d.circles.length>=1,d.people.length>=1,true,true,true,true][step];
  const p=d.people[pi];

  const finish=()=>{
    const today=iso(new Date());const base=seed();
    const ids={};const people=d.people.map((x,i)=>{const id='p'+(i+1);ids[x.key]=id;
      const ring=RINGS.find(r=>r[0]===x.ring)[2],yrs=(YEARS.find(y=>y[0]===x.years)||[0,0,1])[2],often=OFTEN.find(o=>o[0]===x.often),reach=REACH.find(r=>r[0]===x.reach);
      const fam=x.circles.some(c=>/famil/i.test((d.circles.find(q=>q.id===c)||{}).name||''));
      const stage=x.ring==='inner'?(yrs>=5?'Confidant':'Close friend'):x.ring==='close'?(yrs<1?'Burgeoning friendship':'Established friend'):x.ring==='familiar'?(yrs<1?'Familiar acquaintance':'Social ally'):(x.often==='rarely'&&yrs>=1?'Dormant connection':'New acquaintance');
      const season=x.often==='rarely'?'Resting':yrs<1&&x.often&&x.often!=='seasonal'?'Emerging':x.often==='weekly'?'Flourishing':'Steady';
      const P0=P(id,x.name,x.pron,x.circles,stage,season,x.traj,ring,null,clamp(ring*.9+.05),'Added during set-up',addDays(today,-Math.round(yrs*365)),d.city.trim()||'Here',
        x.likes.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean),[r2(ring*.8+.1),null,null,reach?reach[2]:null,null,null,null,null],DESIRE[x.traj]??.5,x.lives||'mixed',/^\d\d-\d\d$/.test(x.bday)?x.bday:'',{type:fam?'family':'friend'});
      P0.baseline={freq:often?often[2]:null,reach:x.reach||null};return P0});
    const st={...base,v:3,onboarded:true,today,user:{name:d.me.trim(),city:d.city.trim()||'Here',interests:d.interests.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean)},
      started:today,capacity:d.capacity,circles:d.circles,people,connections:d.links.map(([a,b])=>[ids[a],ids[b],.5]),ix:[],plans:[],pins:{},nextId:500,reflections:{},
      changes:[{date:today,text:`You began your Atlas with ${people.length} ${people.length===1?'person':'people'} across ${d.circles.length} circle${d.circles.length===1?'':'s'}.`}]};
    onDone(st);
  };
  const next=()=>{if(step===3&&pi<d.people.length-1){setPi(pi+1);return}if(step===6){finish();return}setStep(step+1);setPi(0)};
  const back=()=>{if(step===3&&pi>0){setPi(pi-1);return}setStep(Math.max(0,step-1))};

  return html`<div class="ob">
    <div class="ob-stage"><${Preview} d=${d} step=${step}/>
      <div class="ob-count mono-s">${d.people.length} people · ${d.circles.length} circles · ${d.links.length} connections</div></div>
    <div class="ob-panel">
      <div class="ob-steps" aria-label="Progress">${STEPS.map((t,i)=>html`<span key=${t} class=${i===step?'on':i<step?'done':''}>${t}</span>`)}</div>
      <div class="ob-body">
      ${step===0&&html`<div class="ob-q"><h1 class="disp ob-h">Your Atlas begins with you.</h1>
        <p class="serif ob-lede">Milieu maps the people in your life by how close they feel, not how often you talk. It takes about five minutes to start, and three people is enough.</p>
        <div class="field"><label for="ob-me">What should Milieu call you?</label><input id="ob-me" type="text" value=${d.me} onChange=${e=>set('me',e.target.value)} placeholder="Your first name"/></div>
        <div class="field"><label for="ob-city">Where do you live?</label><input id="ob-city" type="text" value=${d.city} onChange=${e=>set('city',e.target.value)} placeholder="City"/><span class="small muted" style=${{marginTop:4}}>Used to tell nearby friendships from long-distance ones.</span></div>
        <p class="small muted">Everything stays in this browser. Nothing is sent anywhere.</p></div>`}
      ${step===1&&html`<div class="ob-q"><h1 class="disp ob-h">Where does your life happen?</h1>
        <p class="serif ob-lede">Choose three to five circles: the places and groups your people come from. You can rename or add more later.</p>
        <div class="row">${CIRCLE_IDEAS.map(c=>{const on=d.circles.find(x=>x.name===c);return html`<button key=${c} type="button" class="chip" aria-pressed=${!!on} onClick=${()=>on?set('circles',d.circles.filter(x=>x!==on)):addCircle(c)}>${c}</button>`})}</div>
        <form class="row" style=${{flexWrap:'nowrap'}} onSubmit=${e=>{e.preventDefault();addCircle(nc);setNc('')}}><input id="ob-nc" type="text" value=${nc} onChange=${e=>setNc(e.target.value)} placeholder="Your own, e.g. Tuesday choir"/><button class="btn sm quiet">Add</button></form>
        <div class="ob-list">${d.circles.map((c,i)=>html`<div key=${c.id} class="ob-item"><span class="dot" style=${{background:cv(c.color),width:14,height:14}}></span>
          <input type="text" aria-label="Circle name" value=${c.name} onChange=${e=>set('circles',d.circles.map(x=>x===c?{...x,name:e.target.value}:x))}/>
          <button type="button" class="link small" onClick=${()=>set('circles',d.circles.map(x=>x===c?{...x,color:COLORS[(COLORS.indexOf(x.color)+1)%COLORS.length]}:x))}>Colour</button>
          <button type="button" class="link small muted" aria-label=${`Remove ${c.name}`} onClick=${()=>set('circles',d.circles.filter(x=>x!==c))}>✕</button></div>`)}</div>
        ${d.circles.length>5&&html`<p class="small muted">Six is the limit for now. Fewer circles make a clearer Atlas.</p>`}</div>`}
      ${step===2&&html`<div class="ob-q"><h1 class="disp ob-h">Who is in your world?</h1>
        <p class="serif ob-lede">Start with the people closest to you, then work outward. Three is enough to begin; around ten gives your Atlas some shape.</p>
        <form class="ob-add" onSubmit=${e=>{e.preventDefault();addPerson()}}>
          <div class="row" style=${{flexWrap:'nowrap'}}><input id="ob-pn" type="text" value=${np.name} onChange=${e=>setNp({...np,name:e.target.value})} placeholder="Name"/>
            <input id="ob-pp" type="text" value=${np.pron} onChange=${e=>setNp({...np,pron:e.target.value})} placeholder="Pronouns" style=${{maxWidth:130}} aria-label="Pronouns (optional)"/></div>
          <div class="field"><label>How close do they feel?</label><${Choice} label="Closeness" opts=${RINGS} v=${np.ring} on=${v=>setNp({...np,ring:v})}/></div>
          <div class="field"><label>Which circles?</label><div class="row">${d.circles.map(c=>html`<button key=${c.id} type="button" class="chip sm" aria-pressed=${np.circles.includes(c.id)} onClick=${()=>setNp({...np,circles:np.circles.includes(c.id)?np.circles.filter(x=>x!==c.id):[...np.circles,c.id]})}><span class="dot" style=${{background:cv(c.color)}}></span>${c.name}</button>`)}</div></div>
          <div class="row" style=${{justifyContent:'space-between'}}><span class="small muted">${!np.name.trim()?'':!np.ring?'Choose how close they feel.':''}</span><button class="btn sm" disabled=${!np.name.trim()||!np.ring}>Add ${np.name.trim()?first({name:np.name.trim()}):'person'}</button></div>
        </form>
        <div class="ob-list">${d.people.map(x=>html`<div key=${x.key} class="ob-item"><span class="dot" style=${{background:cv((d.circles.find(c=>c.id===x.circles[0])||{color:'ink-3'}).color),width:14,height:14}}></span>
          <span style=${{flex:1}}><b>${x.name}</b> <span class="small muted">${RINGS.find(r=>r[0]===x.ring)[1].toLowerCase()}</span></span>
          <button type="button" class="link small muted" aria-label=${`Remove ${x.name}`} onClick=${()=>set('people',d.people.filter(y=>y!==x))}>✕</button></div>`)}</div>
        <p class="mono-s muted">${d.people.length<3?`${3-d.people.length} more to begin comfortably`:d.people.length<10?`${d.people.length} added · add more or continue`:`${d.people.length} added · plenty to begin`}</p></div>`}
      ${step===3&&p&&html`<div class="ob-q" key=${p.key}><div class="mono muted">${pi+1} of ${d.people.length} · every question is optional</div><h1 class="disp ob-h">${p.name}</h1>
        <div class="field"><label>How long have you known ${first(p)}?</label><${Choice} label="Years known" opts=${YEARS} v=${p.years} on=${v=>upP(pi,'years',v)}/></div>
        <div class="field"><label>How often are you in touch?</label><${Choice} label="Frequency" opts=${OFTEN} v=${p.often} on=${v=>upP(pi,'often',v)}/></div>
        <div class="field"><label>Who usually reaches out?</label><${Choice} label="Initiative" opts=${REACH} v=${p.reach} on=${v=>upP(pi,'reach',v)}/></div>
        <div class="field"><label>Where does the relationship live?</label><${Choice} label="Context" opts=${LIVES} v=${p.lives} on=${v=>upP(pi,'lives',v)}/><span class="small muted" style=${{marginTop:4}}>Do you only see each other at work, class or a group, or do you make plans of your own?</span></div>
        <div class="field"><label>What would you like for it?</label><${Choice} label="Trajectory" opts=${TRAJ.map(t=>[t[0],t[1]])} v=${p.traj} on=${v=>upP(pi,'traj',v||'natural')}/></div>
        <div class="row" style=${{flexWrap:'nowrap'}}><div class="field" style=${{flex:2}}><label for="ob-lk">What do they love?</label><input id="ob-lk" type="text" value=${p.likes} onChange=${e=>upP(pi,'likes',e.target.value)} placeholder="film, cycling, cooking"/></div>
          <div class="field" style=${{flex:1}}><label for="ob-bd">Birthday</label><input id="ob-bd" type="text" value=${p.bday} onChange=${e=>upP(pi,'bday',e.target.value)} placeholder="MM-DD"/></div></div></div>`}
      ${step===4&&html`<div class="ob-q"><h1 class="disp ob-h">Who knows whom?</h1>
        <p class="serif ob-lede">Tap the people each person knows. These threads show where your circles overlap, and who might enjoy meeting.</p>
        ${d.people.length<2?html`<p class="empty">Add a second person to draw connections.</p>`:d.people.map(a=>html`<div key=${a.key} class="field"><label>${a.name} knows</label><div class="row">${d.people.filter(b=>b!==a).map(b=>{const on=d.links.some(l=>(l[0]===a.key&&l[1]===b.key)||(l[1]===a.key&&l[0]===b.key));return html`<button key=${b.key} type="button" class="chip sm" aria-pressed=${on} onClick=${()=>toggleLink(a.key,b.key)}>${first(b)}</button>`})}</div></div>`)}</div>`}
      ${step===5&&html`<div class="ob-q"><h1 class="disp ob-h">How much do you have to give right now?</h1>
        <p class="serif ob-lede">This shapes how many suggestions you see and what kind. Change it whenever life changes.</p>
        <div>${CAPS.map(([k,l,t])=>html`<button key=${k} type="button" class="capmode" aria-pressed=${d.capacity===k} onClick=${()=>set('capacity',k)}><span class="dot" style=${{width:16,height:16,marginTop:4,background:d.capacity===k?'var(--moss)':'var(--sunk)'}}></span><span><b class="disp-m" style=${{fontSize:18}}>${l}</b><br/><span class="small muted">${t}</span></span></button>`)}</div>
        <div class="field"><label for="ob-int">Your own interests</label><input id="ob-int" type="text" value=${d.interests} onChange=${e=>set('interests',e.target.value)} placeholder="film, ceramics, long walks"/><span class="small muted" style=${{marginTop:4}}>Used to spot shared interests and possible gatherings.</span></div></div>`}
      ${step===6&&html`<div class="ob-q"><h1 class="disp ob-h">This is your Atlas${d.me.trim()?`, ${d.me.trim()}`:''}.</h1>
        <p class="serif ob-lede">${d.people.length} ${d.people.length===1?'person':'people'} across ${list(d.circles.map(c=>c.name))}${d.links.length?`, held together by ${d.links.length} connection${d.links.length===1?'':'s'}`:''}. It will change as you log time together: people drift inward or outward with how things feel, never just with how often you talk.</p>
        <p class="small muted">What you said about each person is a starting guess. Milieu treats it as uncertain until check-ins confirm or correct it.</p></div>`}
      </div>
      <div class="ob-foot">${step>0?html`<button class="btn quiet" onClick=${back}>Back</button>`:html`<button class="link small muted" onClick=${()=>onDone({...seed(),v:3,onboarded:true,sample:true})}>Explore with sample people instead</button>`}
        <button class="btn" disabled=${!can} onClick=${next}>${step===0?'Begin':step===6?'Enter Milieu':step===3&&pi<d.people.length-1?`Next: ${first(d.people[pi+1])}`:step===3?'Done with details':'Continue'}</button></div>
    </div></div>`;
}
const r2=v=>Math.round(v*100)/100;
export {Onboarding};
