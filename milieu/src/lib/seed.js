import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {T0,addDays,ago,first,fmt} from '../lib/helpers.js';
import {DIMK} from '../lib/vocab.js';

const SEASON_MAP={Flourishing:'Deepening',Steady:'Stable',Resting:'Dormant',Receding:'Drifting',Rekindling:'Reconnecting'};
const TRAJ_MAP={romance:'closer',space:'distance',letgo:'distance'};
function P(id,name,pron,circles,stage,season,traj,close,closePast,signif,met,when,city,interests,d,desire,context,bday,x={}){
  season=SEASON_MAP[season]||season;traj=TRAJ_MAP[traj]||traj;
  const types=x.types||(x.type==='family'?['immediate']:x.type==='professional'?['mentor']:x.type==='community'?['community']:[STAGES_T[stage]||'friend']);
  return {id,name,pron,types,intents:x.intents||[traj],rhythm:x.rhythm||{freq:null,planned:null,mode:null,distance:city==='Chicago'?'city':city?'far':null,desired:null},type:x.type||(types.some(t=>['immediate','extended','chosen'].includes(t))?'family':'friend'),rel:x.rel||'',circles,stage,season,traj,close,closePast,signif,met:{how:met,when},city,interests,
    dims:Object.fromEntries(DIMK.map((k,i)=>[k,d[i]??null])),desire,context,bday,contact:{phone:x.phone||'',email:x.email||''},notes:x.notes||'',
    archive:{memories:x.memories||[],taught:x.taught||[],jokes:x.jokes||[],recs:x.recs||[],wants:x.wants||[],gifts:x.gifts||[],details:x.details||[]},
    manual:{},hist:{},stageDismissed:{}};
}
const STAGES_T={'New acquaintance':'acquaintance','Familiar acquaintance':'acquaintance','Social ally':'friend','Burgeoning friendship':'emerging','Established friend':'friend','Close friend':'closefriend','Confidant':'closefriend','Dormant connection':'friend'};
function seed(){
  const circles=[{id:'uni',name:'University',color:'peri'},{id:'studio',name:'Clay studio',color:'moss'},{id:'home',name:'Kedzie Ave',color:'clay'},{id:'union',name:'Tenants’ union',color:'slate'},{id:'shop',name:'Bookshop',color:'plum'},{id:'pdx',name:'Portland',color:'amber'},{id:'fam',name:'Family',color:'ox'}];
  const N=null;
  const people=[
  P('p1','Simone Achterberg','she/her',['uni'],'Burgeoning friendship','Emerging','closer',.55,N,.55,'Sat beside her at the first Visual Culture seminar','2026-09-02','Chicago',['film','essays','swimming'],[.72,.5,N,.7,.7,.75,N,.65],.8,'mixed','03-14',{email:'simone.a@uchi-example.edu',phone:'(312) 555-0148',notes:'Grew up in Utrecht. Writes about slow cinema. Dry, generous humour.',wants:[{t:'see the Chantal Akerman retrospective at the Siskel before it closes on 13 December',tag:'film'}],taught:['How to watch a long take without checking the time'],jokes:['“Is this a durational piece or just a long day?”'],recs:['Jeanne Dielman (1975)','The Monroe Street pool, early'],gifts:['A thermos that doesn’t leak. She complains about hers weekly.'],memories:[{d:'2026-10-18',t:'Walked from the Art Institute to the lake after seminar and talked for two hours.'}],details:['Oat milk','Hates being called Sim']}),
  P('p2','Luz Ferreira','they/them',['union','studio'],'Familiar acquaintance','Flourishing','closer',.38,N,.45,'Tenants’ union meeting about the Kedzie rent increase','2026-10-06','Chicago',['film','printmaking','organizing','cycling'],[.65,.3,.6,.55,.6,.7,.55,N],.7,'contextual','07-22',{email:'luz.f@example.org',wants:[{t:'start a film night for union members',tag:'film'}],recs:['Fruitvale Station'],details:['Cycles everywhere, including January']}),
  P('p3','Theo Lindqvist','he/him',['uni'],'Social ally','Flourishing','outside',.42,N,.4,'Same Thursday theory seminar','2026-09-03','Chicago',['architecture','jazz','cooking'],[.6,.35,.55,.6,.6,.65,N,.6],.65,'contextual','05-09',{wants:[{t:'find someone to go to the Green Mill with on a weeknight',tag:'jazz'}],details:['Argues for Koolhaas on principle'],rhythm:{freq:'weekly',planned:'passing',mode:'person',distance:'city',desired:'weekly'}}),
  P('p4','Priya Raman','she/her',['pdx'],'Confidant','Steady','maintain',.94,.95,.95,'Freshman dorm, the room across the hall','2016-09-20','Portland',['ceramics','hiking','novels','film'],[.95,.92,.95,.85,.95,.8,.92,.9],.9,'independent','12-03',{phone:'(503) 555-0193',wants:[{t:'visit Chicago in spring and see the Robie House',tag:'architecture'}],taught:['That you can call someone mid-crisis without apologising first'],jokes:['The emergency soup protocol'],gifts:['Pilot G2 0.38 refills, blue-black'],memories:[{d:'2025-08-10',t:'Drove to the coast the night before you moved.'}],rhythm:{freq:'monthly',planned:'planned',mode:'digital',distance:'far',desired:'fewweeks'}}),
  P('p5','Jonah Weiss','he/him',['pdx'],'Established friend','Resting','reconnect',.6,.78,.6,'Housemates on Belmont Street','2019-06-01','Portland',['jazz','cycling','cooking'],[.8,.65,.8,.5,.8,.75,.7,.7],.7,'independent','04-27',{notes:'Started a new job at the co-op bakery in the summer.',memories:[{d:'2021-02-13',t:'The ice storm week. Board games by candlelight.'}]}),
  P('p6','Celia Moreau','she/her',['fam'],'Close friend','Steady','maintain',.82,.8,.9,'Since the beginning','1999-04-11','Tucson',['gardening','novels','ceramics'],[.9,.7,.9,.75,.75,.7,.95,.7],.75,'independent','02-18',{types:['immediate'],type:'family',rel:'Mother',phone:'(520) 555-0110'}),
  P('p7','Rafael Moreau','he/him',['fam'],'Established friend','Steady','closer',.62,.55,.8,'Since the beginning','1999-04-11','Tucson',['jazz','baseball','cooking'],[.75,.4,.85,.5,.6,.6,.85,.5],.7,'independent','09-30',{types:['immediate'],type:'family',rel:'Father',notes:'Calls are easier when there is something specific to talk about.'}),
  P('p8','Lena Moreau','she/her',['fam'],'Confidant','Flourishing','maintain',.9,.8,.9,'Sister','2002-07-04','New York',['film','running','novels'],[.92,.88,.9,.85,.9,.85,.85,.9],.9,'independent','12-10',{types:['immediate'],type:'family',rel:'Sister',gifts:['Running socks, the Swiftwick ones']}),
  P('p9','Kofi Mensah','he/him',['home'],'Established friend','Steady','closer',.58,N,.6,'Answered his housemate listing','2026-08-28','Chicago',['cooking','football','ceramics','jazz'],[.75,.45,.75,.7,.8,.7,.75,.6],.6,'contextual','01-25',{jokes:['The great colander dispute'],rhythm:{freq:'live',planned:'passing',mode:'person',distance:'home',desired:'several'}}),
  P('p10','Bea Hartmann','she/her',['home'],'Familiar acquaintance','Steady','natural',.3,N,.3,'Housemate','2026-08-28','Chicago',['climbing','podcasts'],[.5,.2,.55,.4,.5,.45,N,N],.35,'contextual','06-02',{rhythm:{freq:'live',planned:'none',mode:'person',distance:'home',desired:null}}),
  P('p11','Marguerite Diallo','she/her',['studio'],'Social ally','Steady','maintain',.4,N,.5,'Runs the clay studio co-op','2026-09-01','Chicago',['ceramics','gardening','jazz'],[.7,.35,.8,.55,.7,.6,.75,.7],.5,'contextual','10-12',{type:'community',taught:['Trim the foot ring when it is leather-hard, not before']}),
  P('p12','Sam Okonjo','they/them',['studio'],'Burgeoning friendship','Flourishing','closer',.55,N,.6,'Shared a wheel at studio orientation','2026-09-01','Chicago',['ceramics','film','cooking','printmaking'],[.8,.55,.6,.75,.8,.85,.6,.75],.8,'mixed','08-08',{wants:[{t:'host a supper club out of the studio kitchen',tag:'cooking'}],recs:['Kristen Kish’s cookbook']}),
  P('p13','Hana Ito','she/her',['uni'],'Burgeoning friendship','Flourishing','closer',.62,N,.65,'Cohort orientation week','2026-08-31','Chicago',['film','novels','running'],[.8,.62,.7,.7,.8,.75,.7,.8],.75,'mixed','06-21',{notes:'Interviewing for a curatorial fellowship at the Smart Museum.'}),
  P('p14','Adaeze Nwosu','she/her',['uni'],'Social ally','Steady','maintain',.35,N,.55,'Assigned advisor','2026-08-31','Chicago',['architecture','essays'],[.6,.3,.8,.5,.6,.4,.8,.7],.45,'contextual','',{type:'professional',rel:'Advisor'}),
  P('p15','Felix Brandt','he/him',['uni'],'Familiar acquaintance','Receding','natural',.3,N,.3,'Cohort orientation week','2026-08-31','Chicago',['film','gaming','running'],[.5,.25,N,.3,.5,.5,N,.4],.55,'contextual','11-02'),
  P('p16','Dolores Reyes','she/her',['union'],'Social ally','Flourishing','integrate',.42,N,.5,'Lead organiser at the first union meeting','2026-10-06','Chicago',['organizing','gardening','cooking'],[.7,.35,.8,.6,.7,.65,.8,.65],.55,'contextual','05-30'),
  P('p17','Marcus Hale','he/him',['union'],'New acquaintance','Emerging','natural',.18,N,.2,'Canvassing partner','2026-11-10','Chicago',['cycling','jazz','organizing'],[.55,N,N,N,.5,N,N,N],.4,'contextual',''),
  P('p18','Ruth Abernathy','she/her',['shop'],'Social ally','Steady','outside',.4,N,.4,'Hired the same week at Seminary Co-op','2026-09-08','Chicago',['novels','essays','gardening'],[.7,.4,.7,.55,.75,.6,.6,.65],.55,'contextual','01-08',{recs:['The Blue Flower, Penelope Fitzgerald']}),
  P('p19','Mira Castellanos','she/her',['pdx'],'Dormant connection','Receding','natural',.2,.45,.3,'Climbing gym regulars','2020-03-02','Portland',['climbing','podcasts'],[.45,.4,.5,.3,.5,.4,.4,.4],.2,'independent','09-14'),
  P('p20','Elliot Park','he/him',['pdx'],'Close friend','Steady','maintain',.8,.82,.75,'Reed College architecture club','2017-01-15','Berlin',['architecture','jazz','novels'],[.85,.8,.9,.8,.85,.75,.8,.85],.8,'independent','07-01',{notes:'Nine hours ahead. Voice memos work better than calls.',rhythm:{freq:'fewmonths',planned:'planned',mode:'digital',distance:'abroad',desired:null}}),
  P('p21','Joaquín Vela','he/him',[],'New acquaintance','Emerging','romance',.3,N,.4,'Dinner at Sam’s','2026-11-14','Chicago',['cooking','film','architecture'],[.7,.35,N,.65,.6,.7,N,.6],.75,'independent','',{notes:'Works in lighting design. Funny in a quiet way.'}),
  P('p22','Agnes Thorsen','she/her',['home'],'Familiar acquaintance','Steady','natural',.28,N,.25,'Neighbour two doors down','2026-09-05','Chicago',['gardening','novels'],[.7,.25,.65,.5,.7,.5,.55,N],.4,'contextual','04-03',{details:['Gave you tomato seeds for spring']}),
  ];
  const connections=[['p4','p5',.8],['p4','p19',.4],['p5','p19',.6],['p20','p4',.5],['p6','p7',.9],['p6','p8',.9],['p7','p8',.8],['p9','p10',.6],['p1','p3',.5],['p1','p13',.7],['p13','p15',.6],['p3','p15',.4],['p13','p3',.4],['p14','p13',.3],['p14','p3',.3],['p11','p12',.7],['p12','p2',.5],['p2','p16',.8],['p16','p17',.5],['p2','p17',.3],['p9','p12',.3],['p21','p12',.5],['p22','p9',.3],['p8','p4',.3]];
  const X=(ago,pp,what,kind,init,en,ease,note,more)=>({ago,pp,what,kind,init,en,ease,note,more});
  const raw=[
   X(1,['p9'],'Dinner at home','c','mutual',1,4,'Kofi made jollof and told me about his brother’s wedding.'),
   X(2,['p13','p1'],'Coffee after seminar','i','them',1,5,'Hana is nervous about the Smart Museum interview.'),
   X(3,['p12'],'Studio session','c','na',1,4,''),
   X(4,['p3'],'Class or seminar','c','na',1,4,'Theo and I took the same side on Benjamin again.'),
   X(5,['p4'],'Phone call','i','them',1,5,'Two hours. Her new job sounds right for her.'),
   X(6,['p1'],'Swim at Monroe Street','i','them',1,4,'Simone’s idea. Freezing, great.'),
   X(7,['p15'],'Texts','i','me',null,null,'Sent the Doc Films link. No reply yet.'),
   X(8,['p16','p2','p17'],'Union canvass','c','na',1,4,'Luz and I paired up on the third floor.'),
   X(9,['p8'],'Video call','i','mutual',1,5,''),
   X(11,['p11','p12'],'Studio open night','c','na',1,4,'Marguerite showed me how to trim a foot ring.'),
   X(10,['p3'],'Class or seminar','c','na',0,3,''),
   X(12,['p18'],'At work','c','na',0,4,''),
   X(13,['p1'],'Akerman screening','i','them',1,5,'Simone invited me. We talked until they shut the projector off.'),
   X(14,['p9','p10'],'House meeting','c','na',0,3,''),
   X(15,['p21','p12'],'Dinner at Sam’s','i','them',1,4,'Met Joaquín. He cooks like he means it.'),
   X(16,['p13'],'Run along the lakefront','i','me',1,4,''),
   X(17,['p6'],'Phone call','i','them',0,4,''),
   X(17,['p3'],'Class or seminar','c','na',1,4,''),
   X(18,['p15'],'Asked Felix to a screening','i','me',0,3,'He couldn’t make it.'),
   X(19,['p17','p16'],'Union general meeting','c','na',1,3,''),
   X(20,['p2'],'Coffee after the union meeting','i','them',1,4,'Luz mentioned starting a film night.'),
   X(22,['p22'],'Chat over the fence','c','na',1,4,'Agnes gave me tomato seeds.'),
   X(24,['p3'],'Class or seminar','c','na',1,4,'Stayed after to argue about Koolhaas.'),
   X(25,['p12'],'Thrift crawl in Pilsen','i','me',1,5,''),
   X(26,['p7'],'Phone call','i','me',0,3,'Mostly the Cubs’ off-season.'),
   X(28,['p15'],'Texts','i','me',null,null,'Asked about the running group.'),
   X(30,['p9'],'Cooked together','i','me',1,4,''),
   X(31,['p14'],'Advising meeting','c','na',1,4,''),
   X(33,['p1','p13','p15'],'Drinks with the cohort','i','me',1,4,''),
   X(36,['p11'],'Studio open night','c','na',1,4,''),
   X(38,['p16'],'Rent strike planning','c','na',1,3,''),
   X(40,['p20'],'Voice memos','i','them',1,5,'Elliot’s Berlin flat finally has heat.'),
   X(42,['p8'],'Weekend in New York','i','me',1,5,'Lena showed me her running route in Prospect Park.'),
   X(45,['p3'],'Class or seminar','c','na',0,3,''),
   X(47,['p18'],'At work','c','na',1,4,'Ruth lent me a Penelope Fitzgerald.'),
   X(48,['p22'],'Carried groceries up','c','na',1,4,''),
   X(50,['p1'],'Lunch after class','i','mutual',1,4,''),
   X(55,['p15'],'Texts','i','me',null,null,'Asked about lunch.'),
   X(58,['p4'],'Phone call','i','me',1,5,''),
   X(60,['p10'],'Climbing gym','i','them',0,3,'Fine. Not sure we click.'),
   X(63,['p13'],'Cohort potluck','i','them',1,4,''),
   X(70,['p6','p7'],'Called home','i','me',0,4,''),
   X(85,['p9','p10'],'Moving-in pizza','c','na',1,3,''),
   X(88,['p12','p11'],'Studio orientation','c','na',1,4,''),
   X(89,['p1','p3','p13'],'Orientation week','c','na',1,3,''),
   X(95,['p20'],'Video call','i','me',1,5,''),
   X(132,['p5'],'Phone call','i','them',1,4,'Jonah asked when I’d be back in Portland.'),
   X(210,['p19'],'Ran into her at Powell’s','c','na',0,3,''),
  ];
  const ix=raw.map((r,i)=>({id:'i'+i,date:addDays(T0,-r.ago),people:r.pp,what:r.what,kind:r.kind==='i'?'intentional':'incidental',setting:r.kind==='i'?'own':'shared',init:r.init,fmt:r.pp.length>1?'group':'one',
    level:r.en==null?'quick':'checkin',feel:r.en==null?null:Object.fromEntries(r.pp.map(id=>[id,{energy:r.en,ease:r.ease}])),note:r.note}));
  const plans=[
   {id:'pl1',date:'2026-11-30',title:'Hana’s interview at the Smart Museum',type:'milestone',people:['p13'],note:''},
   {id:'pl2',date:'2026-11-27',title:'Coffee with Theo at Robust',type:'plan',people:['p3'],note:'Suggested it after seminar.'},
   {id:'pl3',date:'2026-12-02',title:'Send Luz the Akerman schedule',type:'follow-up',people:['p2'],note:''},
   {id:'pl4',date:'2026-12-04',title:'Open studio, wheel night',type:'plan',people:['p12','p11'],note:''},
   {id:'pl5',date:'2026-12-05',title:'Kedzie house holiday dinner',type:'plan',people:['p9','p10','p22'],note:'Everyone brings one dish.'},
   {id:'pl6',date:'2026-12-13',title:'Akerman retrospective closes',type:'reminder',people:[],note:''},
   {id:'pl7',date:'2026-12-19',title:'Fly to Tucson',type:'plan',people:['p6','p7'],note:''},
  ];
  return {v:4,landscape:null,onboarded:true,sample:true,user:{name:'',city:'Chicago',interests:['film','ceramics','essays','cooking','architecture','novels','organizing','swimming']},today:T0,capacity:'cultivation',circles,people,connections,ix,plans,recs:{dismissed:{},snoozed:{},feedback:{}},possDismissed:{},pins:{},nextId:500,changes:[
    {date:'2026-11-14',text:'Joaquín Vela joined your Atlas.'},{date:'2026-11-10',text:'Marcus Hale joined your Atlas.'},{date:'2026-11-02',text:'Simone moved from Social ally to Burgeoning friendship.'}],reflections:{}};
}


export {P,seed};
