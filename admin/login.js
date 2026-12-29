(() => {
"use strict";
const $=id=>document.getElementById(id);
const form=$("loginForm"), button=$("loginButton"), message=$("loginMessage");
if(sessionStorage.getItem("vv_admin_token")){window.location.replace("./");}
const params=new URLSearchParams(location.search);
if(params.get("expired")) message.textContent="Your session has expired. Please sign in again.";
form.addEventListener("submit",async event=>{
 event.preventDefault(); message.textContent=""; button.disabled=true; button.textContent="Signing in…";
 try{
  const response=await fetch("/api/admin/login",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({username:$("username").value.trim(),password:$("password").value})});
  const data=await response.json().catch(()=>({}));
  if(!response.ok) throw new Error(data.message||"Unable to sign in. Check your credentials.");
  sessionStorage.setItem("vv_admin_token",data.token); sessionStorage.setItem("vv_admin_username",data.admin.username);
  window.location.replace("./");
 }catch(error){message.textContent=error.message; $("password").value=""; $("password").focus();}
 finally{button.disabled=false;button.innerHTML='Sign in <span>→</span>'; }
});
})();
