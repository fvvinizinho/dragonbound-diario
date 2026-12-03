import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {app} from "./db.js";
const auth=getAuth(app);
const EMAIL_PERMITIDO='44ideias@gmail.com';
export const entrar=()=>signInWithPopup(auth,new GoogleAuthProvider());
export const sair=()=>signOut(auth);
export const onUser=cb=>onAuthStateChanged(auth,async user=>{
  if(user&&(user.email!==EMAIL_PERMITIDO||!user.emailVerified)){
    await signOut(auth);
    cb(null,{negado:true});
    return;
  }
  cb(user,{negado:false});
});
