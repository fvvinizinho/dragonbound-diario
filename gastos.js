import {store,add,del} from './db.js';
import {J,$,fmt,num,dt,esc,jn,jid,campo,TIPOS,DURS,agoraLocal,perfil,toast,bindIntegerInputs} from './ui.js';
const STATS=['Ataque','Defesa','Vida','Velocidade / Delay','Delay de item','Dig'];
const STATS_HELP={
 'Ataque':'Aumenta o dano causado pelos seus disparos ao atingir o adversário.',
 'Defesa':'Aumenta a resistência do seu mobile aos ataques recebidos.',
 'Vida':'Aumenta os pontos de vida (HP) do seu mobile.',
 'Velocidade / Delay':'Reduz o delay dos disparos. Quanto maior o atributo, menor o tempo de espera e maior a chance de jogar antes.',
 'Delay de item':'Reduz o delay gerado ao usar itens como Dual, Dual+ e Teleport.',
 'Dig':'Aumenta o tamanho do buraco/área escavada no terreno quando seu disparo atinge o mapa.'
};
const camposStats=(d={})=>STATS.map((s,i)=>`<label>${s}<input name="stat${i}" type="text" inputmode="numeric" data-integer value="${d[s]??''}" placeholder="0"><small class="mini stats-help">${STATS_HELP[s]}</small></label>`).join('');
const lerStats=d=>Object.fromEntries(STATS.map((s,i)=>[s,num(d['stat'+i])]).filter(([,v])=>v!=null));
export function initGastos(){
  $('#aba-gastos').innerHTML=`<div class="section-intro"><div><h2>Gastos</h2><p>Compras e movimentações de Gold e Cash.</p></div></div><form id="g-form" class="card form-grid">${campo('nome','Nome do item')}${campo('tipo','Categoria','select',TIPOS)}${campo('preco','Preço','number')}${campo('moeda','Moeda','select',['Gold','Cash'])}${campo('duracao','Duração','select',DURS)}${campo('quem','Quem comprou','select',J.map(j=>j.nome))}${campo('quando','Data e hora','datetime-local')}${campo('status','Status','select',['Comprado','Presente','Outro'])}<h3 class="stats-heading">Atributos do item (opcional)</h3>${camposStats()}<button>＋ Registrar gasto</button></form><div class="card" id="g-lista"></div>`;
  bindIntegerInputs($('#aba-gastos'));
  const f=$('#g-form');f.quando.value=agoraLocal();const sel=()=>{f.quem.value=J.find(j=>j.id===perfil())?.nome};sel();document.addEventListener('perfilchange',sel);
  f.onsubmit=async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));if(!d.nome.trim()||!d.preco)return toast('Informe nome e preço.');const preco=num(d.preco);if(preco==null||preco<0)return toast('Preço inválido.');await add('gastos',{...d,nome:d.nome.trim(),preco,quem:jid(d.quem),quando:new Date(d.quando).getTime(),stats:lerStats(d)});f.reset();f.quando.value=agoraLocal();sel();toast('Gasto registrado.')};
  $('#g-lista').onclick=e=>{const b=e.target.closest('[data-del]');if(b&&confirm('Apagar gasto?'))del('gastos',b.dataset.del)};
}
export function renderGastos(){const el=$('#g-lista');if(!el)return;el.innerHTML=store.gastos.map(g=>`<div class="item tag" style="--cj:${J.find(j=>j.id===g.quem)?.cor}"><div><b>${esc(g.nome)}</b> · ${esc(g.tipo)}<br><span class="mini">${jn(g.quem)} · ${dt(g.quando)} · −${fmt(g.preco)} ${esc(g.moeda)} · ${esc(g.duracao)} ${g.status?'· '+esc(g.status):''} ${g.obs?'· '+esc(g.obs):''}</span>${Object.keys(g.stats||{}).length?`<div class="stats-inline">${Object.entries(g.stats).map(([k,v])=>`<span>${esc(k)} <b>${fmt(v)}</b></span>`).join('')}</div>`:''}</div><button class="sec" data-del="${esc(g.id)}" aria-label="Apagar gasto">✕</button></div>`).join('')||'<p class="mini">Nenhum gasto registrado.</p>'}
