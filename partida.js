import {store,setAtual,add,del} from './db.js';
import {J,$,$$,fmt,num,dt,dur,toast} from './ui.js';
import {resultado} from './calc.js';
const M=['gold','gp','cash'];
const vazio=()=>({ini:{},fin:{},eventos:[]});
const cur=()=>{const a=structuredClone(store.atual||vazio());a.ini??={};a.fin??={};a.eventos??=[];return a};
const grupo=(k,j,l)=>`<fieldset><legend>${l}</legend>${M.map(m=>`<label>${m.toUpperCase()}<input type="number" inputmode="numeric" data-k="${k}.${j.id}.${m}"></label>`).join('')}</fieldset>`;
export function initPartida(){
  $('#aba-partida').innerHTML=`<div class="card barra"><div><b>Início:</b> <span id="p-ini">—</span> · <b>Fim:</b> <span id="p-fim">—</span></div>
  <button id="p-agora">Agora</button><button id="p-parei" class="sec">Parei de jogar</button></div>
  <div class="cols">${J.map(j=>`<article class="card col" style="--cj:${j.cor}"><h3>${j.nome}</h3>${grupo('ini',j,'Saldos iniciais (como na loja)')}
  <button class="grande" data-ev="aliado" data-j="${j.id}">Matei meu parceiro</button>
  <button class="grande perigo" data-ev="suicidio" data-j="${j.id}">Me matei</button><p class="mini" id="ev-${j.id}"></p>${grupo('fin',j,'Saldos finais (como na loja)')}</article>`).join('')}</div>
  <div class="card barra"><label>Tempo jogado (min)<input id="p-min" type="number" min="0"></label>
  <button id="p-undo" class="sec">Desfazer último clique</button><button id="p-salvar">Salvar partida</button><button id="p-desc" class="sec perigo">Descartar</button></div>
  <div class="card"><h3>Histórico</h3><div id="p-hist"></div></div>`;
  const root=$('#aba-partida');
  $('#p-agora').onclick=()=>{const a=cur();a.inicio=Date.now();delete a.fim;setAtual(a)};
  $('#p-parei').onclick=()=>{const a=cur();if(!a.inicio)return toast('Marque “Agora” primeiro.');a.fim=Date.now();setAtual(a)};
  $$('[data-k]',root).forEach(i=>i.onchange=()=>{const a=cur(),[k,j,m]=i.dataset.k.split('.');(a[k][j]??={})[m]=num(i.value);setAtual(a)});
  $$('[data-ev]',root).forEach(b=>b.onclick=()=>{const a=cur();if(!a.inicio)return toast('Marque “Agora” primeiro.');a.eventos.push({j:b.dataset.j,t:b.dataset.ev,ts:Date.now()});setAtual(a)});
  $('#p-undo').onclick=()=>{const a=cur();a.eventos.pop();setAtual(a)};
  $('#p-min').onchange=e=>{const a=cur();a.minManual=num(e.target.value);setAtual(a)};
  $('#p-desc').onclick=()=>confirm('Descartar a partida em andamento?')&&setAtual(vazio());
  $('#p-salvar').onclick=async()=>{
    const a=cur();if(!a.inicio||!a.fim)return toast('Marque início e fim.');
    if(J.some(j=>M.some(m=>a.ini[j.id]?.[m]==null||a.fin[j.id]?.[m]==null)))return toast('Preencha todos os saldos iniciais e finais.');
    const min=a.minManual??Math.max(0,Math.round((a.fim-a.inicio)/60000)),res={};
    J.forEach(j=>res[j.id]=resultado(store,a,j.id));
    await add('partidas',{inicio:a.inicio,fim:a.fim,min,ini:a.ini,fin:a.fin,eventos:a.eventos,res,regras:store.regras});
    await setAtual(vazio());toast('Partida salva.');
  };
  root.addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(b&&confirm('Apagar esta partida?'))del('partidas',b.dataset.del)});
}
export function renderPartida(){
  const a=store.atual||vazio();
  $('#p-ini').textContent=a.inicio?dt(a.inicio):'—';$('#p-fim').textContent=a.fim?dt(a.fim):'—';
  $$('[data-k]').forEach(i=>{if(document.activeElement===i)return;const[k,j,m]=i.dataset.k.split('.');i.value=a[k]?.[j]?.[m]??''});
  const m=$('#p-min');if(document.activeElement!==m)m.value=a.minManual??(a.inicio&&a.fim?Math.round((a.fim-a.inicio)/60000):'');
  J.forEach(j=>{const e=(a.eventos||[]).filter(x=>x.j===j.id);$('#ev-'+j.id).textContent=`Mortes em aliado: ${e.filter(x=>x.t==='aliado').length} · Suicídios: ${e.filter(x=>x.t==='suicidio').length}`});
  $('#p-hist').innerHTML=store.partidas.slice(0,10).map(p=>`<div class="item"><div>${dt(p.inicio)} · ${dur(p.min)}<br><span class="mini">${J.map(j=>`${j.curto}: ${fmt(p.res[j.id].gold)} gold`).join(' · ')}</span></div><button class="sec" data-del="${p.id}" aria-label="Apagar partida">✕</button></div>`).join('')||'<p class="mini">Nenhuma partida salva.</p>';
}
