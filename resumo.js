import {store,put,setRegras} from './db.js';
import {J,$,fmt,dur,jn,baixar,toast} from './ui.js';
import {saldoAtual} from './calc.js';
const dia=ms=>new Date(ms).toLocaleDateString('pt-BR'),iso=ms=>new Date(ms-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const pp=f=>J.map(j=>`${j.curto} ${fmt(f(j.id))}`).join(' · ');
const csv=(nome,linhas)=>baixar(nome,'\ufeff'+linhas.map(l=>l.map(c=>`"${String(c??'').replace(/"/g,'""')}"`).join(';')).join('\n'),'text/csv');
export function initResumo(){
  const h=Date.now();
  $('#aba-resumo').innerHTML=`<div class="card barra"><label>De<input type="date" id="r-de" value="${iso(h-29*864e5)}"></label><label>Até<input type="date" id="r-ate" value="${iso(h)}"></label></div>
  <div class="card rol" id="r-tab"></div><div class="card barra"><button id="x-csv">CSV partidas</button><button id="x-csvg" class="sec">CSV gastos</button><button id="x-json" class="sec">Backup JSON</button>
  <label>Importar JSON<input type="file" id="x-imp" accept="application/json"></label></div>`;
  $('#aba-sobre').innerHTML=`<div class="card"><h2>Sobre</h2><p>Diário de partidas DragonBound de Vini e RD. Projeto de <b>Vinicius Fagundes Vasconcelos (vinizinho97)</b>.</p><p><a href="https://beacons.ai/fv.vinizinho" target="_blank" rel="noopener">beacons.ai/fv.vinizinho</a> · <a href="https://youtube.com/@vinizinho97" target="_blank" rel="noopener">youtube.com/@vinizinho97</a></p></div>
  <form class="card" id="cfg"><h3>Regras de perda (gold)</h3><label>Matar aliado<input name="matar" type="number" min="0"></label><label>Se matar<input name="suicidio" type="number" min="0"></label><button>Salvar regras</button></form>`;
  const cfg=$('#cfg');cfg.onsubmit=async e=>{e.preventDefault();await setRegras({matar:+cfg.matar.value,suicidio:+cfg.suicidio.value});toast('Regras salvas.')};
  $('#r-de').onchange=$('#r-ate').onchange=renderResumo;
  const R=()=>store.partidas.filter(p=>iso(p.inicio)>=$('#r-de').value&&iso(p.inicio)<=$('#r-ate').value);
  $('#x-csv').onclick=()=>csv('partidas.csv',[['inicio','fim','minutos','jogador','gold_farmado','gp_farmado','cash_farmado','perdas_gold','gastos_gold','gastos_cash'],...R().flatMap(p=>J.map(j=>{const r=p.res[j.id];return[new Date(p.inicio).toISOString(),new Date(p.fim).toISOString(),p.min,j.nome,r.gold,r.gp,r.cash,r.perdas,r.gastoG,r.gastoC]}))]);
  $('#x-csvg').onclick=()=>csv('gastos.csv',[['data','jogador','peca','tipo','duracao','preco','moeda','status','obs'],...store.gastos.map(g=>[new Date(g.quando).toISOString(),jn(g.quem),g.nome,g.tipo,g.duracao,g.preco,g.moeda,g.status,g.obs])]);
  $('#x-json').onclick=()=>baixar('backup-dragonbound.json',JSON.stringify({partidas:store.partidas,gastos:store.gastos,desejos:store.desejos,regras:store.regras},null,1),'application/json');
  $('#x-imp').onchange=async e=>{try{const d=JSON.parse(await e.target.files[0].text());
    for(const c of['partidas','gastos','desejos'])for(const {id,...x} of d[c]||[])await put(c,id,x);
    if(d.regras)await setRegras(d.regras);toast('Backup importado.')}catch(x){console.error(x);toast('Arquivo inválido.')}e.target.value=''};
}
export function renderResumo(){
  const l=store.partidas.filter(p=>iso(p.inicio)>=$('#r-de').value&&iso(p.inicio)<=$('#r-ate').value),d={};
  l.forEach(p=>(d[dia(p.inicio)]??=[]).push(p));
  const lin=Object.entries(d).map(([k,ps])=>{const s=f=>j=>ps.reduce((a,p)=>a+f(p,j),0);
    return `<tr><td>${k}</td><td>${dur(ps.reduce((a,p)=>a+p.min,0))}</td><td>${pp(s((p,j)=>p.res[j].gold))}</td><td>${pp(s((p,j)=>p.res[j].gp))}</td><td>${pp(s((p,j)=>p.res[j].perdas))}</td><td>${pp(s((p,j)=>p.res[j].gastoG))} / ${pp(s((p,j)=>p.res[j].gastoC))}</td></tr>`}).join('');
  $('#r-tab').innerHTML=`<table><thead><tr><th>Dia</th><th>Tempo</th><th>Gold farmado</th><th>GP</th><th>Perdas</th><th>Gastos gold / cash</th></tr></thead><tbody>${lin||'<tr><td colspan="6">Sem partidas no período.</td></tr>'}</tbody></table>`;
  const c=$('#cfg');if(document.activeElement.form!==c){c.matar.value=store.regras.matar;c.suicidio.value=store.regras.suicidio}
}
export function renderSaldo(){
  $('#saldo').innerHTML=J.map(j=>{const s=saldoAtual(store,j.id);return `<article class="card col" style="--cj:${j.cor}"><h3>${j.nome}</h3>${s?`<div class="num">${fmt(s.gold)} <small>gold</small></div><div>${fmt(s.gp)} GP · ${fmt(s.cash)} cash</div>`:'<p class="mini">Salve uma partida para ver o saldo.</p>'}</article>`}).join('');
}
