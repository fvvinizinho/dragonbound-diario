import {store,add,del} from './db.js';
import {J,$,fmt,num,esc,jn,jid,campo,TIPOS,DURS,perfil,toast} from './ui.js';
export function initDesejos(){
  $('#aba-desejos').innerHTML=`<form id="d-form" class="card">${campo('nome','Nome')}${campo('tipo','Tipo','select',TIPOS)}${campo('preco','Preço','number')}${campo('moeda','Moeda','select',['Gold','Cash'])}${campo('duracao','Duração','select',DURS)}${campo('pagina','Página da loja')}${campo('status','Status (texto livre)')}${campo('motivo','Motivo')}${campo('prioridade','Prioridade','select',['Alta','Média','Baixa'])}${campo('quem','Quem quer','select',J.map(j=>j.nome))}<button>Adicionar à lista</button></form><div class="card" id="d-lista"></div>`;
  const f=$('#d-form'),sel=()=>{f.quem.value=J.find(j=>j.id===perfil())?.nome};sel();$('#perfil').addEventListener('change',sel);
  f.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));if(!d.nome)return toast('Informe o nome.');
    await add('desejos',{...d,preco:num(d.preco)||0,quem:jid(d.quem)});f.reset();sel();toast('Adicionado.')};
  $('#d-lista').onclick=async e=>{
    const b=e.target.closest('button');if(!b)return;const d=store.desejos.find(x=>x.id===b.dataset.id);if(!d)return;
    if(b.dataset.a==='del'){if(confirm('Remover da lista?'))del('desejos',d.id);return}
    await add('gastos',{nome:d.nome,tipo:d.tipo,preco:d.preco,moeda:d.moeda,duracao:d.duracao,quem:d.quem,quando:Date.now(),status:d.status||'',obs:'Comprado via lista de desejos'});
    await del('desejos',d.id);toast('Movido para Gastos e abatido do saldo.');
  };
}
export function renderDesejos(){
  $('#d-lista').innerHTML=store.desejos.map(d=>`<div class="item tag" style="--cj:${J.find(j=>j.id===d.quem)?.cor}"><div><b>${esc(d.nome)}</b> · ${esc(d.tipo)} · ${esc(d.duracao)}<br><span class="mini">${jn(d.quem)} · ${fmt(d.preco)} ${d.moeda} · Prioridade ${esc(d.prioridade)}${d.pagina?' · Loja: '+esc(d.pagina):''}${d.status?' · '+esc(d.status):''}${d.motivo?' · '+esc(d.motivo):''}</span></div><div><button data-a="buy" data-id="${d.id}">Comprei</button> <button class="sec" data-a="del" data-id="${d.id}" aria-label="Remover">✕</button></div></div>`).join('')||'<p class="mini">Lista vazia.</p>';
}
