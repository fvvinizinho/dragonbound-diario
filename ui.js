export const J=[{id:'vini',nome:'Vini',curto:'Vini',cor:'var(--vini)'},{id:'rd',nome:'RD',curto:'RD',cor:'var(--rd)'}];
export const $=(s,r=document)=>r.querySelector(s);
export const $$=(s,r=document)=>[...r.querySelectorAll(s)];
export const fmt=n=>Number(n||0).toLocaleString('pt-BR');
// Parser para valores inteiros do jogo (Gold/GP/Cash).
// Ponto (.) é sempre separador de milhar. Não usamos vírgula/decimal.
// Aceita: 1000 | 1.000 | 1.000.000 | 1000000 etc.
export const num=v=>{
  if(v===''||v==null)return null;
  if(typeof v==='number')return Number.isFinite(v)?Math.round(v):null;
  // Remove espaços, pontos e vírgulas — fica só dígitos
  const s=String(v).trim().replace(/[\s.,]/g,'');
  if(!/^\d+$/.test(s))return null;
  const n=Number(s);
  return Number.isFinite(n)?n:null;
};
export const moneyInput=(v)=>{const n=num(v);return n==null?'':fmt(n)};
export const dt=ms=>new Date(ms).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
export const dur=m=>`${Math.floor((m||0)/60)}h${String((m||0)%60).padStart(2,'0')}`;
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&','<':'<','>':'>','"':'"',"'":'&#39;'}[c]));
export const safeId=s=>/^[A-Za-z0-9_-]{1,100}$/.test(String(s??''));
export const jn=id=>J.find(j=>j.id===id)?.curto||id;
export const jid=nome=>J.find(j=>j.nome===nome||j.id===nome)?.id;
export const agoraLocal=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,16)};
export function toast(m){const t=$('#toast');if(!t)return;t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2600)}
// Campo helper: quando pedir type="number" vira text + data-integer (evita problema do type=number do browser)
export const campo=(n,l,t='text',o=[])=>{
  if(t==='number'){
    return `<label>${l}<input name="${n}" type="text" inputmode="numeric" data-integer autocomplete="off" placeholder="0"></label>`;
  }
  return `<label>${l}${t==='select'?`<select name="${n}">${o.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join('')}</select>`:t==='area'?`<textarea name="${n}" rows="2"></textarea>`:`<input name="${n}" type="${t}">`}</label>`;
};
export const TIPOS=['Head','Body','Glass','Flag','Background','Foreground','Ex-item'];
export const DURS=['1 semana','1 mês','Permanente'];
export function bindIntegerInputs(root=document){
  root.querySelectorAll('input[data-integer],input[data-money]').forEach(i=>{
    if(i.dataset.bound)return;i.dataset.bound='1';
    i.addEventListener('focus',()=>{const n=num(i.value);i.value=n==null?'':String(n)});
    i.addEventListener('input',()=>{i.value=i.value.replace(/[^0-9.]/g,'')}); // só dígitos e ponto
    i.addEventListener('blur',()=>{const n=num(i.value);i.value=n==null?'':fmt(n)});
  });
}
export function initNav(){
  const ir=a=>{$$('.aba').forEach(s=>s.classList.toggle('on',s.id==='aba-'+a));$$('#abas button').forEach(b=>b.setAttribute('aria-current',b.dataset.aba===a?'page':'false'));};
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
  s.onchange=()=>{try{localStorage.setItem('perfil',s.value)}catch{};document.dispatchEvent(new CustomEvent('perfilchange',{detail:s.value}))};
}
export const perfil=()=>$('#perfil').value;
export function baixar(nome,texto,tipo){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([texto],{type:tipo}));a.href=u;a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
