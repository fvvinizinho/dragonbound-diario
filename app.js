import {startWatch,bus} from './db.js';
import {entrar,sair,onUser} from './auth.js';
import {$,initNav,initTema,initPerfil,toast} from './ui.js';
import {initPartida,renderPartida} from './partida.js';
import {initGastos,renderGastos} from './gastos.js';
import {initDesejos,renderDesejos} from './desejos.js';
import {initResumo,renderResumo,renderSaldo} from './resumo.js';
initTema();initPerfil();
let pronto=false;
const render=()=>{if(!pronto)return;renderSaldo();renderPartida();renderGastos();renderDesejos();renderResumo()};
bus.addEventListener('change',render);
bus.addEventListener('erro',()=>toast('Erro ao sincronizar. Confira login e regras do Firestore.'));
$('#entrar').onclick=()=>entrar().catch(e=>{console.error(e);$('#msg-login').textContent='Não foi possível entrar. Verifique firebase-config.js.'});
$('#sair').onclick=sair;
onUser(u=>{
  $('#login').hidden=!!u;$('#app').hidden=!u;$('#sair').hidden=!u;
  if(!u)return;
  if(!pronto){initNav();initPartida();initGastos();initDesejos();initResumo();pronto=true}
  startWatch();render();
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('service-worker.js').catch(console.error);
