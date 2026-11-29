export const J=[{id:'vini',nome:'Vinizinho97',curto:'Vini',cor:'var(--vini)'},{id:'rd',nome:'RD Justiniano44',curto:'RD',cor:'var(--rd)'}];
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const fmt=n=>Number(n||0).toLocaleString('pt-BR');
export const num=v=>(v===''||v==null)?null:Number(v);
export const dt=ms=>new Date(ms).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
export const dur=m=>`${Math.floor((m||0)/60)}h${String((m||0)%60).padStart(2,'0')}`;
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const jn=id=>J.find(j=>j.id===id)?.curto||id;
export const jid=nome=>J.find(j=>j.nome===nome)?.id;
export const agoraLocal=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
export function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2500)}
export const campo=(n,l,t='text',o=[])=>`<label>${l}${t==='select'?`<select name="${n}">${o.map(x=>`<option>${x}</option>`).join('')}</select>`:t==='area'?`<textarea name="${n}" rows="2"></textarea>`:`<input name="${n}" type="${t}" ${t==='number'?'min="0" step="1" inputmode="numeric"':''}>`}</label>`;
export const TIPOS=['Head','Body','Glass','Flag','Background','Foreground','Ex-item'];
export const DURS=['1 semana','1 mês','Permanente'];
export function initNav(){
  const ir=a=>{$$('.aba').forEach(s=>s.classList.toggle('on',s.id==='aba-'+a));$$('#abas button').forEach(b=>b.setAttribute('aria-current',b.dataset.aba===a))};
  $$('#abas button').forEach(b=>b.onclick=()=>ir(b.dataset.aba));ir('partida');
}
export function initTema(){
  const set=t=>{document.documentElement.dataset.tema=t;try{localStorage.setItem('tema',t)}catch{}};
  let t='dark';try{t=localStorage.getItem('tema')||'dark'}catch{}set(t);
  $('#tema').onclick=()=>set(document.documentElement.dataset.tema==='dark'?'light':'dark');
}
export function initPerfil(){
  const s=$('#perfil');s.innerHTML=J.map(j=>`<option value="${j.id}">${j.nome}</option>`).join('');
  try{s.value=localStorage.getItem('perfil')||'vini'}catch{}
  s.onchange=()=>{try{localStorage.setItem('perfil',s.value)}catch{}};
}
export const perfil=()=>$('#perfil').value;
export function baixar(nome,texto,tipo){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([texto],{type:tipo}));a.download=nome;a.click();URL.revokeObjectURL(a.href)}
