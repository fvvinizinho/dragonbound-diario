import {$,$$,esc} from './ui.js';
const KEY='dragonbound-diario-tutorial-v1';
const guides=[
{id:'partida',selector:'#aba-partida',title:'Guia rápido da partida',body:'Comece a sessão, registre os saldos dos dois jogadores e encerre quando terminar. Fixe os saldos inicial e final depois de preenchê-los: isso bloqueia a edição acidental. O rascunho é salvo neste aparelho e sincronizado quando a conexão permite.'},
{id:'desejos',selector:'#aba-desejos',title:'Desejos e compras',body:'Use Editar para corrigir nome, preço, jogador ou status. Comprei registra a compra e vincula o gasto ao desejo para evitar lançamentos duplicados.'},
{id:'itens',selector:'#aba-itens',title:'Biblioteca de itens',body:'Pesquise pelo nome do item no jogo e use os filtros para encontrar peças da coleção. Confira jogador e duração antes de marcar como adquirido.'},
{id:'resumo',selector:'#aba-resumo',title:'Resumo e backups',body:'Filtre o período para consultar partidas e exporte um backup JSON regularmente. Guarde uma cópia fora do site para recuperação.'},
{id:'sobre',selector:'#aba-sobre',title:'Configurações e regras',body:'As regras definem os valores contabilizados em abates de aliados e suicídios. Alterações são compartilhadas entre Vini e RD.'}
];
export function initTutoriais(){
 let dismissed=false;try{dismissed=localStorage.getItem(KEY)==='1'}catch{}
 if(!dismissed){const welcome=document.createElement('section');welcome.className='tutorial-welcome';welcome.innerHTML='<h3>Guia rápido do diário</h3><p>As seções têm dicas curtas. Na Partida, os saldos inicial e final ficam lado a lado e podem ser fixados.</p><button type="button" class="sec guide-dismiss">Entendi, ocultar</button>';const app=$('#app');app.insertBefore(welcome,app.querySelector('#saldo'));welcome.querySelector('button').onclick=()=>{try{localStorage.setItem(KEY,'1')}catch{}welcome.remove()}}
 for(const g of guides){const host=$(g.selector);if(!host||host.querySelector('[data-guide="'+g.id+'"]'))continue;const box=document.createElement('details');box.className='guide-card';box.dataset.guide=g.id;box.innerHTML='<summary>'+esc(g.title)+'</summary><p>'+esc(g.body)+'</p>';host.prepend(box)}
 const descriptions=['Ataque: aumenta o dano causado quando seu disparo acerta o adversário.','Defesa: aumenta a resistência aos golpes recebidos.','Vida: representa o HP do seu mobile.','Velocidade / Delay: reduz o tempo de disparo e ajuda a determinar a ordem dos turnos; não é velocidade de movimento.','Delay de item: reduz o atraso ao usar Dual, Dual+ ou Teleport.','Dig: aumenta o tamanho do buraco aberto pelo impacto.'];
 $$('.player-stats').forEach(block=>[...block.querySelectorAll('[data-stat]')].forEach((input,i)=>{const label=input.closest('label');if(!label||label.querySelector('.stat-help'))return;const help=document.createElement('details');help.className='stat-help';help.innerHTML='<summary>ⓘ O que é?</summary><p>'+esc(descriptions[i]||'Atributo do avatar no DragonBound.')+'</p>';label.append(help)}))
}
