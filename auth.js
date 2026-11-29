import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {app} from "./db.js";
const auth=getAuth(app);
export const entrar=()=>signInWithPopup(auth,new GoogleAuthProvider());
export const sair=()=>signOut(auth);
export const onUser=cb=>onAuthStateChanged(auth,cb);
