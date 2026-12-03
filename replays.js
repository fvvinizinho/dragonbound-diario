import {store,add,put,del} from './db.js';
import {$,dt,esc,toast} from './ui.js';
import {baixarDadosReplay} from './replay-download.js';

const normalizarUrl=value=>{
  let u;
  try{u=new URL(String(value||'').trim())}catch{return null}
  if(u.protocol!=='https:'||u.hostname!=='dragonbound.net'||u.username||u.password)return null;
  if(!/^\/r\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return null;
  return 'https://dragonbound.net'+u.pathname.replace(/\/$/,'');
};
const partidaLabel=p=>`${dt(p.inicio)} · ${p.min??0} min`;
const opcoesPartidas=selected=>'<option value="">Avulso — sem partida vinculada</option>'+store.partidas.map(p=>`<option value="${esc(p.id)}" ${p.id===selected?'selected':''}>${esc(partidaLabel(p))}</option>`).join('');

export function initReplays(){
 const root=$('#aba-replays');
 root.innerHTML=`<div class="section-intro"><div><h2>Replays</h2><p>Guarde os links das batalhas do DragonBound, vinculados a uma partida ou como replay avulso.</p></div></div>
 <form id="rp-form" class="card replay-form">
  <label class="wide">Link do replay DragonBound<input name="url" type="url" required placeholder="https://dragonbound.net/r/abc123" autocomplete="url"></label>
  <label>Nome ou identificação (opcional)<input name="titulo" maxlength="100" placeholder="Ex.: Sala 12 · partida ranqueada"></label>
  <label>Vincular à partida<select name="partidaId">${opcoesPartidas('')}</select></label>
  <label class="wide">Observações (opcional)<input name="nota" maxlength="500" placeholder="Mapa, sala, jogadores ou algum detalhe"></label>
  <button type="submit">＋ Salvar replay</button>
 </form>
 <div class="card"><div class="section-intro"><h3>Replays salvos</h3><span id="rp-count" class="mini"></span></div><div id="rp-lista"></div></div>
 <dialog id="rp-modal" class="modal"><form id="rp-edit"><div class="section-intro"><h2>Editar replay</h2><button type="button" class="sec" id="rp-close">✕</button></div><label>Link do replay<input name="url" type="url" required></label><label>Nome ou identificação<input name="titulo" maxlength="100"></label><label>Vincular à partida<select name="partidaId"></select></label><label>Observações<input name="nota" maxlength="500"></label><div class="actions"><button>Salvar alterações</button><button type="button" class="sec" id="rp-cancel">Cancelar</button></div></form></dialog>
 <p class="mini">“Baixar dados” salva um arquivo JSON com os metadados e a sequência de turnos publicados pelo DragonBound. Isso ainda não é um vídeo reproduzível; a geração de vídeo depende de reconstruir o motor visual do jogo.</p>`;
 const form=$('#rp-form'),edit=$('#rp-edit'),modal=$('#rp-modal');let editing=null;
 form.onsubmit=async e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(form)),url=normalizarUrl(d.url);
  if(!url)return toast('Use um link HTTPS válido no formato dragonbound.net/r/identificador.');
  if(store.replays.some(r=>normalizarUrl(r.url)===url))return toast('Este replay já está cadastrado.');
  try{await add('replays',{url,titulo:d.titulo.trim(),partidaId:d.partidaId||null,nota:d.nota.trim(),criado:Date.now(),atualizado:Date.now()});form.reset();toast('Replay salvo.')}catch(err){console.error(err);toast('Não foi possível salvar o replay. Verifique a conexão.')}
 };
 const close=()=>{modal.close();editing=null;edit.reset()};
 $('#rp-close').onclick=$('#rp-cancel').onclick=close;
 edit.onsubmit=async e=>{
  e.preventDefault();const old=store.replays.find(r=>r.id===editing);if(!old)return close();
  const d=Object.fromEntries(new FormData(edit)),url=normalizarUrl(d.url);
  if(!url)return toast('Use um link HTTPS válido no formato dragonbound.net/r/identificador.');
  if(store.replays.some(r=>r.id!==editing&&normalizarUrl(r.url)===url))return toast('Outro cadastro já usa este link.');
  try{await put('replays',editing,{...old,url,titulo:d.titulo.trim(),partidaId:d.partidaId||null,nota:d.nota.trim(),atualizado:Date.now()});close();toast('Replay atualizado.')}catch(err){console.error(err);toast('Falha ao atualizar replay.')}
 };
 root.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-action]');if(!b)return;
  const r=store.replays.find(x=>x.id===b.dataset.id);if(!r)return;
  if(b.dataset.action==='download'){
   b.disabled=true;b.textContent='Baixando…';
   try{await baixarDadosReplay(r.url,r.titulo);toast('Dados do replay baixados em JSON.');}
   catch(err){console.error(err);toast(err.message||'Não foi possível baixar os dados deste replay.');}
   finally{b.disabled=false;b.textContent='⇩ Baixar dados';}
   return;
  }
  if(b.dataset.action==='edit'){
   editing=r.id;edit.reset();edit.url.value=r.url;edit.titulo.value=r.titulo||'';edit.nota.value=r.nota||'';edit.partidaId.innerHTML=opcoesPartidas(r.partidaId||'');modal.showModal();return;
  }
  if(b.dataset.action==='delete'&&confirm('Excluir este replay salvo? O replay original no DragonBound não será apagado.')){
   try{await del('replays',r.id);toast('Replay removido do Diário.')}catch(err){console.error(err);toast('Não foi possível remover o replay.')}
  }
 });
}
export function renderReplays(){
 const list=$('#rp-lista');if(!list)return;
 const select=$('#rp-form select[name="partidaId"]');if(select){const selected=select.value;select.innerHTML=opcoesPartidas(selected)}
 const partidas=new Map(store.partidas.map(p=>[p.id,p]));
 $('#rp-count').textContent=`${store.replays.length} salvo(s)`;
 const html=store.replays.map(r=>{
  const p=partidas.get(r.partidaId),title=r.titulo||'Replay DragonBound';
  return `<article class="replay-card"><div class="replay-copy"><b>${esc(title)}</b> ${p?'<span class="replay-badge">Partida vinculada</span>':'<span class="replay-badge">Avulso</span>'}<div class="mini">${p?'Partida: '+esc(partidaLabel(p)):'Sem partida vinculada'} · Salvo em ${dt(r.criado)}</div><a class="replay-url" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.url)}</a>${r.nota?'<p class="mini">'+esc(r.nota)+'</p>':''}</div><div class="replay-actions"><a class="replay-link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">▶ Abrir replay</a><button class="sec" data-action="download" data-id="${esc(r.id)}">⇩ Baixar dados</button><button class="sec" data-action="edit" data-id="${esc(r.id)}">Editar</button><button class="sec perigo" data-action="delete" data-id="${esc(r.id)}">Excluir</button></div></article>`;
 }).join('');
 list.innerHTML=html||'<p class="mini">Nenhum replay salvo ainda. Cole acima um link gerado pelo DragonBound.</p>';
}
