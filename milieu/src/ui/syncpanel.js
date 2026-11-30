import React,{useState} from 'react';
import {html} from '../lib/html.js';

/* Sign in and sync, shown in Settings and on the first onboarding screen. */
function SyncPanel({sync,compact}){
  const [email,setEmail]=useState('');const [pass,setPass]=useState('');const [pass2,setPass2]=useState('');const [busy,setBusy]=useState(false);
  const S=sync.status;
  if(!sync.available)return html`<div class="sync"><p class="small muted">Syncing across devices isn’t switched on for this copy of Milieu yet. Your Atlas is saved on this device.</p></div>`;
  const when=sync.last?new Date(sync.last).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'}):null;
  return html`<div class="sync">
    ${S==='out'&&html`<form class="sync-f" onSubmit=${async e=>{e.preventDefault();if(!email.includes('@'))return;setBusy(true);await sync.sendLink(email.trim());setBusy(false)}}>
      <p class="small">${compact?'Already have an Atlas on another device? Sign in to bring it here.':'Sign in to keep your Atlas in step across your phone and computer. You’ll get a link by email; no password.'}</p>
      <div class="row" style=${{flexWrap:'nowrap'}}><input id="sync-email" type="email" autocomplete="email" inputmode="email" enterkeyhint="send" placeholder="Your email" value=${email} onChange=${e=>setEmail(e.target.value)}/><button class="btn sm" disabled=${busy||!email.includes('@')}>${busy?'Sending…':'Send link'}</button></div></form>`}
    ${S==='sent'&&html`<p class="small">Check <b>${sync.email}</b> for a sign-in link and open it <b>in this browser</b>. It can take a minute to arrive.</p>`}
    ${S==='needkey'&&html`<form class="sync-f" onSubmit=${async e=>{e.preventDefault();if(pass.length<8||(!sync.remoteExists&&pass!==pass2))return;setBusy(true);await sync.setPassphrase(pass);setBusy(false)}}>
      <p class="small">Signed in as <b>${sync.email}</b>.</p>
      ${sync.remoteExists
        ?html`<p class="small">Enter the sync passphrase you chose on your first device.</p>`
        :html`<p class="small">Choose a sync passphrase. Your Atlas is locked with it on this device before it’s uploaded, so nobody else can read it, including Milieu. You’ll enter it once on each new device. <b>If you forget it, the synced copy can’t be recovered</b> (the copy on this device is unaffected).</p>`}
      <input id="sync-pass" type="password" autocomplete=${sync.remoteExists?'current-password':'new-password'} placeholder="Sync passphrase (8+ characters)" value=${pass} onChange=${e=>setPass(e.target.value)}/>
      ${!sync.remoteExists&&html`<input id="sync-pass2" type="password" autocomplete="new-password" placeholder="Repeat passphrase" value=${pass2} onChange=${e=>setPass2(e.target.value)}/>`}
      <div class="row" style=${{justifyContent:'space-between'}}><button type="button" class="link small muted" onClick=${sync.signOut}>Use a different email</button>
        <button class="btn sm" disabled=${busy||pass.length<8||(!sync.remoteExists&&pass!==pass2)}>${busy?'Unlocking…':sync.remoteExists?'Unlock':'Turn on sync'}</button></div></form>`}
    ${(S==='on'||S==='working')&&html`<div class="sync-f"><p class="small"><span class="dot" style=${{background:S==='working'?'var(--amber)':'var(--moss)',marginRight:6}}></span>${S==='working'?'Syncing…':`Synced${when?` at ${when}`:''}`} · ${sync.email}</p>
      <p class="small muted">Encrypted on this device before upload. Changes reach your other devices within a few seconds of being made, and are picked up when you open Milieu there.</p>
      <div class="row"><button class="btn sm quiet" onClick=${sync.syncNow}>Sync now</button><button class="link small muted" onClick=${sync.signOut}>Sign out on this device</button></div></div>`}
    ${S==='error'&&html`<div class="sync-f"><div class="row"><button class="btn sm quiet" onClick=${sync.syncNow}>Try again</button><button class="link small muted" onClick=${sync.signOut}>Sign out</button></div></div>`}
    ${sync.error&&html`<p class="small" role="alert" style=${{color:'var(--ox)'}}>${sync.error}</p>`}
    ${!compact&&sync.hasBackup()&&S==='on'&&html`<button class="link small muted" onClick=${()=>sync.restoreBeforeSync()}>Restore the copy this device had before it last synced</button>`}
  </div>`;
}
export {SyncPanel};
