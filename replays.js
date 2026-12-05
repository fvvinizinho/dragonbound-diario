import {store,add,put,del} from './db.js';
import {$,dt,esc,toast,copiarTexto} from './ui.js';

const normalizarUrl=value=>{
  let u;
  try{u=new URL(String(value||'').trim())}catch{return null}
  if(u.protocol!=='https:'||u.username||u.password)return null;
  // Aceita dragonbound.net/r/... e também URLs diretas de mídia
  if(u.hostname==='dragonbound.net'){
    if(!/^\/r\/[A-Za-z0-9_-]+\/?$/.test(u.pathname))return null;
    return 'https://dragonbound.net'+u.pathname.replace(/\/$/,'');
  }
  // URL de mídia direta (mp4/webm etc.) — permite tentar download
  if(/\.(mp4|webm|mov|mkv)(\?|$)/i.test(u.pathname))return u.href;
  return null;
};

const isMediaUrl=url=>/\.(mp4|webm|mov|mkv)(\?|$)/i.test(String(url||''));
const partidaLabel=p=>`${dt(p.inicio)} · ${p.min??0} min`;
const opcoesPartidas=selected=>'<option value="">Avulso — sem partida vinculada</option>'+store.partidas.map(p=>`<option value="${esc(p.id)}" ${p.id===selected?'selected':''}>${esc(partidaLabel(p))}</option>`).join('');

export function initReplays(){
 const root=$('#aba-replays');
 root.innerHTML=`<div class="section-intro"><div><h2>Replays</h2><p>Histórico das jogadas favoritas. Cole o link oficial do DragonBound ou um link direto de vídeo para guardar, abrir e tentar baixar.</p></div></div>
 <form id="rp-form" class="card replay-form">
  <label class="wide">Link do replay<input name="url" type="url" required placeholder="https://dragonbound.net/r/abc123" autocomplete="url"></label>
  <label>Nome ou identificação (opcional)<input name="titulo" maxlength="100" placeholder="Ex.: Melhor partida da semana"></label>
  <label>Vincular à partida<select name="partidaId">${opcoesPartidas('')}</select></label>
  <label class="wide">Observações (opcional)<input name="nota" maxlength="500" placeholder="Mapa, sala, jogadores ou algum detalhe"></label>
  <button type="submit">＋ Salvar link</button>
 </form>
 <div class="card"><div class="section-intro"><h3>Histórico de replays</h3><span id="rp-count" class="mini"></span></div><div id="rp-lista"></div></div>
 <dialog id="rp-modal" class="modal"><form id="rp-edit"><div class="section-intro"><h2>Editar replay</h2><button type="button" class="sec" id="rp-close">✕</button></div><label>Link do replay<input name="url" type="url" required></label><label>Nome ou identificação<input name="titulo" maxlength="100"></label><label>Vincular à partida<select name="partidaId"></select></label><label>Observações<input name="nota" maxlength="500"></label><div class="actions"><button>Salvar alterações</button><button type="button" class="sec" id="rp-cancel">Cancelar</button></div></form></dialog>
 <p class="mini">Replays oficiais do DragonBound abrem no site do jogo. Se você colar um link direto de vídeo (.mp4/.webm), o botão Baixar tenta salvar o arquivo no aparelho.</p>`;
 const form=$('#rp-form'),edit=$('#rp-edit'),modal=$('#rp-modal');let editing=null;
 form.onsubmit=async e=>{
  e.preventDefault();const d=Object.fromEntries(new FormData(form)),url=normalizarUrl(d.url);
  if(!url)return toast('Use um link HTTPS válido: dragonbound.net/r/... ou arquivo de vídeo direto.');
  if(store.replays.some(r=>normalizarUrl(r.url)===url))return toast('Este replay já está cadastrado.');
  try{await add('replays',{url,titulo:d.titulo.trim(),partidaId:d.partidaId||null,nota:d.nota.trim(),criado:Date.now(),atualizado:Date.now()});form.reset();toast('Link salvo no histórico.')}catch(err){console.error(err);toast('Não foi possível salvar o link. Verifique a conexão.')}
 };
 const close=()=>{modal.close();editing=null;edit.reset()};
 $('#rp-close').onclick=$('#rp-cancel').onclick=close;
 edit.onsubmit=async e=>{
  e.preventDefault();const old=store.replays.find(r=>r.id===editing);if(!old)return close();
  const d=Object.fromEntries(new FormData(edit)),url=normalizarUrl(d.url);
  if(!url)return toast('Use um link HTTPS válido.');
  if(store.replays.some(r=>r.id!==editing&&normalizarUrl(r.url)===url))return toast('Outro cadastro já usa este link.');
  try{await put('replays',editing,{...old,url,titulo:d.titulo.trim(),partidaId:d.partidaId||null,nota:d.nota.trim(),atualizado:Date.now()});close();toast('Replay atualizado.')}catch(err){console.error(err);toast('Falha ao atualizar replay.')}
 };
 root.addEventListener('click',async e=>{
  const b=e.target.closest('button[data-action]');if(!b)return;
  const r=store.replays.find(x=>x.id===b.dataset.id);if(!r)return;
  if(b.dataset.action==='edit'){
   editing=r.id;edit.reset();edit.url.value=r.url;edit.titulo.value=r.titulo||'';edit.nota.value=r.nota||'';edit.partidaId.innerHTML=opcoesPartidas(r.partidaId||'');modal.showModal();return;
  }
  if(b.dataset.action==='copy'){
   const ok=await copiarTexto(r.url);
   toast(ok?'Link copiado.':'Não foi possível copiar. Selecione o texto e copie manualmente.');
   return;
  }
  if(b.dataset.action==='download'){
   if(!isMediaUrl(r.url)){
    toast('Replay oficial do DragonBound não é arquivo de vídeo. Use Abrir ou Copiar link.');
    return;
   }
   try{
    const a=document.createElement('a');
    a.href=r.url;
    a.download=(r.titulo||'replay').replace(/[^\w\-]+/g,'_')+'.mp4';
    a.target='_blank';
    a.rel='noopener';
    document.body.appendChild(a);a.click();a.remove();
    toast('Download iniciado (se o navegador permitir).');
   }catch(err){
    console.error(err);
    toast('Não foi possível baixar. Tente Abrir o link.');
   }
   return;
  }
  if(b.dataset.action==='delete'&&confirm('Excluir este link do histórico? O replay original não será apagado.')){
   try{await del('replays',r.id);toast('Link removido do Diário.')}catch(err){console.error(err);toast('Não foi possível remover o link.')}
  }
 });
}
export function renderReplays(){
 const list=$('#rp-lista');if(!list)return;
 const select=$('#rp-form select[name="partidaId"]');if(select){const selected=select.value;select.innerHTML=opcoesPartidas(selected)}
 const partidas=new Map(store.partidas.map(p=>[p.id,p]));
 $('#rp-count').textContent=`${store.replays.length} salvo(s)`;
 const html=store.replays.map(r=>{
  const p=partidas.get(r.partidaId),title=r.titulo||'Replay DragonBound',media=isMediaUrl(r.url);
  return `<article class="replay-card"><div class="replay-copy"><b>${esc(title)}</b> ${p?'<span class="replay-badge">Partida vinculada</span>':'<span class="replay-badge">Avulso</span>'}${media?' <span class="replay-badge">Vídeo</span>':''}<div class="mini">${p?'Partida: '+esc(partidaLabel(p)):'Sem partida vinculada'} · Salvo em ${dt(r.criado)}</div><a class="replay-url" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.url)}</a>${r.nota?'<p class="mini">'+esc(r.nota)+'</p>':''}</div><div class="replay-actions"><a class="replay-link" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">▶ Abrir</a><button class="sec" data-action="copy" data-id="${esc(r.id)}">Copiar link</button><button class="sec" data-action="download" data-id="${esc(r.id)}">Baixar</button><button class="sec" data-action="edit" data-id="${esc(r.id)}">Editar</button><button class="sec perigo" data-action="delete" data-id="${esc(r.id)}">Excluir</button></div></article>`;
 }).join('');
 list.innerHTML=html||'<p class="mini">Nenhum replay salvo ainda. Cole acima o link de uma jogada do DragonBound.</p>';
}
