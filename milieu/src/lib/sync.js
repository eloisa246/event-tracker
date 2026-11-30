import {useState,useEffect,useRef,useCallback} from 'react';
import {createClient} from '@supabase/supabase-js';

/* Sync across devices.
   - Sign-in: email link (Supabase Auth). No password to remember.
   - Privacy: the Atlas is encrypted in the browser (AES-GCM, key derived from a sync passphrase
     with PBKDF2). Only ciphertext is uploaded; the server cannot read it.
   - Conflicts: the most recently edited copy wins. Before any copy on this device is replaced,
     it is kept as a local backup. */

/* global __SB_URL__, __SB_KEY__ */
const URL_=typeof __SB_URL__!=='undefined'?__SB_URL__:'';
const KEY_=typeof __SB_KEY__!=='undefined'?__SB_KEY__:'';
export const syncAvailable=!!(URL_&&KEY_);
export const sb=syncAvailable?createClient(URL_,KEY_,{auth:{flowType:'pkce',persistSession:true,detectSessionInUrl:true,storageKey:'milieu.auth'}}):null;

const enc=new TextEncoder(),dec=new TextDecoder();
const b64=buf=>{const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function deriveKey(pass,uid){const base=await crypto.subtle.importKey('raw',enc.encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:enc.encode('milieu-sync:'+uid),iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},true,['encrypt','decrypt'])}
async function seal(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)));return 'v1.'+b64(iv)+'.'+b64(ct)}
async function unseal(key,str){const [,iv,ct]=str.split('.');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(iv)},key,unb64(ct));return JSON.parse(dec.decode(pt))}
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}},del:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const keyName=uid=>'milieu.synckey.'+uid, metaName=uid=>'milieu.syncmeta.'+uid;
async function loadKey(uid){const raw=ls.get(keyName(uid));if(!raw)return null;try{return await crypto.subtle.importKey('raw',unb64(raw),'AES-GCM',true,['encrypt','decrypt'])}catch(e){return null}}
const pushable=s=>s&&s.onboarded&&!s.sample;

/* status: off (not configured) · out (signed out) · sent (link emailed) · needkey · working · on · error */
export function useSync(s,setFromSync){
  const [st,setSt]=useState({status:syncAvailable?'out':'off',email:null,last:null,error:null,remoteExists:null});
  const user=useRef(null),key=useRef(null),lastPushed=useRef(0),timer=useRef(0),sRef=useRef(s),ready=useRef(false);
  sRef.current=s;
  const set=p=>setSt(o=>({...o,...p}));

  const push=useCallback(async()=>{const cur=sRef.current;if(!ready.current||!pushable(cur))return;const t=cur.modifiedAt||Date.now();if(t<=lastPushed.current)return;
    try{set({status:'working'});const payload=await seal(key.current,cur);
      const {error}=await sb.from('atlases').upsert({user_id:user.current.id,payload,updated_at:new Date(t).toISOString()});if(error)throw error;
      lastPushed.current=t;ls.set(metaName(user.current.id),JSON.stringify({remoteAt:t}));set({status:'on',last:Date.now(),error:null})}
    catch(e){set({status:'error',error:'Couldn’t save to your other devices. Your Atlas is still safe here; Milieu will try again.'})}},[]);

  const pull=useCallback(async(first)=>{if(!key.current||!user.current)return;
    try{set({status:'working'});const {data,error}=await sb.from('atlases').select('payload,updated_at').eq('user_id',user.current.id).maybeSingle();if(error)throw error;
      const cur=sRef.current;
      if(!data){set({remoteExists:false});ready.current=true;if(pushable(cur))await push();else set({status:'on',last:Date.now()});return}
      const remoteAt=new Date(data.updated_at).getTime();const meta=JSON.parse(ls.get(metaName(user.current.id))||'null');
      const localAt=cur.modifiedAt||0;
      const takeRemote=(first&&!meta)||!pushable(cur)||remoteAt>localAt;
      if(takeRemote&&remoteAt!==localAt){const remote=await unseal(key.current,data.payload);
        if(pushable(cur))ls.set('milieu.v2.beforeSync',JSON.stringify(cur));
        lastPushed.current=remoteAt;ls.set(metaName(user.current.id),JSON.stringify({remoteAt}));ready.current=true;setFromSync({...remote,modifiedAt:remoteAt});set({status:'on',last:Date.now(),remoteExists:true,error:null});return}
      ready.current=true;set({remoteExists:true});if(localAt>remoteAt)await push();else set({status:'on',last:Date.now(),error:null})}
    catch(e){set({status:'error',error:e&&e.name==='OperationError'?'This passphrase can’t open the Atlas saved in your account. Use the one you chose on your first device.':'Couldn’t reach your account. Your Atlas is still safe here.'})}},[push,setFromSync]);

  /* session */
  useEffect(()=>{if(!sb)return;let alive=true;
    const onUser=async u=>{if(!alive)return;user.current=u;ready.current=false;
      if(!u){key.current=null;set({status:'out',email:null});return}
      set({email:u.email});key.current=await loadKey(u.id);
      if(!key.current){const {data}=await sb.from('atlases').select('user_id').eq('user_id',u.id).maybeSingle();set({status:'needkey',remoteExists:!!data});return}
      pull(true)};
    sb.auth.getSession().then(({data})=>onUser(data.session&&data.session.user));
    const {data:sub}=sb.auth.onAuthStateChange((_e,session)=>{const u=session&&session.user;if((u&&u.id)!==(user.current&&user.current.id))onUser(u)});
    return()=>{alive=false;sub.subscription.unsubscribe()}},[pull]);

  /* save shortly after each change; check for newer copies when the app comes back into view */
  useEffect(()=>{if(!ready.current)return;clearTimeout(timer.current);timer.current=setTimeout(push,1500);return()=>clearTimeout(timer.current)},[s,push]);
  useEffect(()=>{const v=()=>{if(document.visibilityState==='visible'&&ready.current)pull(false);else if(document.visibilityState==='hidden'&&ready.current)push()};
    document.addEventListener('visibilitychange',v);return()=>document.removeEventListener('visibilitychange',v)},[pull,push]);

  const api={...st,available:syncAvailable,
    sendLink:async email=>{set({error:null});const {error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});
      if(error)set({error:error.message.includes('rate')?'Too many sign-in emails just now. Wait a few minutes and try again.':'Couldn’t send the sign-in link. Check the address and try again.'});else set({status:'sent',email})},
    setPassphrase:async pass=>{if(!user.current)return;set({status:'working',error:null});const k=await deriveKey(pass,user.current.id);
      const {data}=await sb.from('atlases').select('payload').eq('user_id',user.current.id).maybeSingle();
      if(data){try{await unseal(k,data.payload)}catch(e){set({status:'needkey',error:'That passphrase doesn’t match the one used on your other device.'});return false}}
      ls.set(keyName(user.current.id),b64(await crypto.subtle.exportKey('raw',k)));key.current=k;await pull(true);return true},
    syncNow:()=>pull(false),
    signOut:async()=>{if(user.current)ls.del(keyName(user.current.id));await sb.auth.signOut();user.current=null;key.current=null;ready.current=false;set({status:'out',email:null,last:null})},
    restoreBeforeSync:()=>{const raw=ls.get('milieu.v2.beforeSync');if(!raw)return false;setFromSync({...JSON.parse(raw),modifiedAt:Date.now()});return true},
    hasBackup:()=>!!ls.get('milieu.v2.beforeSync')};
  return api;
}
