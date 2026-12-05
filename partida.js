import {store,setAtual,add,del,put} from './db.js';
import {J,$,$$,fmt,num,dt,dur,esc,toast} from './ui.js';
import {resultado,gastosEntre} from './calc.js';
const M=['gold','gp','cash'];
const vazio=()=>({ini:{},fin:{},travas:{},eventos:[],updatedAt:0});let rascunho=null,fila=Promise.resolve();
const draftKey='dragonbound-diario-sessao-v2';
const partidaMaisRecente=()=>store.partidas.slice().sort((a,b)=>(b.fim||0)-(a.fim||0))[0]||null;
function preencherSaldoHerdado(a){
 if(a.inicio||a.fim)return a;
 const anterior=partidaMaisRecente();if(!anterior?.fin)return a;if(a.origemIni&&anterior.id&&a.origemIni!==anterior.id)return a;
 const temSaldo=J.some(j=>M.some(m=>a.ini?.[j.id]?.[m]!=null));
 if(temSaldo&&!a.origemIni)return a;
 a.ini??={};
 J.forEach(j=>{a.ini[j.id]??={};M.forEach(m=>{const final=Number(anterior.fin?.[j.id]?.[m]);if(Number.isFinite(final))a.ini[j.id][m]=final-gastosEntre(store.gastos,j.id,m,Number(anterior.fim||0)+1,Infinity)})});
 a.origemIni=anterior.id||String(anterior.fim||'ultima');
 return a;
}
const lerRascunho=()=>{try{const x=JSON.parse(localStorage.getItem(draftKey)||'null');return x&&typeof x==='object'?x:null}catch{return null}};
const salvarAtual=a=>{const snapshot=structuredClone(a);snapshot.updatedAt=Date.now();rascunho=snapshot;try{localStorage.setItem(draftKey,JSON.stringify(snapshot))}catch(e){console.warn('Rascunho local indisponível',e)}fila=fila.then(()=>setAtual(snapshot)).catch(e=>{console.error(e);toast('Sem sincronização: rascunho mantido neste aparelho. Confira a conexão.')});return fila};
window.addEventListener('online',()=>{const draft=lerRascunho();if(!draft)return;fila=fila.then(()=>setAtual(draft)).then(()=>toast('Rascunho sincronizado após reconexão.')).catch(e=>{console.error(e);toast('A conexão voltou, mas o rascunho ainda não sincronizou.')})});
const cur=()=>{const a=structuredClone(rascunho??store.atual??vazio());a.ini??={};a.fin??={};a.eventos??=[];return a};
const grupo=(k,j,l)=>`<fieldset class="balance-group" data-group="${k}.${j.id}"><legend>${l}</legend><div class="balance-fields">${M.map(m=>`<label>${m.toUpperCase()}<input type="text" inputmode="numeric" autocomplete="off" data-integer data-k="${k}.${j.id}.${m}" placeholder="0"></label>`).join('')}</div><button type="button" class="sec lock-button" data-lock="${k}.${j.id}" aria-pressed="false">Fixar valores</button><span class="lock-state mini" aria-live="polite"></span></fieldset>`;
const avatar=j=>`<img class="player-avatar" src="assets/${j.id}-avatar.svg" alt="Avatar de ${j.nome}" loading="lazy">`;
export function initPartida(){
 $('#aba-partida').innerHTML=`<div class="card barra"><div><b>Início:</b> <span id="p-ini">—</span> · <b>Fim:</b> <span id="p-fim">—</span></div><div class="actions"><button id="p-agora">▶ Começar sessão</button><button id="p-parei" class="sec">■ Encerrar sessão</button></div></div>
 <div class="cols">${J.map(j=>`<article class="card col player-card" style="--cj:${j.cor}"><div class="player-head">${avatar(j)}<div><h3>${j.nome}</h3><span class="mini">Saldos do jogador</span></div></div><div class="balance-pair-grid">${grupo('ini',j,'Saldo inicial')}${grupo('fin',j,'Saldo final')}</div><div class="actions"><button class="grande" data-ev="aliado" data-j="${j.id}">⚔️ Abateu aliado</button><button class="grande perigo" data-ev="suicidio" data-j="${j.id}">💥 Suicídio</button></div><p class="mini" id="ev-${j.id}"></p></article>`).join('')}</div>
 <div class="card barra"><label>Tempo jogado (min)<input id="p-min" type="number" min="0" inputmode="numeric"></label><div class="actions"><button id="p-undo" class="sec">↶ Desfazer evento</button><button id="p-salvar">Salvar sessão</button><button id="p-desc" class="sec perigo">Descart</button></div></div><div class="card"><h3>Histórico de partidas</h3><p class="mini">Toque em uma sessão para abrir os saldos, eventos e resultado completo.</p><div id="p-hist"></div></div>
 <dialog id="p-detail" class="modal"><div id="p-detail-content"></div><button class="sec" id="p-detail-close">Fechar histórico</button></dialog>`;
 const root=$('#aba-partida');rascunho=lerRascunho()??store.atual??vazio();
 $('#p-agora').onclick=()=>{const a=cur();if(a.inicio)return toast('A sessão já foi iniciada.');a.inicio=Date.now();delete a.fim;salvarAtual(a)};
 $('#p-parei').onclick=()=>{const a=cur();if(!a.inicio)return toast('Comece a sessão primeiro.');a.fim=Date.now();salvarAtual(a)};

 // Campos de saldo — ponto é obrigatório
 $$('[data-k]',root).forEach(i=>{
  // Durante a digitação: só dígitos e ponto
  i.addEventListener('input',()=>{
    const a=cur(),[k,j,m]=i.dataset.k.split('.');
    if(a.travas?.[k]?.[j]?.locked){
      i.value=fmt(a.travas[k][j].values?.[m]);
      return;
    }
    i.value=i.value.replace(/[^0-9.]/g,'');
    if(k==='ini')a.origemIni=null;
    const valor=num(i.value);
    (a[k][j]??={})[m]=valor;
    salvarAtual(a);
  });

  // Ao sair do campo: valida e formata
  i.addEventListener('blur',()=>{
    const raw=i.value.trim();
    if(raw===''){i.value='';return;}

    const n=num(raw);
    if(n==null){
      const onlyDigits=raw.replace(/\./g,'');
      if(/^\d+$/.test(onlyDigits) && Number(onlyDigits)>=1000){
        toast('Use o ponto para separar os milhares. Ex: 1.000 ou 600.000');
      }
      i.value='';
      return;
    }
    i.value=fmt(n);
  });
 });

 $$('[data-lock]',root).forEach(b=>b.onclick=()=>{const a=cur(),parts=b.dataset.lock.split('.'),k=parts[0],j=parts[1];a.travas??={};a.travas[k]??={};const old=a.travas[k][j];if(old?.locked){if(!confirm('Desfixar estes valores? Eles continuarão salvos, mas poderão ser editados.'))return;a.travas[k][j]={locked:false,values:old.values,unlockedAt:Date.now()}}else{const values=structuredClone(a[k]?.[j]||{});if(M.some(m=>values[m]==null))return toast('Preencha Gold, GP e Cash antes de fixar.');a.travas[k][j]={locked:true,values,lockedAt:Date.now()};a[k][j]=structuredClone(values)}salvarAtual(a);renderPartida();toast(old?.locked?'Valores desfixados.':'Valores fixados e salvos.');});

 $$('[data-ev]',root).forEach(b=>b.onclick=()=>{const a=cur();if(!a.inicio)return toast('Comece a sessão primeiro.');a.eventos.push({j:b.dataset.j,t:b.dataset.ev,ts:Date.now()});salvarAtual(a)});
 $('#p-undo').onclick=()=>{const a=cur();if(!a.eventos.length)return toast('Não há evento para desfazer.');a.eventos.pop();salvarAtual(a)};
 $('#p-min').onchange=e=>{const a=cur();a.minManual=num(e.target.value);salvarAtual(a)};
 $('#p-desc').onclick=()=>{if(confirm('Descartar a sessão em andamento?')){rascunho=null;salvarAtual(vazio())}};
 $('#p-salvar').onclick=async()=>{const a=cur();if(!a.inicio||!a.fim)return toast('Marque início e encerramento.');if(J.some(j=>M.some(m=>a.ini[j.id]?.[m]==null||a.fin[j.id]?.[m]==null)))return toast('Preencha todos os saldos iniciais e finais.');const min=a.minManual??Math.max(0,Math.round((a.fim-a.inicio)/60000)),res={};J.forEach(j=>res[j.id]=resultado(store,a,j.id));const saved=await add('partidas',{inicio:a.inicio,fim:a.fim,min,ini:a.ini,fin:a.fin,eventos:a.eventos,res,regras:store.regras});
 const proxima={...vazio(),ini:structuredClone(a.fin),origemIni:saved.id};
 J.forEach(j=>M.forEach(m=>{const v=Number(proxima.ini?.[j.id]?.[m]);if(Number.isFinite(v))proxima.ini[j.id][m]=v-gastosEntre(store.gastos,j.id,m,Number(a.fim)+1,Infinity)}));
 await salvarAtual(proxima);toast('Sessão salva. Os saldos finais foram transferidos para a próxima partida, descontando gastos posteriores.')};
 root.addEventListener('click',async e=>{const view=e.target.closest('[data-view]'),remove=e.target.closest('[data-del]');if(view){const p=store.partidas.find(x=>x.id===view.dataset.view);if(p)showDetail(p);return}if(remove&&confirm('Apagar esta sessão do histórico?'))await del('partidas',remove.dataset.del)});
 $('#p-detail-close').onclick=()=>$('#p-detail').close();
}
function showDetail(p){const content=$('#p-detail-content');content.innerHTML=`<div class="eyebrow">ARQUIVO DE BATALHA</div><h2>${dt(p.inicio)}</h2><p>${dt(p.inicio)} → ${dt(p.fim)} · ${dur(p.min)}</p>${J.map(j=>{const r=p.res?.[j.id]||{};return `<article class="card"><div class="player-head">${avatar(j)}<h3>${j.nome}</h3></div><div class="stats-inline"><span>Gold início <b>${fmt(p.ini?.[j.id]?.gold)}</b></span><span>Gold fim <b>${fmt(p.fin?.[j.id]?.gold)}</b></span><span>Gold calculado <b>${fmt(r.gold)}</b></span><span>GP <b>${fmt(r.gp)}</b></span><span>Cash <b>${fmt(r.cash)}</b></span><span>Perdas <b>${fmt(r.perdas)}</b></span><span>Gold gasto <b>${fmt(r.gastoG)}</b></span><span>Cash gasto <b>${fmt(r.gastoC)}</b></span></div><h4>Saldos inicial e final</h4><p class="mini">Inicial: ${M.map(m=>m.toUpperCase()+': '+fmt(p.ini?.[j.id]?.[m])).join(' · ')}<br>Final: ${M.map(m=>m.toUpperCase()+': '+fmt(p.fin?.[j.id]?.[m])).join(' · ')}</p></article>`}).join('')}<h3>Eventos registrados</h3><div class="card">${(p.eventos||[]).map((e,i)=>`<div class="item"><span>${i+1}. ${e.t==='aliado'?'Abate em aliado':'Suicídio'} · ${jn(e.j)}</span><span class="mini">${dt(e.ts)}</span></div>`).join('')||'<p>Sem eventos nesta partida.</p>'}</div>`;
 $('#p-detail').showModal()}
export function renderPartida(){
 const cloud=store.atual,local=rascunho??lerRascunho();if(cloud&&(!local||Number(cloud.updatedAt||0)>Number(local.updatedAt||0))){rascunho=structuredClone(cloud);try{localStorage.setItem(draftKey,JSON.stringify(cloud))}catch{}}let a=preencherSaldoHerdado(rascunho??cloud??vazio());if(a!==rascunho&&a!==cloud)salvarAtual(a);$('#p-ini').textContent=a.inicio?dt(a.inicio):'—';$('#p-fim').textContent=a.fim?dt(a.fim):'—';
 $$('[data-k]').forEach(i=>{const[k,j,m]=i.dataset.k.split('.'),lock=a.travas?.[k]?.[j];if(document.activeElement===i&&!lock?.locked)return;const val=lock?.locked?lock.values?.[m]:a[k]?.[j]?.[m];i.value=val==null?'':fmt(val);i.disabled=!!lock?.locked});
 $$('[data-lock]').forEach(b=>{const parts=b.dataset.lock.split('.'),lock=a.travas?.[parts[0]]?.[parts[1]],locked=!!lock?.locked;b.textContent=locked?'🔒 Fixado · Desfixar':'🔐 Fixar valores';b.setAttribute('aria-pressed',String(locked));b.closest('fieldset').querySelector('.lock-state').textContent=locked?'Protegidos contra edição acidental.':'Salvamento automático ativo';b.closest('fieldset').classList.toggle('is-locked',locked)});
 const m=$('#p-min');if(document.activeElement!==m)m.value=a.minManual??(a.inicio&&a.fim?Math.round((a.fim-a.inicio)/60000):'');
 J.forEach(j=>{const ev=(a.eventos||[]).filter(x=>x.j===j.id);$('#ev-'+j.id).textContent=`Abates em aliado: ${ev.filter(x=>x.t==='aliado').length} · Suicídios: ${ev.filter(x=>x.t==='suicidio').length}`});
 $('#p-hist').innerHTML=store.partidas.slice(0,50).map(p=>`<div class="history-entry"><button class="history-row sec" data-view="${esc(p.id)}"><span><b>${dt(p.inicio)}</b> · ${dur(p.min)}<br><span class="mini">${J.map(j=>`${j.curto}: ${fmt(p.res?.[j.id]?.gold)} Gold`).join(' · ')}</span></span><span>Ver detalhes ↗</span></button><button class="sec history-delete" data-del="${esc(p.id)}" aria-label="Excluir partida">Excluir</button></div>`).join('')||'<p class="mini">Nenhuma partida salva.</p>'}
