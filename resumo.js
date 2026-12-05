import {store,put,setRegras,add} from './db.js';
import {J,$,fmt,dur,jn,baixar,toast,safeId} from './ui.js';
import {saldoAtual} from './calc.js';
const dia=ms=>new Date(ms).toLocaleDateString('pt-BR'),iso=ms=>new Date(ms-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const pp=f=>J.map(j=>`${j.curto} ${fmt(f(j.id))}`).join(' · ');
const csv=(nome,linhas)=>baixar(nome,'\ufeff'+linhas.map(l=>l.map(c=>`"${String(c??'').replace(/"/g,'""')}"`).join(';')).join('\n'),'text/csv');
const MAX_BACKUP=5*1024*1024,MAX_ROWS=5000;
function validateBackup(d){
 if(!d||typeof d!=='object'||Array.isArray(d))throw Error('Estrutura JSON inválida.');
 for(const c of ['partidas','gastos','desejos','itens','replays']){if(d[c]!==undefined&&(!Array.isArray(d[c])||d[c].length>MAX_ROWS))throw Error('Lista inválida ou muito grande: '+c);for(const row of d[c]||[]){if(!row||typeof row!=='object'||!safeId(row.id))throw Error('Registro com identificador inválido em '+c);}}
 if(d.regras&&(!Number.isFinite(Number(d.regras.matar))||!Number.isFinite(Number(d.regras.suicidio))||Number(d.regras.matar)<0||Number(d.regras.suicidio)<0))throw Error('Regras inválidas.');
 return true;
}
export function initResumo(){
 const h=Date.now();
 $('#aba-resumo').innerHTML=`<div class="card barra"><label>De<input type="date" id="r-de" value="${iso(h-29*864e5)}"></label><label>Até<input type="date" id="r-ate" value="${iso(h)}"></label></div><div class="card rol" id="r-tab"></div><div class="card barra"><button id="x-csv">CSV partidas</button><button id="x-csvg" class="sec">CSV gastos</button><button id="x-json" class="sec">Exportar backup</button><label>Importar backup validado<input type="file" id="x-imp" accept="application/json"></label></div>`;
 $('#aba-sobre').innerHTML=`<div class="card"><div class="eyebrow">PROJETO PESSOAL</div><h2>Diário DragonBound</h2><p>Espaço privado compartilhado de Vini e RD para registrar partidas, evolução, gastos e coleção.</p><p>Desenvolvido por <b>Vinicius Fagundes Vasconcelos (vinizinho97)</b>.</p><p><a href="https://beacons.ai/fv.vinizinho" target="_blank" rel="noopener">Beacons</a> · <a href="https://youtube.com/@vinizinho97" target="_blank" rel="noopener">YouTube</a></p></div><form class="card" id="cfg"><h3>Regras de perda (Gold)</h3><label>Abate em aliado<input name="matar" type="number" min="0" step="1"></label><label>Morte própria<input name="suicidio" type="number" min="0" step="1"></label><button>Salvar regras</button></form>`;
 const cfg=$('#cfg');cfg.onsubmit=async e=>{e.preventDefault();const matar=Number(cfg.matar.value),suicidio=Number(cfg.suicidio.value);if(!Number.isSafeInteger(matar)||!Number.isSafeInteger(suicidio)||matar<0||suicidio<0)return toast('Informe valores inteiros válidos.');await setRegras({matar,suicidio});toast('Regras salvas.')};
 $('#r-de').onchange=$('#r-ate').onchange=renderResumo;
 const R=()=>store.partidas.filter(p=>iso(p.inicio)>=$('#r-de').value&&iso(p.inicio)<=$('#r-ate').value);
 $('#x-csv').onclick=()=>csv('partidas.csv',[['inicio','fim','minutos','jogador','gold_farmado','gp_farmado','cash_farmado','perdas_gold','gastos_gold','gastos_cash'],...R().flatMap(p=>J.map(j=>{const r=p.res?.[j.id]||{};return[new Date(p.inicio).toISOString(),new Date(p.fim).toISOString(),p.min,j.nome,r.gold,r.gp,r.cash,r.perdas,r.gastoG,r.gastoC]}))]);
 $('#x-csvg').onclick=()=>csv('gastos.csv',[['data','jogador','item','tipo','duracao','preco','moeda','status','obs'],...store.gastos.map(g=>[new Date(g.quando).toISOString(),jn(g.quem),g.nome,g.tipo,g.duracao,g.preco,g.moeda,g.status,g.obs])]);
 $('#x-json').onclick=()=>baixar('backup-dragonbound.json',JSON.stringify({versao:2,exportadoEm:new Date().toISOString(),partidas:store.partidas,gastos:store.gastos,desejos:store.desejos,itens:store.itens,replays:store.replays,regras:store.regras},null,2),'application/json');
 $('#x-imp').onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{if(file.size>MAX_BACKUP)throw Error('O arquivo excede 5 MB.');const d=JSON.parse(await file.text());validateBackup(d);if(!confirm('Os registros com o mesmo ID serão atualizados. Registros novos serão adicionados. Deseja continuar?'))return;const jobs=[];for(const c of ['partidas','gastos','desejos','itens'])for(const {id,...x} of d[c]||[])jobs.push(put(c,id,x));await Promise.all(jobs);if(d.regras)await setRegras(d.regras);toast('Backup importado e sincronizado.')}catch(err){console.error(err);toast(err.message||'Arquivo inválido. Nenhum dado foi importado.')}finally{e.target.value=''}};
}
export function renderResumo(){
 const de=$('#r-de'),ate=$('#r-ate');if(!de||!ate)return;
 const l=store.partidas.filter(p=>iso(p.inicio)>=de.value&&iso(p.inicio)<=ate.value),d={};l.forEach(p=>(d[dia(p.inicio)]??=[]).push(p));
 const lin=Object.entries(d).map(([k,ps])=>{const s=f=>j=>ps.reduce((a,p)=>a+f(p,j),0);return `<tr><td>${k}</td><td>${dur(ps.reduce((a,p)=>a+(p.min||0),0))}</td><td>${pp(s((p,j)=>p.res?.[j]?.gold||0))}</td><td>${pp(s((p,j)=>p.res?.[j]?.gp||0))}</td><td>${pp(s((p,j)=>p.res?.[j]?.perdas||0))}</td><td>${pp(s((p,j)=>p.res?.[j]?.gastoG||0))} / ${pp(s((p,j)=>p.res?.[j]?.gastoC||0))}</td></tr>`}).join('');
 $('#r-tab').innerHTML=`<table><thead><tr><th>Dia</th><th>Tempo</th><th>Gold farmado</th><th>GP</th><th>Perdas</th><th>Gastos Gold / Cash</th></tr></thead><tbody>${lin||'<tr><td colspan="6">Sem partidas no período.</td></tr>'}</tbody></table>`;
 const c=$('#cfg');if(c&&document.activeElement?.form!==c){c.matar.value=store.regras.matar;c.suicidio.value=store.regras.suicidio}
}
export function renderSaldo(){
 $('#saldo').innerHTML=J.map(j=>{const s=saldoAtual(store,j.id);return `<article class="card col" style="--cj:${j.cor}"><div class="balance-player"><img src="assets/${j.id}-avatar.svg" alt="Avatar de ${j.nome}" loading="lazy"><h3>${j.nome}</h3></div>${s?`<div class="num">${fmt(s.gold)} <small>Gold</small></div><div>${fmt(s.gp)} GP · ${fmt(s.cash)} Cash</div>`:'<p class="mini">Salve uma sessão para calcular o saldo.</p>'}</article>`}).join('');
}
