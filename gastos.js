import {store,add,del} from './db.js';
import {J,$,fmt,num,dt,esc,jn,jid,campo,TIPOS,DURS,agoraLocal,perfil,toast} from './ui.js';
export function initGastos(){
  $('#aba-gastos').innerHTML=`<form id="g-form" class="card">${campo('nome','Nome da peça')}${campo('tipo','Tipo','select',TIPOS)}${campo('preco','Preço','number')}${campo('moeda','Moeda','select',['Gold','Cash'])}${campo('duracao','Duração','select',DURS)}${campo('quem','Quem comprou','select',J.map(j=>j.nome))}${campo('quando','Data e hora','datetime-local')}${campo('status','Status (texto livre)')}${campo('obs','Observações','area')}<button>Registrar gasto</button></form><div class="card" id="g-lista"></div>`;
  const f=$('#g-form');f.quando.value=agoraLocal();
  const sel=()=>{f.quem.value=J.find(j=>j.id===perfil())?.nome};sel();$('#perfil').addEventListener('change',sel);
  f.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));if(!d.nome||!d.preco)return toast('Informe nome e preço.');
    await add('gastos',{...d,preco:num(d.preco),quem:jid(d.quem),quando:new Date(d.quando).getTime()});f.reset();f.quando.value=agoraLocal();sel();toast('Gasto registrado e abatido do saldo.')};
  $('#g-lista').onclick=e=>{const b=e.target.closest('[data-del]');if(b&&confirm('Apagar gasto? O saldo volta a refletir isso.'))del('gastos',b.dataset.del)};
}
export function renderGastos(){
  $('#g-lista').innerHTML=store.gastos.map(g=>`<div class="item tag" style="--cj:${J.find(j=>j.id===g.quem)?.cor}"><div><b>${esc(g.nome)}</b> · ${esc(g.tipo)} · ${esc(g.duracao)}<br><span class="mini">${jn(g.quem)} · ${dt(g.quando)} · −${fmt(g.preco)} ${g.moeda}${g.status?' · '+esc(g.status):''}${g.obs?' · '+esc(g.obs):''}</span></div><button class="sec" data-del="${g.id}" aria-label="Apagar gasto">✕</button></div>`).join('')||'<p class="mini">Nenhum gasto.</p>';
}
