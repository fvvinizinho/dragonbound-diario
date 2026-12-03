import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {initializeFirestore,memoryLocalCache,collection,doc,addDoc,setDoc,deleteDoc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./firebase-config.js";
export const app=initializeApp(firebaseConfig);
const fs=initializeFirestore(app,{localCache:memoryLocalCache()});
export const store={partidas:[],gastos:[],desejos:[],itens:[],regras:{matar:2000,suicidio:5000},atual:null};
export const bus=new EventTarget();
const emit=()=>bus.dispatchEvent(new Event('change'));
const erro=e=>{console.error(e);bus.dispatchEvent(new CustomEvent('erro',{detail:e}))};
let unsubs=[];
export function stopWatch(){
  unsubs.forEach(fn=>{try{fn()}catch{}});unsubs=[];
  store.partidas=[];store.gastos=[];store.desejos=[];store.itens=[];store.atual=null;
  store.regras={matar:2000,suicidio:5000};emit();
}
export function startWatch(){
  if(unsubs.length)return;
  const ord={partidas:(a,b)=>(b.fim||0)-(a.fim||0),gastos:(a,b)=>(b.quando||0)-(a.quando||0),desejos:(a,b)=>(b.criado||0)-(a.criado||0),itens:(a,b)=>(a.nome||'').localeCompare(b.nome||'','pt-BR')};
  for(const c of Object.keys(ord))unsubs.push(onSnapshot(collection(fs,c),s=>{store[c]=s.docs.map(d=>({id:d.id,...d.data()})).sort(ord[c]);emit()},erro));
  unsubs.push(onSnapshot(doc(fs,'estado','atual'),s=>{store.atual=s.data()||null;emit()},erro));
  unsubs.push(onSnapshot(doc(fs,'config','regras'),s=>{if(s.exists())store.regras={...store.regras,...s.data()};emit()},erro));
}
export const add=(c,d)=>addDoc(collection(fs,c),{...d,criado:Date.now()});
export const put=(c,id,d)=>setDoc(doc(fs,c,id),d);
export const del=(c,id)=>deleteDoc(doc(fs,c,id));
export const setAtual=d=>setDoc(doc(fs,'estado','atual'),d);
export const setRegras=d=>setDoc(doc(fs,'config','regras'),d);
