// Regras de cálculo (sem interface). O jogo já desconta as mortes: não descontar de novo.
const soma=(l,f)=>l.reduce((s,x)=>s+f(x),0);
export const perdas=(ev,r,j)=>soma((ev||[]).filter(e=>e.j===j),e=>e.t==='suicidio'?r.suicidio:r.matar);
export const gastosEntre=(g,j,m,t0,t1)=>soma(g.filter(x=>x.quem===j&&x.moeda===m&&x.quando>=t0&&x.quando<=t1),x=>Number(x.preco)||0);
export function resultado(st,a,j){
  const i=a.ini[j],f=a.fin[j],gG=gastosEntre(st.gastos,j,'Gold',a.inicio,a.fim),gC=gastosEntre(st.gastos,j,'Cash',a.inicio,a.fim),p=perdas(a.eventos,st.regras,j);
  return {gold:f.gold-i.gold+gG+p,gp:f.gp-i.gp,cash:f.cash-i.cash+gC,perdas:p,gastoG:gG,gastoC:gC};
}
export function saldoAtual(st,j){
  const p=st.partidas[0];if(!p)return null;const b=p.fin[j];
  return {gold:b.gold-gastosEntre(st.gastos,j,'Gold',p.fim+1,Infinity),gp:b.gp,cash:b.cash-gastosEntre(st.gastos,j,'Cash',p.fim+1,Infinity)};
}
