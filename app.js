import {startWatch,stopWatch,bus} from './db.js';
import {entrar,sair,onUser} from './auth.js';
import {$,initNav,initTema,initPerfil,toast} from './ui.js';
import {initPartida,renderPartida} from './partida.js';
import {initGastos,renderGastos} from './gastos.js';
import {initDesejos,renderDesejos} from './desejos.js';
import {initItens,renderItens} from './itens.js';
import {initResumo,renderResumo,renderSaldo} from './resumo.js';
initTema();initPerfil();
let pronto=false;
const render=()=>{if(!pronto)return;renderSaldo();renderPartida();renderGastos();renderDesejos();renderItens();renderResumo()};
bus.addEventListener('change',render);
bus.addEventListener('erro',e=>toast(e.detail?.code==='permission-denied'?'Acesso negado pelas regras do Firebase.':'Falha ao sincronizar. Verifique a conexão e as regras do Firestore.'));
$('#entrar').onclick=()=>entrar().catch(e=>{console.error(e);$('#msg-login').textContent='Não foi possível entrar. Verifique a conta Google autorizada e a configuração Firebase.'});
$('#sair').onclick=()=>sair().catch(console.error);
onUser((u,meta={})=>{
  $('#login').hidden=!!u;$('#app').hidden=!u;$('#sair').hidden=!u;
  if(!u){stopWatch();if(meta.negado)$('#msg-login').textContent='Esta conta Google não está autorizada para este diário.';return;}
  $('#msg-login').textContent='';
  if(!pronto){initNav();initPartida();initGastos();initDesejos();initItens();initResumo();pronto=true}
  startWatch();render();
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('service-worker.js').catch(console.error);
