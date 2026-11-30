import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';

const STAGES=['New acquaintance','Familiar acquaintance','Social ally','Burgeoning friendship','Established friend','Close friend','Confidant','Dormant connection'];
const SEASONS={Emerging:'Something new is taking shape.',Deepening:'Growing in trust or openness.',Stable:'Reliable, whatever the rhythm.',Fluctuating:'Close at times, distant at others.',Drifting:'Moving apart, which is allowed.',Strained:'Something is difficult right now.',Dormant:'Quiet for now, not gone.',Reconnecting:'Finding its way back.'};
const TRAJ=[['closer','Become closer',.15],['maintain','Maintain current closeness',0],['time','Spend more intentional time together',.08],['outside','Develop outside its original context',.1],['introduce','Introduce to other people',0],['integrate','Integrate into a wider circle',.05],['reconnect','Reconnect',.2],['repair','Repair or rebuild trust',.08],['boundaries','Establish healthier boundaries',-.08],['natural','Let it evolve naturally',0],['distance','Allow distance without guilt',-.12]];
const HOLD=new Set(['boundaries','distance']);
const REL_TYPES=[['immediate','Immediate family'],['extended','Extended family'],['chosen','Chosen family'],['closefriend','Close friend'],['friend','Friend'],['emerging','Emerging friendship'],['acquaintance','Acquaintance'],['housemate','Roommate or housemate'],['neighbour','Neighbour'],['coworker','Coworker'],['classmate','Classmate'],['collaborator','Collaborator'],['partner','Romantic partner'],['interest','Romantic interest'],['former','Former partner'],['mentor','Mentor'],['mentee','Mentee'],['professional','Professional contact'],['community','Community member'],['online','Online friend']];
const REL_L=Object.fromEntries(REL_TYPES);
const FAMILY_T=new Set(['immediate','extended','chosen']);
const FREQ=[['live','We live together',30],['daily','Daily or almost daily',25],['several','Several times a week',12],['weekly','Weekly',4],['fewweeks','Every few weeks',2],['monthly','Monthly',1],['fewmonths','Every few months',.4],['yearly','Once or twice a year',.15],['sporadic','Sporadically',.1],['out','Currently out of touch',0]];
const FREQ_L=Object.fromEntries(FREQ.map(f=>[f[0],f[1]])),FREQ_N=Object.fromEntries(FREQ.map(f=>[f[0],f[2]]));
const PLANNED=[['planned','Mostly planned time'],['mix','A mix'],['passing','Mostly in passing'],['none','Almost never planned']];
const MODE=[['person','Mostly in person'],['both','Both'],['digital','Mostly messages and calls']];
const DIST=[['home','Same home',1],['near','Same neighbourhood',.85],['city','Same city',.65],['region','A few hours away',.4],['far','Far away',.2],['abroad','Another country',.08]];
const DIST_L=Object.fromEntries(DIST.map(d=>[d[0],d[1]])),DIST_N=Object.fromEntries(DIST.map(d=>[d[0],d[2]]));
const CONN_S=[['acq','Merely acquainted',.2],['friendly','Friendly',.4],['est','Established relationship',.6],['close','Close relationship',.8],['bonded','Deeply bonded',1],['unknown','Unknown',null]];
const CONN_T=[['friends','Friendship'],['family','Family'],['partners','Romantic partners'],['former','Former partners'],['work','Professional'],['community','Shared community'],['strained','Strained']];
const CONN_M=[['met','They’ve met'],['own','They have their own relationship'],['viame','Mostly through me']];
const TRAJ_L=Object.fromEntries(TRAJ.map(t=>[t[0],t[1]])), TRAJ_D=Object.fromEntries(TRAJ.map(t=>[t[0],t[2]]));
const TYPES={friend:'Friendship',family:'Family',romantic:'Romantic',professional:'Professional',community:'Community'};
const DIMS=[
 {k:'warmth',l:'Warmth',d:'Affection and positive regard',src:'felt'},
 {k:'intimacy',l:'Depth',d:'Openness and vulnerability between you',src:'felt'},
 {k:'safety',l:'Emotional safety',d:'Comfort, acceptance, being yourself',src:'felt'},
 {k:'valid',l:'Validation',d:'Feeling understood and appreciated',src:'felt'},
 {k:'companion',l:'Companionship',d:'Enjoyment of shared time',src:'felt'},
 {k:'trust',l:'Trust',d:'Reliability you have seen',src:'observed'},
 {k:'support',l:'Support',d:'Help given and received in practice',src:'observed'},
 {k:'reliable',l:'Reliability',d:'Consistently dependable over time',src:'observed'},
 {k:'recip',l:'Reciprocity',d:'Mutual curiosity and initiative',src:'observed'}];
const DIMK=['warmth','intimacy','trust','recip','safety','companion','support','valid','reliable'];
const DIML=Object.fromEntries(DIMS.map(d=>[d.k,d.l]));
const CAPS=[
 ['expansion','Expansion','Meeting new people. Suggestions lean toward introductions and new invitations.'],
 ['cultivation','Cultivation','Deepening what is already promising. Suggestions favour momentum and reciprocity.'],
 ['maintenance','Maintenance','Sustaining established friendships. Suggestions favour check-ins with people you already love.'],
 ['restoration','Restoration','Recovering energy. At most two gentle suggestions, nothing that asks for much.'],
 ['solitude','Solitude','Time alone on purpose. Only dates you would want to know about.']];
const COLORS=['moss','ox','peri','amber','teal','plum','clay','indigo','ochre','rose','slate','sage','rust'];
const DEEP=new Set(['ox','clay','slate','plum','teal','indigo','rose','rust']);
const cv=k=>`var(--${k})`; const onC=k=>DEEP.has(k)?'var(--on-deep)':'var(--on-bright)';
const USER={city:'Chicago',interests:['film','ceramics','essays','cooking','architecture','novels','organizing','swimming']};
const WHATS=['Coffee','Dinner','Phone call','Texts','Walk','Class or seminar','At work','Group event','Studio session'];
const INCIDENTAL=new Set(['Class or seminar','At work','Group event','Studio session']);
const GATHER={film:'film night',ceramics:'evening at the studio',cooking:'supper club',jazz:'night at the Green Mill',architecture:'architecture walk',novels:'reading group',gardening:'seed swap',running:'lakefront run',cycling:'group ride',organizing:'skill share',printmaking:'print afternoon'};


export {HOLD,REL_TYPES,REL_L,FAMILY_T,FREQ,FREQ_L,FREQ_N,PLANNED,MODE,DIST,DIST_L,DIST_N,CONN_S,CONN_T,CONN_M,STAGES,SEASONS,TRAJ,TRAJ_L,TRAJ_D,onC,TYPES,DIMS,DIMK,DIML,CAPS,COLORS,DEEP,cv,USER,WHATS,INCIDENTAL,GATHER};
