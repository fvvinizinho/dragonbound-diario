import {store,setAtual,add,del} from './db.js';
import {J,$,$$,fmt,num,dt,dur,esc,toast} from './ui.js';
import {resultado} from './calc.js';
const M=['gold','gp','cash'];
const vazio=()=>({ini:{},fin:{},eventos:[]});
let rascunho=null, fila=Promise.resolve();
const salvarAtual=a=>{const snapshot=structuredClone(a);rascunho=snapshot;fila=fila.then(()=>setAtual(snapshot)).catch(e=>{console.error(e);toast('Falha ao salvar a sessão. Mantenha esta tela aberta e tente novamente.')});return fila};
const cur=()=>{const a=structuredClone(rascunho??store.atual??vazio());a.ini??={};a.fin??={};a.eventos??=[];return a};
const grupo=(k,j,l)=>`<fieldset><legend>${l}</legend>${M.map(m=>`<label>${m.toUpperCase()}<input type="text" inputmode="numeric" autocomplete="off" data-integer data-k="${k}.${j.id}.${m}" placeholder="0"></label>`).join('')}</fieldset>`;
export function initPartida(){
  $('#aba-partida').innerHTML=`<div class="card barra"><div><b>Início:</b> <span id="p-ini">—</span> · <b>Fim:</b> <span id="p-fim">—</span></div><div class="actions"><button id="p-agora">▶ Começar sessão</button><button id="p-parei" class="sec">■ Encerrar sessão</button></div></div>
  <div class="cols">${J.map(j=>`<article class="card col player-card" style="--cj:${j.cor}"><div class="player-head"><div class="avatar-dot">${j.id==='vini'?'V':'R'}</div><div><h3>${j.nome}</h3><span class="mini">Registro de saldo</span></div></div>${grupo('ini',j,'Saldo inicial')}<div class="actions"><button class="grande" data-ev="aliado" data-j="${j.id}">⚔️ Abateu aliado</button><button class="grande perigo" data-ev="suicidio" data-j="${j.id}">💥 Suicídio</button></div><p class="mini" id="ev-${j.id}"></p>${grupo('fin',j,'Saldo final')}</article>`).join('')}</div>
  <div class="card barra"><label>Tempo jogado (min)<input id="p-min" type="number" min="0" inputmode="numeric"></label><div class="actions"><button id="p-undo" class="sec">↶ Desfazer evento</button><button id="p-salvar">Salvar sessão</button><button id="p-desc" class="sec perigo">Descartar</button></div></div>
  <div class="card"><h3>Histórico de sessões</h3><div id="p-hist"></div></div>`;
  const root=$('#aba-partida');
  $('#p-agora').onclick=()=>{const a=cur();if(a.inicio)return toast('A sessão já foi iniciada.');a.inicio=Date.now();delete a.fim;salvarAtual(a)};
  $('#p-parei').onclick=()=>{const a=cur();if(!a.inicio)return toast('Comece a sessão primeiro.');a.fim=Date.now();salvarAtual(a)};
  $$('[data-k]',root).forEach(i=>{i.addEventListener('focus',()=>{const n=num(i.value);i.value=n==null?'':String(n)});i.addEventListener('input',()=>{const a=cur(),[k,j,m]=i.dataset.k.split('.');(a[k][j]??={})[m]=num(i.value);salvarAtual(a)});i.addEventListener('blur',()=>{const n=num(i.value);i.value=n==null?'':fmt(n)})});
  $$('[data-ev]',root).forEach(b=>b.onclick=()=>{const a=cur();if(!a.inicio)return toast('Comece a sessão primeiro.');a.eventos.push({j:b.dataset.j,t:b.dataset.ev,ts:Date.now()});salvarAtual(a)});
  $('#p-undo').onclick=()=>{const a=cur();if(!a.eventos.length)return toast('Não há evento para desfazer.');a.eventos.pop();salvarAtual(a)};
  $('#p-min').onchange=e=>{const a=cur();a.minManual=num(e.target.value);salvarAtual(a)};
  $('#p-desc').onclick=()=>confirm('Descartar a sessão em andamento?')&&(rascunho=null,salvarAtual(vazio()));
  $('#p-salvar').onclick=async()=>{const a=cur();if(!a.inicio||!a.fim)return toast('Marque início e encerramento.');if(J.some(j=>M.some(m=>a.ini[j.id]?.[m]==null||a.fin[j.id]?.[m]==null)))return toast('Preencha todos os saldos iniciais e finais.');const min=a.minManual??Math.max(0,Math.round((a.fim-a.inicio)/60000)),res={};J.forEach(j=>res[j.id]=resultado(store,a,j.id));await add('partidas',{inicio:a.inicio,fim:a.fim,min,ini:a.ini,fin:a.fin,eventos:a.eventos,res,regras:store.regras});await salvarAtual(vazio());rascunho=null;toast('Sessão salva com sucesso.')};
  root.addEventListener('click',e=>{const b=e.target.closest('[data-del]');if(b&&confirm('Apagar esta sessão do histórico?'))del('partidas',b.dataset.del)});
}
export function renderPartida(){
  const a=rascunho??store.atual??vazio();$('#p-ini').textContent=a.inicio?dt(a.inicio):'—';$('#p-fim').textContent=a.fim?dt(a.fim):'—';
  $$('[data-k]').forEach(i=>{if(document.activeElement===i)return;const[k,j,m]=i.dataset.k.split('.');i.value=a[k]?.[j]?.[m]==null?'':fmt(a[k][j][m])});
  const m=$('#p-min');if(document.activeElement!==m)m.value=a.minManual??(a.inicio&&a.fim?Math.round((a.fim-a.inicio)/60000):'');
  J.forEach(j=>{const e=(a.eventos||[]).filter(x=>x.j===j.id);$('#ev-'+j.id).textContent=`Abates em aliado: ${e.filter(x=>x.t==='aliado').length} · Suicídios: ${e.filter(x=>x.t==='suicidio').length}`});
  $('#p-hist').innerHTML=store.partidas.slice(0,20).map(p=>`<div class="item"><div>${dt(p.inicio)} · ${dur(p.min)}<br><span class="mini">${J.map(j=>`${j.curto}: ${fmt(p.res?.[j.id]?.gold)} Gold`).join(' · ')}</span></div><button class="sec" data-del="${esc(p.id)}" aria-label="Apagar sessão">✕</button></div>`).join('')||'<p class="mini">Nenhuma sessão salva.</p>';
}
