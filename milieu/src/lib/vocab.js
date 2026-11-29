import React,{useState,useEffect,useMemo,useRef} from 'react';
import {html} from '../lib/html.js';
import {architecture} from '../lib/intelligence.js';
import {seed} from '../lib/seed.js';

const STAGES=['New acquaintance','Familiar acquaintance','Social ally','Burgeoning friendship','Established friend','Close friend','Confidant','Dormant connection'];
const SEASONS={Emerging:'Something new is taking shape.',Flourishing:'Easy, frequent, alive.',Steady:'Reliable, whatever the rhythm.',Resting:'Quiet for now, nothing wrong.',Rekindling:'Finding its way back.',Receding:'Drifting, which is allowed.'};
const TRAJ=[['closer','Become closer',.15],['maintain','Maintain current closeness',0],['outside','Develop outside its original context',.1],['integrate','Bring into a wider circle',.05],['reconnect','Reconnect',.2],['romance','Explore romance',.15],['boundaries','Establish boundaries',-.08],['space','Take space',-.12],['natural','Let it evolve naturally',0],['letgo','Let go',-.25]];
const TRAJ_L=Object.fromEntries(TRAJ.map(t=>[t[0],t[1]])), TRAJ_D=Object.fromEntries(TRAJ.map(t=>[t[0],t[2]]));
const TYPES={friend:'Friendship',family:'Family',romantic:'Romantic',professional:'Professional',community:'Community'};
const DIMS=[
 {k:'warmth',l:'Warmth',d:'Affection and positive regard',src:'felt'},
 {k:'intimacy',l:'Intimacy',d:'Closeness and mutual openness',src:'felt'},
 {k:'safety',l:'Emotional safety',d:'Comfort, acceptance, being yourself',src:'felt'},
 {k:'valid',l:'Validation',d:'Feeling understood and appreciated',src:'felt'},
 {k:'companion',l:'Companionship',d:'Enjoyment of shared time',src:'felt'},
 {k:'trust',l:'Trust',d:'Reliability you have seen',src:'observed'},
 {k:'support',l:'Support',d:'Help given and received in practice',src:'observed'},
 {k:'recip',l:'Reciprocity',d:'Mutual curiosity and initiative',src:'observed'}];
const DIMK=['warmth','intimacy','trust','recip','safety','companion','support','valid'];
const DIML=Object.fromEntries(DIMS.map(d=>[d.k,d.l]));
const CAPS=[
 ['expansion','Expansion','Meeting new people. Suggestions lean toward introductions and new invitations.'],
 ['cultivation','Cultivation','Deepening what is already promising. Suggestions favour momentum and reciprocity.'],
 ['maintenance','Maintenance','Sustaining established friendships. Suggestions favour check-ins with people you already love.'],
 ['restoration','Restoration','Recovering energy. At most two gentle suggestions, nothing that asks for much.'],
 ['solitude','Solitude','Time alone on purpose. Only dates you would want to know about.']];
const COLORS=['ox','amber','peri','moss','clay','slate','plum'];
const DEEP=new Set(['ox','clay','slate','plum']);
const cv=k=>`var(--${k})`; const onC=k=>DEEP.has(k)?'var(--on-deep)':'var(--on-bright)';
const USER={city:'Chicago',interests:['film','ceramics','essays','cooking','architecture','novels','organizing','swimming']};
const WHATS=['Coffee','Dinner','Phone call','Texts','Walk','Class or seminar','At work','Group event','Studio session'];
const INCIDENTAL=new Set(['Class or seminar','At work','Group event','Studio session']);
const GATHER={film:'film night',ceramics:'evening at the studio',cooking:'supper club',jazz:'night at the Green Mill',architecture:'architecture walk',novels:'reading group',gardening:'seed swap',running:'lakefront run',cycling:'group ride',organizing:'skill share',printmaking:'print afternoon'};


export {STAGES,SEASONS,TRAJ,TRAJ_L,TRAJ_D,onC,TYPES,DIMS,DIMK,DIML,CAPS,COLORS,DEEP,cv,USER,WHATS,INCIDENTAL,GATHER};
