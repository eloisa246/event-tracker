import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {ConnFields,Chips,connStrength,connKey} from './fields.js';
import {SyncPanel} from './syncpanel.js';
import {REL_TYPES,FAMILY_T,CONN_S} from '../lib/vocab.js';
import {LS} from '../App.js';
import {T0,addDays,ago,avg,first,fmt,relDay,toD} from '../lib/helpers.js';
import {momWord,stageSuggest} from '../lib/intelligence.js';
import {P,seed} from '../lib/seed.js';
import {CAPS,DIML,INCIDENTAL,STAGES,TRAJ,TYPES,USER,WHATS,cv} from '../lib/vocab.js';
import {ARCH} from '../screens/Profile.js';
import {Glyph,Seg,Sheet,circleColor} from '../ui/atoms.js';

function Menu({ui}){const c=()=>ui.setSheet(null);
  return html`<${Sheet} title="Log or add" onClose=${c}><div class="menu">
    <button onClick=${()=>ui.log({},'quick')}><span><b>Quick log</b><br/><span class="small muted">Who, when, what. Done.</span></span><span class="mono-s">10 sec</span></button>
    <button onClick=${()=>ui.log({},'checkin')}><span><b>Check-in</b><br/><span class="small muted">A few taps on how it felt.</span></span><span class="mono-s">30 sec</span></button>
    <button onClick=${()=>ui.log({},'reflect')}><span><b>Reflection</b><br/><span class="small muted">For the meaningful or complicated ones.</span></span><span class="mono-s">2–3 min</span></button>
    <button onClick=${()=>ui.setSheet({t:'person'})}><span><b>Add a person</b><br/><span class="small muted">Someone new in your life.</span></span><span class="mono-s">＋</span></button>
    <button onClick=${()=>ui.plan({})}><span><b>Plan or reminder</b><br/><span class="small muted">Something to look forward to, or not forget.</span></span><span class="mono-s">＋</span></button>
  </div><//>`}

const QS={energy:'How did you leave?',ease:'How at ease were you?',mutual:'Did curiosity feel mutual?',more:'Would you like more time together?',learned:'Did you learn something meaningful about each other?',understood:'Did you feel understood or appreciated?',rely:'Did they follow through on something?',support:'Was support given or received?'};
const QDIM={mutual:'recip',learned:'intimacy',understood:'valid',rely:'trust',support:'support'};
function pickQs(ui,people,mode){
  if(mode==='reflect')return ['energy','ease','mutual','more','learned','understood','rely','support'];
  const ps=people.map(id=>ui.byId[id]).filter(Boolean);
  const cands=['mutual','understood','learned','more','rely','support'].map(q=>{const k=QDIM[q];const unk=ps.length?avg(ps.map(p=>k?(p.dims[k]==null?1:(1-ui.ST[p.id].conf)*.7):.45)):.5;return [q,unk]}).sort((a,b)=>b[1]-a[1]);
  return ['energy','ease',...cands.slice(0,2).map(c=>c[0])];
}
function LogSheet({ui,pre,mode0}){
  const {s,byId}=ui,T=s.today;
  const [mode,setMode]=useState(mode0||'quick');
  const [people,setPeople]=useState(pre.people||[]);
  const [q,setQ]=useState('');
  const [date,setDate]=useState(pre.date||T);
  const [what,setWhat]=useState(pre.what||'');
  const [kind,setKind]=useState(pre.kind||'intentional');
  const [setting,setSetting]=useState(pre.setting||(pre.what&&INCIDENTAL.has(pre.what)?'shared':'own'));
  const [init,setInit]=useState(pre.init||'me');
  const [note,setNote]=useState('');
  const [same,setSame]=useState(true);
  const [focus,setFocus]=useState(null);
  const [feel,setFeel]=useState({});
  const [rem,setRem]=useState({text:'',type:'memories',tag:''});
  const [fu,setFu]=useState('');
  const qs=pickQs(ui,people,mode);
  const fid=same?'_':(focus&&people.includes(focus)?focus:people[0]);
  const cur=feel[fid]||{};
  const setF=(k,v)=>setFeel(o=>({...o,[fid]:{...(o[fid]||{}),[k]:o[fid]&&o[fid][k]===v?undefined:v}}));
  const matches=q.trim()?s.people.filter(p=>!people.includes(p.id)&&p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0,6):[];
  const suggestions=s.people.filter(p=>!people.includes(p.id)).sort((a,b)=>(ui.ST[a.id].since??999)-(ui.ST[b.id].since??999)).slice(0,6);
  const pickWhat=w=>{setWhat(w);setSetting(INCIDENTAL.has(w)?'shared':'own');if(INCIDENTAL.has(w)){setKind('incidental');setInit('na')}else if(kind==='incidental'){setKind('intentional');setInit('me')}};
  const save=()=>{if(!people.length||!what.trim())return;
    let fe=null;if(mode!=='quick'){fe={};people.forEach(id=>{const src=same?feel['_']:feel[id];if(src&&Object.values(src).some(v=>v!==undefined))fe[id]={...src}});if(!Object.keys(fe).length)fe=null}
    const e={id:'i'+(s.nextId+Math.floor(Math.random()*1e6)),date,people,what:what.trim(),kind,setting,init:kind==='incidental'&&init==='me'?'na':init,fmt:people.length>1?'group':'one',level:fe?mode:'quick',feel:fe,note:note.trim(),remember:mode==='reflect'&&rem.text.trim()?rem:null,followup:fu||null};
    ui.submitLog(e)};
  const Q=(k)=>{const lab=html`<div class="lab">${QS[k]}</div>`;
    if(k==='energy')return html`<div class="q" key=${k}>${lab}<${Seg} opts=${[[-1,'Drained'],[0,'Neutral'],[1,'Energised']]} v=${cur.energy} on=${v=>setF('energy',v)}/></div>`;
    if(k==='ease')return html`<div class="q" key=${k}>${lab}<div class="dots5" role="group">${[1,2,3,4,5].map(n=>html`<button key=${n} aria-label=${`Ease ${n} of 5`} aria-pressed=${cur.ease!=null&&n<=cur.ease} onClick=${()=>setF('ease',n)} style=${{width:20+n*3,height:20+n*3}}></button>`)}<span class="mono-s muted">${cur.ease?['Guarded','Careful','Fine','Easy','Fully myself'][cur.ease-1]:''}</span></div></div>`;
    if(k==='mutual')return html`<div class="q" key=${k}>${lab}<${Seg} opts=${[[0,'Mostly me'],[.5,'Somewhat'],[1,'Both ways'],['na','Hard to say']]} v=${cur.mutual} on=${v=>setF('mutual',v)}/></div>`;
    if(k==='more')return html`<div class="q" key=${k}>${lab}<${Seg} opts=${[[-1,'A little less'],[0,'About right'],[1,'More, please']]} v=${cur.more} on=${v=>setF('more',v)}/></div>`;
    return html`<div class="q" key=${k}>${lab}<${Seg} opts=${[[true,'Yes'],[false,'Not really'],['na','Didn’t come up']]} v=${cur[k]} on=${v=>setF(k,v)}/></div>`};
  return html`<${Sheet} title=${mode==='quick'?'Quick log':mode==='checkin'?'Check-in':'Reflection'} kicker=${mode==='quick'?'About 10 seconds':mode==='checkin'?'About 30 seconds':'Two or three minutes'} onClose=${()=>ui.setSheet(null)}>
    <div class="modes" role="group" aria-label="Depth">${[['quick','Quick log','10 sec'],['checkin','Check-in','30 sec'],['reflect','Reflection','2–3 min']].map(([k,l,t])=>html`<button key=${k} aria-pressed=${mode===k} onClick=${()=>setMode(k)}><b>${l}</b><span class="mono-s">${t}</span></button>`)}</div>
    <div class="q"><div class="lab">Who</div>
      <div class="row">${people.map(id=>html`<button key=${id} class="chip" aria-pressed="true" onClick=${()=>setPeople(people.filter(x=>x!==id))}>${byId[id].name} ✕</button>`)}</div>
      <input id="logwho" type="search" placeholder="Type a name" value=${q} onChange=${e=>setQ(e.target.value)} aria-label="Find a person"/>
      <div class="row">${(matches.length?matches:suggestions).map(p=>html`<button key=${p.id} class="chip sm" onClick=${()=>{setPeople([...people,p.id]);setQ('')}}>＋ ${p.name}</button>`)}</div></div>
    <div class="q"><div class="lab">When</div><div class="row"><${Seg} opts=${[[T,'Today'],[addDays(T,-1),'Yesterday'],[addDays(T,-2),'2 days ago']]} v=${date} on=${setDate}/><input id="logdate" type="date" value=${date} max=${T} onChange=${e=>e.target.value&&setDate(e.target.value)} style=${{width:'auto'}} aria-label="Pick a date"/></div></div>
    <div class="q"><div class="lab">What</div><div class="row">${WHATS.map(w=>html`<button key=${w} class="chip sm" aria-pressed=${what===w} onClick=${()=>pickWhat(w)}>${w}</button>`)}</div>
      <input id="logwhat" type="text" placeholder="Or describe it" value=${WHATS.includes(what)?'':what} onChange=${e=>setWhat(e.target.value)}/></div>
    <div class="row" style=${{gap:16}}><div class="q"><div class="lab">Planned, or in passing?</div><${Seg} opts=${[['intentional','Planned'],['incidental','In passing']]} v=${kind} on=${v=>{setKind(v);setInit(v==='incidental'?'na':'me')}}/></div>
      <div class="q"><div class="lab">Where?</div><${Seg} opts=${[['shared','Our usual shared place'],['own','Somewhere of our own']]} v=${setting} on=${setSetting}/></div>
      ${kind==='intentional'&&html`<div class="q"><div class="lab">Whose idea?</div><${Seg} opts=${[['me','Mine'],['them',people.length===1?first(byId[people[0]]):'Theirs'],['mutual','Both']]} v=${init} on=${setInit}/></div>`}</div>
    ${mode!=='quick'&&people.length>0&&html`<div style=${{display:'flex',flexDirection:'column',gap:16,borderTop:'2px solid var(--ink)',paddingTop:14}}>
      <div class="row" style=${{justifyContent:'space-between'}}><span class="mono-s muted">${mode==='checkin'?`Asking ${qs.length} of 8 · skipping what Milieu already has a sense of`:'All eight questions'}</span>
        ${people.length>1&&html`<${Seg} opts=${[[true,'Same for everyone'],[false,'Per person']]} v=${same} on=${setSame}/>`}</div>
      ${!same&&html`<div class="row">${people.map(id=>html`<button key=${id} class="chip sm" aria-pressed=${fid===id} onClick=${()=>setFocus(id)}>${first(byId[id])}${feel[id]?' ●':''}</button>`)}</div>`}
      ${qs.map(Q)}
      ${mode==='reflect'&&html`<div class="q"><div class="lab">Anything worth remembering?</div><textarea id="remtext" placeholder="A line they said, a plan, a detail" value=${rem.text} onChange=${e=>setRem({...rem,text:e.target.value})}></textarea>
        <div class="row">${ARCH.map(([k,l])=>html`<button key=${k} class="chip sm" aria-pressed=${rem.type===k} onClick=${()=>setRem({...rem,type:k})}>${l}</button>`)}</div>
        ${rem.type==='wants'&&html`<input id="remtag" type="text" placeholder="Related interest, e.g. film" value=${rem.tag} onChange=${e=>setRem({...rem,tag:e.target.value.toLowerCase()})}/>`}</div>
        <div class="q"><div class="lab">Did you talk about plans? Set a follow-up</div><div class="row"><${Seg} opts=${[['','No'],[addDays(T,3),'In 3 days'],[addDays(T,7),'In a week']]} v=${fu} on=${setFu}/></div></div>`}
    </div>`}
    <div class="q"><div class="lab">Note <span class="muted small" style=${{fontWeight:400}}>optional</span></div><textarea id="lognote" value=${note} onChange=${e=>setNote(e.target.value)} placeholder="Is there anything worth remembering?"></textarea></div>
    <div class="row" style=${{justifyContent:'space-between'}}><span class="small muted">${!people.length?'Choose at least one person.':!what.trim()?'Say what you did.':''}</span><button class="btn" disabled=${!people.length||!what.trim()} onClick=${save}>Save</button></div>
  <//>`;
}
function Result({ui,r}){
  const {s,ST,byId}=ui;const {res,before,entry}=r;
  return html`<${Sheet} title="Logged" kicker=${`${entry.what} · ${fmt(entry.date)}`} onClose=${()=>ui.setSheet(null)}>
    ${res.map(({id,ch})=>{const p=byId[id];if(!p)return null;const b=before[id].st,a=ST[id];const sug=stageSuggest(p,a);
      const mc=momWord(a.mom)!==momWord(b.mom);
      return html`<section key=${id}><div class="row" style=${{marginBottom:6}}><${Glyph} p=${p} size=${44} color=${cv(circleColor(s,p))}/><b class="disp-m" style=${{fontSize:20}}>${p.name}</b></div>
        ${ch.filter(c=>!c.kept).length===0&&!mc?html`<p class="small muted">${entry.level==='quick'?'Logged to the timeline. No feelings asked, so the read stays as it was.':'Nothing shifted enough to mention. One moment rarely does.'}</p>`:null}
        ${ch.map((c,i)=>html`<div class="change" key=${i}><span><b style=${{fontWeight:600}}>${c.text||DIML[c.k]||(c.k==='desire'?'Your desire':c.k)}</b>${c.kept?' · unchanged':''}</span>
          <span class="mono-s num">${c.from!==undefined&&c.to!==undefined?(c.from==null?`first read`:`${c.to>c.from?'↑':'↓'} ${Math.abs(Math.round((c.to-c.from)*100))}`):''}</span><span class="small muted" style=${{gridColumn:'1/-1'}}>${c.why}</span></div>`)}
        ${mc&&html`<div class="change"><span><b style=${{fontWeight:600}}>Momentum</b> · ${momWord(b.mom).toLowerCase()} → ${momWord(a.mom).toLowerCase()}</span><span class="mono-s">${a.mom>b.mom?'↑':'↓'}</span><span class="small muted" style=${{gridColumn:'1/-1'}}>Recent 30 days compared with the three months before.</span></div>`}
        ${sug&&html`<div class="banner" style=${{marginTop:10}}><div style=${{flex:1,minWidth:180}}><b>Suggested stage: ${sug.to}.</b> ${sug.why}</div><button class="btn sm" onClick=${()=>{ui.upd(n=>{const x=n.people.find(q=>q.id===id);x.stage=sug.to;n.changes.unshift({date:n.today,text:`${first(x)} moved to ${sug.to}.`})});ui.setToast(`${first(p)} is now ${sug.to}.`)}}>Accept</button><button class="btn sm ghost" onClick=${()=>ui.upd(n=>{n.people.find(q=>q.id===id).stageDismissed[sug.to]=1})}>Not yet</button></div>`}
      </section>`})}
    <p class="small muted">Changes are small on purpose: each check-in moves a reading about a quarter of the way toward what you reported. Anything can be overridden in the person’s read.</p>
    <div class="row"><button class="btn" onClick=${()=>ui.setSheet(null)}>Done</button>${res.length===1&&html`<button class="btn ghost" onClick=${()=>{ui.setSheet(null);ui.go('person',res[0].id)}}>Open profile</button>`}<button class="btn ghost" onClick=${()=>ui.plan({people:entry.people})}>Plan the next one</button></div>
  <//>`;
}
function PlanSheet({ui,pre}){
  const {s,byId}=ui,T=s.today;const [title,setTitle]=useState(pre.title||'');const [type,setType]=useState(pre.type||'plan');const [date,setDate]=useState(pre.date||addDays(T,3));const [people,setPeople]=useState(pre.people||[]);const [note,setNote]=useState('');const [q,setQ]=useState('');
  const matches=s.people.filter(p=>!people.includes(p.id)&&(!q.trim()||p.name.toLowerCase().includes(q.toLowerCase()))).slice(0,6);
  return html`<${Sheet} title="New plan" onClose=${()=>ui.setSheet(null)}>
    <div class="field"><label for="pt">What</label><input id="pt" type="text" value=${title} onChange=${e=>setTitle(e.target.value)} placeholder="Dinner at the Kedzie house"/></div>
    <div class="q"><div class="lab">Kind</div><${Seg} opts=${[['plan','Plan'],['reminder','Reminder'],['milestone','Their milestone'],['follow-up','Follow-up']]} v=${type} on=${setType}/></div>
    <div class="q"><div class="lab">When</div><div class="row"><${Seg} opts=${[[addDays(T,1),'Tomorrow'],[addDays(T,(13-toD(T).getUTCDay())%7||7),'Saturday'],[addDays(T,7),'In a week']]} v=${date} on=${setDate}/><input id="pd" type="date" value=${date} min=${T} onChange=${e=>e.target.value&&setDate(e.target.value)} style=${{width:'auto'}} aria-label="Pick a date"/></div></div>
    <div class="q"><div class="lab">With</div><div class="row">${people.map(id=>byId[id]&&html`<button key=${id} class="chip" aria-pressed="true" onClick=${()=>setPeople(people.filter(x=>x!==id))}>${byId[id].name} ✕</button>`)}</div>
      <input id="pq" type="search" placeholder="Add someone" value=${q} onChange=${e=>setQ(e.target.value)} aria-label="Find a person"/><div class="row">${matches.map(p=>html`<button key=${p.id} class="chip sm" onClick=${()=>{setPeople([...people,p.id]);setQ('')}}>＋ ${p.name}</button>`)}</div></div>
    <div class="field"><label for="pn">Note</label><textarea id="pn" value=${note} onChange=${e=>setNote(e.target.value)}></textarea></div>
    <div class="row" style=${{justifyContent:'flex-end'}}><button class="btn" disabled=${!title.trim()} onClick=${()=>{ui.upd(n=>{n.plans.push({id:'pl'+(n.nextId++),date,title:title.trim(),type,people,note:note.trim()})});ui.setSheet(null);ui.setToast(`Added for ${relDay(date,T).toLowerCase()}.`)}}>Add to plans</button></div>
  <//>`;
}
function PersonSheet({ui}){
  const {s}=ui,T=s.today;const [d,setD]=useState({name:'',pron:'',how:'',when:T,circles:[],stage:'New acquaintance',traj:'natural',interests:'',close:.25,city:USER.city,bday:'',type:'friend',types:[]});
  const S=(k,v)=>setD({...d,[k]:v});
  return html`<${Sheet} title="Add a person" onClose=${()=>ui.setSheet(null)}>
    <div class="form"><div class="field"><label for="np-n">Name</label><input id="np-n" type="text" value=${d.name} onChange=${e=>S('name',e.target.value)}/></div>
      <div class="field"><label for="np-p">Pronouns</label><input id="np-p" type="text" placeholder="she/her, he/him, they/them" value=${d.pron} onChange=${e=>S('pron',e.target.value)}/></div>
      <div class="field"><label for="np-h">How you met</label><input id="np-h" type="text" value=${d.how} onChange=${e=>S('how',e.target.value)}/></div>
      <div class="field"><label for="np-w">When</label><input id="np-w" type="date" value=${d.when} max=${T} onChange=${e=>S('when',e.target.value)}/></div>
      <div class="field"><label for="np-c">City</label><input id="np-c" type="text" value=${d.city} onChange=${e=>S('city',e.target.value)}/></div>
      <div class="field"><label for="np-i">Interests</label><input id="np-i" type="text" placeholder="film, cycling" value=${d.interests} onChange=${e=>S('interests',e.target.value)}/></div>
      
      <div class="field"><label for="np-s">Stage</label><select id="np-s" value=${d.stage} onChange=${e=>S('stage',e.target.value)}>${STAGES.map(t=>html`<option key=${t}>${t}</option>`)}</select></div>
      <div class="field"><label for="np-tr">What you’d like</label><select id="np-tr" value=${d.traj} onChange=${e=>S('traj',e.target.value)}>${TRAJ.map(t=>html`<option key=${t[0]} value=${t[0]}>${t[1]}</option>`)}</select></div></div>
    <div class="field"><label>Relationship · choose any that fit</label><${Chips} label="Relationship types" opts=${REL_TYPES} v=${d.types} on=${v=>S('types',v)}/></div>
    <div class="field"><label>Circles</label><div class="row">${s.circles.map(c=>html`<button key=${c.id} class="chip sm" aria-pressed=${d.circles.includes(c.id)} onClick=${()=>S('circles',d.circles.includes(c.id)?d.circles.filter(x=>x!==c.id):[...d.circles,c.id])}><span class="dot" style=${{background:cv(c.color)}}></span>${c.name}</button>`)}</div></div>
    <div class="field"><label for="np-cl">How close do you feel, for now?</label><input id="np-cl" type="range" min=".05" max="1" step=".01" value=${d.close} onChange=${e=>S('close',+e.target.value)}/><span class="small muted">${d.close<.3?'At the edge of your world':d.close<.55?'Familiar':d.close<.8?'Close':'Inner circle'}</span></div>
    <div class="row" style=${{justifyContent:'flex-end'}}><button class="btn" disabled=${!d.name.trim()} onClick=${()=>{let nid;ui.upd(n=>{nid='p'+(n.nextId++);const p=P(nid,d.name.trim(),d.pron.trim()||'they/them',d.circles,d.stage,'Emerging',d.traj,d.close,null,.3,d.how.trim()||'Not noted yet',d.when,d.city.trim()||USER.city,d.interests.split(',').map(t=>t.trim().toLowerCase()).filter(Boolean),[null,null,null,null,null,null,null,null,null],.5,'contextual','',{types:d.types.length?d.types:['acquaintance'],type:d.types.some(t=>FAMILY_T.has(t))?'family':'friend'});n.people.push(p);n.changes.unshift({date:n.today,text:`${p.name} joined your Atlas.`})});ui.setSheet(null);setTimeout(()=>ui.go('person',nid),0);ui.setToast(`${d.name.trim()} is in your Atlas.`)}}>Add to Atlas</button></div>
  <//>`;
}
function CapSheet({ui}){const {s}=ui;
  return html`<${Sheet} title="Social capacity" kicker="How much do you have to give right now?" onClose=${()=>ui.setSheet(null)}>
    <div>${CAPS.map(([k,l,d],i)=>html`<button key=${k} class="capmode" aria-pressed=${s.capacity===k} onClick=${()=>{ui.upd(n=>{n.capacity=k});ui.setToast(`${l}. Suggestions have adjusted.`)}}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="none" style=${{stroke:'var(--ink)'}}/><circle cx="14" cy="14" r=${11-i*2.2} style=${{fill:s.capacity===k?'var(--moss)':'var(--sunk)'}}/></svg>
      <span><b class="disp-m" style=${{fontSize:19}}>${l}</b><br/><span class="small muted">${d}</span></span></button>`)}</div>
    <p class="small muted">Grief, moving, burnout and starting over all change what’s possible. Lower capacity is a setting, not a failure.</p>
  <//>`}
function DateSheet({ui}){const {s}=ui;
  return html`<${Sheet} title=${fmt(s.today,{weekday:'long',day:'numeric',month:'long'})} kicker="Settings" onClose=${()=>ui.setSheet(null)}>
    <div class="q"><div class="lab">Motion</div><${Seg} opts=${[['full','Gentle movement'],['reduced','Still']]} v=${(s.prefs||{}).motion==='reduced'?'reduced':'full'} on=${v=>ui.upd(n=>{n.prefs={...(n.prefs||{}),motion:v}})}/><span class="small muted">“Still” stops breathing, ripples and blooms. Your device’s reduce-motion setting is always respected too.</span></div>
    <div class="q"><div class="lab">Touch feedback</div><${Seg} opts=${[[true,'On'],[false,'Off']]} v=${(s.prefs||{}).haptics!==false} on=${v=>ui.upd(n=>{n.prefs={...(n.prefs||{}),haptics:v}})}/><span class="small muted">A faint vibration when you select, place or connect people, on devices that support it.</span></div>
    <${DataSection} ui=${ui}/>
    <div style=${{borderTop:'1px solid var(--rule-2)',paddingTop:14}}><div class="lab" style=${{fontWeight:600,marginBottom:6}}>Simulated date</div><p class="small">Move time forward to see plans pass, birthdays arrive, momentum fade and new suggestions appear.</p></div>
    <div class="row"><button class="btn" onClick=${()=>ui.upd(n=>{n.today=addDays(n.today,1)})}>+1 day</button><button class="btn" onClick=${()=>ui.upd(n=>{n.today=addDays(n.today,7)})}>+1 week</button><button class="btn" onClick=${()=>ui.upd(n=>{n.today=addDays(n.today,30)})}>+1 month</button>
      ${s.today!==(s.started||T0)&&html`<button class="btn quiet" onClick=${()=>ui.upd(n=>{n.today=n.started||T0})}>Back to ${fmt(s.started||T0)}</button>`}</div>
    <div style=${{borderTop:'1px solid var(--rule)',paddingTop:14}}><p class="small muted">${s.sample?'These are fictional sample people.':'Your Atlas is saved only in this browser.'}</p>
      <div class="row" style=${{marginTop:6}}><button class="link small" onClick=${()=>{ui.upd(n=>{Object.keys(n).forEach(k=>delete n[k]);Object.assign(n,{v:4,onboarded:false})});ui.setSheet(null)}}>Start over with my own people</button>
      <button class="link small" onClick=${()=>{ui.upd(n=>{Object.assign(n,seed(),{v:4,onboarded:true,sample:true})});ui.setSheet(null);ui.setToast('Sample people loaded.')}}>Load sample people</button></div></div>
  <//>`}
function NotRight({ui,r}){const p=ui.byId[r.pid];const f=p?first(p):'them';
  const opts=[['space',`We’re giving each other distance`],['elsewhere','We’re in touch in ways Milieu doesn’t see'],['priority','Not a priority right now'],['wrong','This reading of the relationship is off']];
  return html`<${Sheet} title="Not right?" kicker=${r.title} onClose=${()=>ui.setSheet(null)}>
    <p class="small">Tell Milieu why, and it will adjust rather than ask again.</p>
    <div class="menu">${opts.map(([k,l])=>html`<button key=${k} onClick=${()=>{ui.upd(n=>{n.recs.dismissed[r.id]=1;n.recs.feedback[r.id]=k;const x=p&&n.people.find(q=>q.id===p.id);if(x){if(k==='space'){x.traj='distance';x.intents=['distance'];x.season='Drifting'}if(k==='elsewhere')x.season='Stable';if(k==='priority'){Object.keys(n.recs.snoozed);}}});ui.setSheet(null);
      ui.setToast(k==='space'?`Noted. Milieu will allow distance with ${f}, without reminders.`:k==='elsewhere'?`Marked steady. Milieu won’t count silence against it.`:k==='wrong'?'Dismissed. You can correct the read on their profile.':'Dismissed.');if(k==='wrong'&&p)ui.go('person',p.id)}}><span><b style=${{fontSize:17}}>${l}</b></span><span class="mono-s">→</span></button>`)}</div>
  <//>`}


export {Menu,QS,QDIM,pickQs,LogSheet,Result,PlanSheet,PersonSheet,CapSheet,DateSheet,NotRight};

function ConnSheet({ui,a,b}){
  const {s,byId}=ui;const A=byId[a],B=byId[b];
  const ex=s.connections.find(c=>(c[0]===a&&c[1]===b)||(c[0]===b&&c[1]===a));
  const [v,setV]=useState(ex?{s:(ex[3]&&ex[3].s)||connKey(ex[2]),type:ex[3]&&ex[3].type,mode:ex[3]&&ex[3].mode}:{s:null,type:null,mode:null});
  if(!A||!B)return null;
  const save=()=>{ui.upd(n=>{n.connections=n.connections.filter(c=>!((c[0]===a&&c[1]===b)||(c[0]===b&&c[1]===a)));n.connections.push([a,b,connStrength(v.s||'unknown'),{s:v.s||'unknown',type:v.type||null,mode:v.mode||null}])});ui.setSheet(null);ui.setToast(`Saved how ${first(A)} and ${first(B)} know each other.`)};
  return html`<${Sheet} title=${`${first(A)} & ${first(B)}`} kicker=${ex?'Edit connection':'New connection'} onClose=${()=>ui.setSheet(null)}>
    <${ConnFields} value=${v} onChange=${setV}/>
    <div class="row" style=${{justifyContent:'space-between'}}>${ex?html`<button class="link small muted" onClick=${()=>{ui.upd(n=>{n.connections=n.connections.filter(c=>c!==n.connections.find(c=>(c[0]===a&&c[1]===b)||(c[0]===b&&c[1]===a)))});ui.setSheet(null);ui.setToast('Connection removed.')}}>Remove connection</button>`:html`<span></span>`}
      <button class="btn" onClick=${save}>Save</button></div>
  <//>`;
}
export {ConnSheet};

function DataSection({ui}){
  const {s}=ui;const [msg,setMsg]=useState('');
  let saved='',persist=null;try{saved=localStorage.getItem(LS+'.savedAt')||'';persist=localStorage.getItem(LS+'.persist')}catch(e){}
  const download=()=>{const blob=new Blob([JSON.stringify(s,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`milieu-backup-${s.today||'today'}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);setMsg('Backup downloaded. If nothing appeared, your browser blocked the download here.')};
  const restore=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{const j=JSON.parse(r.result);if(!j||!j.people||!j.circles)throw 0;ui.upd(n=>{Object.keys(n).forEach(k=>delete n[k]);Object.assign(n,j,{v:4})});setMsg(`Restored ${j.people.length} people from ${f.name}.`)}catch(err){setMsg('That file isn’t a Milieu backup.')}};r.readAsText(f);e.target.value=''};
  return html`<div style=${{borderTop:'1px solid var(--rule-2)',paddingTop:14,display:'flex',flexDirection:'column',gap:8}}>
    <div class="lab" style=${{fontWeight:600}}>Sync across devices</div>
    <${SyncPanel} sync=${ui.sync}/>
    <div class="lab" style=${{fontWeight:600,marginTop:10}}>Your data</div>
    <p class="small">Saved automatically on this device${saved?`, last at ${new Date(saved).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}`:''}. ${persist==='1'?'Your browser has agreed to keep it even when space runs low.':'Your browser may clear it if storage runs low or you clear site data, so keep a backup.'} ${ui.sync&&ui.sync.status==='on'?'A locked copy also syncs to your account.':'Nothing is sent to any server.'}</p>
    <div class="row"><button class="btn sm" onClick=${download}>Download backup</button><label class="btn sm quiet" style=${{cursor:'pointer'}}>Restore from backup<input id="restore" type="file" accept="application/json,.json" onChange=${restore} style=${{display:'none'}}/></label></div>
    ${msg&&html`<p class="small muted" role="status">${msg}</p>`}</div>`;
}
