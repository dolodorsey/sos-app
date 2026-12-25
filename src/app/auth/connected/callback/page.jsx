'use client';
import {useEffect,useRef,useState}from'react';
import{connectedClient,finishSession,getCurrent,clearConnected,stagedAuth,stagedSignup,stagedLink,isNative,readReadiness}from'../../../../lib/sos-connected-client';
import{CONTEXT_KEY,validateContext,portalPath,verifySameAccount,callbackUrl}from'../../../../lib/sos-connected-auth.mjs';
export default function ConnectedCallback(){
 const[message,setMessage]=useState('Verifying your connection…');const[back,setBack]=useState('/app/');const ran=useRef(false);
 useEffect(()=>{if(ran.current)return;ran.current=true;(async()=>{try{
 if(!stagedAuth||isNative())throw Error('Connected sign-in is not enabled.');
 callbackUrl(window.location.origin,process.env.NEXT_PUBLIC_SOS_CONNECTED_PREVIEW_ORIGIN);
 const c=validateContext(sessionStorage.getItem(CONTEXT_KEY));sessionStorage.removeItem(CONTEXT_KEY);setBack(c.intent==='link'?`/account/connected/?portal=${c.portal}`:portalPath(c.portal));
 const q=new URLSearchParams(window.location.search);const code=q.get('code');if(q.has('error')||!code)throw Error('The provider declined or cancelled the connection.');
 // Remove transient callback code from the URL before further network activity.
 window.history.replaceState({},'',window.location.pathname);
 if(!(await readReadiness())[c.provider]||(c.intent==='signup'&&!stagedSignup)||(c.intent==='link'&&!stagedLink))throw Error('This connection is no longer enabled.');
 if(c.intent==='link')verifySameAccount(c.userId,getCurrent()?.user);
 const{data,error}=await connectedClient().auth.exchangeCodeForSession(code);if(error||!data?.session)throw Error('Could not verify the provider callback.');
 await finishSession(data.session,c.portal,{expectedUser:c.intent==='link'?c.userId:undefined,signup:c.intent==='signup',provider:c.provider});
 window.location.replace(c.intent==='link'?`/account/connected/?portal=${c.portal}`:portalPath(c.portal));
 }catch(e){clearConnected();window.history.replaceState({},'',window.location.pathname);setMessage(e.message||'Could not verify your connection.')}})()},[]);
 return <main style={{minHeight:'70dvh',padding:24,background:'#07101b',color:'#fff',display:'grid',placeContent:'center',textAlign:'center'}}><h1>Account connection</h1><p role="status">{message}</p><a href={back} style={{color:'#ff6a70'}}>Return to S.O.S.</a></main>
}
