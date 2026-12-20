import React,{useState,useEffect}from'react';
import{sosSocialSignupMetadata}from'../lib/sos-social-tracking.mjs';
import NotNineOneOneGate,{hasAcknowledgedNot911}from'./NotNineOneOneGate';
import PasswordInput from './PasswordInput';
import{requestCustomerMission}from'../lib/sosMissionClient';
import{isLaunchService,launchServiceId,notAvailableMessage,inLaunchMarket,OUT_OF_MARKET_MESSAGE,NOT_AVAILABLE_LABEL,LAUNCH_MARKET}from'../lib/sosLaunch';

// Haptic feedback for native iOS
const tap=async(style='Medium')=>{try{const{Haptics,ImpactStyle}=await import('@capacitor/haptics');await Haptics.impact({style:ImpactStyle[style]||ImpactStyle.Medium});}catch{}};
const tapHeavy=()=>tap('Heavy');
const tapLight=()=>tap('Light');

/* ═══════════════════════════════════════════
   S.O.S — SUPERHEROS ON STANDBY — MOBILE APP
   Atlanta launch: 5 live services, the rest shown as not available yet
   ═══════════════════════════════════════════ */

const SB='https://cxdqkjvtpilvouwtbgdy.supabase.co';
const SK='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN4ZHFranZ0cGlsdm91d3RiZ2R5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzE0OTg4MzgsImV4cCI6MjA4NzA3NDgzOH0.pIOX5kzkY6X-lpQjrGkQN7BWSMQSUFVVIvyZ2RA31-4';
import{isExistingAccount,sendSetPasswordLink,EXISTING_ACCOUNT_MESSAGE}from'../lib/sosAuthEmail';
const getSosUserId=async(authId,token)=>{
  const d=await fetch(`${SB}/rest/v1/sos_users?auth_id=eq.${authId}&select=id,role,first_name,last_name,referral_code`,{headers:{apikey:SK,Authorization:`Bearer ${token}`}}).then(r=>r.json());
  const u=d?.[0];
  if(!u)return null;
  return{...u,full_name:[u.first_name,u.last_name].filter(Boolean).join(' ')||null};
};
const sbAuth=async(ep,body)=>{const r=await fetch(`${SB}/auth/v1/${ep}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:SK,Authorization:`Bearer ${SK}`},body:JSON.stringify(body)});const d=await r.json();if(d.error||d.msg)throw new Error(d.error_description||d.msg||d.error);return d;};
const sbResetPw=async(email)=>{const r=await fetch(`${SB}/auth/v1/recover`,{method:'POST',headers:{'Content-Type':'application/json',apikey:SK},body:JSON.stringify({email})});if(!r.ok)throw new Error('Failed to send reset email');};
// Account deletion (Apple Guideline 5.1.1(v)) — server-side delete-account
// Edge Function purges the user's data + auth account using the service_role key.
const sbDeleteAccount=async(token)=>{if(!token)throw new Error('You are not signed in');const r=await fetch(`${SB}/functions/v1/delete-account`,{method:'POST',headers:{'Content-Type':'application/json',apikey:SK,Authorization:`Bearer ${token}`}});const d=await r.json().catch(()=>({}));if(!r.ok||d.error)throw new Error(d.error||'Delete failed');return d;};
const getSession=()=>{try{const s=JSON.parse(localStorage.getItem('sos_session'));if(s?.expires_at&&Date.now()/1000>s.expires_at)return null;return s;}catch{return null;}};
const api=async(path,token,options={})=>{const r=await fetch(`${SB}${path}`,{...options,headers:{apikey:SK,Authorization:`Bearer ${token}`,'Content-Type':'application/json',...(options.headers||{})}});const d=await r.json().catch(()=>null);if(!r.ok)throw new Error(d?.message||d?.error||'Request failed');return d;};
const getMissions=async(userId,token)=>{try{return await api(`/rest/v1/sos_missions?citizen_id=eq.${userId}&select=id,status,pickup_address,estimated_price,final_price,pricing_status,requested_service_name,request_type,hero_id,created_at,completed_at,sos_payments(payment_status,amount,escrow_status)&order=created_at.desc&limit=20`,token)}catch{return[];}};
const getHeroWorkspace=async(token)=>{const heroes=await api('/rest/v1/sos_heroes?select=*&limit=1',token);const hero=heroes?.[0];if(!hero)return{hero:null,offers:[],missions:[],payments:[]};const [offers,missions,payments]=await Promise.all([api(`/rest/v1/sos_mission_offers?hero_id=eq.${hero.id}&status=eq.pending&select=*&order=offered_at.desc`,token),api(`/rest/v1/sos_missions?hero_id=eq.${hero.id}&select=*&order=created_at.desc&limit=30`,token),api(`/rest/v1/sos_payments?hero_id=eq.${hero.id}&select=mission_id,hero_payout,payment_status,escrow_status,released_at,created_at&order=created_at.desc`,token)]);return{hero,offers:offers||[],missions:missions||[],payments:payments||[]};};
const rpc=(name,body,token)=>api(`/rest/v1/rpc/${name}`,token,{method:'POST',body:JSON.stringify(body)});
const getLocation=async()=>{try{if(navigator.geolocation){return new Promise((res,rej)=>{navigator.geolocation.getCurrentPosition(p=>res({lat:p.coords.latitude,lng:p.coords.longitude,address:`${p.coords.latitude.toFixed(4)}, ${p.coords.longitude.toFixed(4)}`}),()=>res({lat:null,lng:null,address:'GPS Location'}),{timeout:10000});});}return{lat:null,lng:null,address:'GPS Location'};}catch{return{lat:null,lng:null,address:'GPS Location'};}};
const openPaymentUrl=async(url)=>{try{const{Native}=await import('../lib/native');await Native.openUrl(url);}catch{window.open(url,'_blank');}};

/* Error Boundary */
class SOSErrorBoundary extends React.Component{
  constructor(p){super(p);this.state={hasError:false};}
  static getDerivedStateFromError(){return{hasError:true};}
  render(){
    if(this.state.hasError)return React.createElement('div',{style:{minHeight:'100vh',background:'#080c14',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',fontFamily:"'Inter',sans-serif",color:'#fff',padding:24,textAlign:'center'}},
      React.createElement('div',{style:{fontSize:40,marginBottom:16}},'\u26A0\uFE0F'),
      React.createElement('h2',{style:{fontSize:20,fontWeight:700,marginBottom:8}},'Something went wrong'),
      React.createElement('button',{onClick:()=>{this.setState({hasError:false});window.location.reload()},style:{background:'#E3000B',color:'#fff',border:'none',borderRadius:14,padding:'14px 32px',fontSize:16,fontWeight:700,cursor:'pointer'}},'Reload App')
    );
    return this.props.children;
  }
}

const C={bg:'#080c14',card:'#0d1320',card2:'#111827',accent:'#E3000B',accentDk:'#B80009',gold:'#FF5A60',green:'#10B981',red:'#EF4444',text:'#fff',sub:'rgba(255,255,255,.75)',muted:'rgba(255,255,255,.55)',border:'rgba(255,255,255,.12)'};
const ff="'Inter',-apple-system,BlinkMacSystemFont,sans-serif";
const F=(d='row',a='center',j='center',g=0)=>({display:'flex',flexDirection:d,alignItems:a,justifyContent:j,gap:g});

/* ─── 8 Categories, 40 Services (from sos_categories + sos_subcategories) ─── */
const CATS=[
  {id:'er',name:'Emergency Roadside',icon:'\u{1F6A8}',color:'#E3000B',services:[
    {name:'Towing',desc:'Secure tow to destination',price:75,eta:'5-10 min'},
    {name:'Flat Tire Help',desc:'Spare install or patch',price:65,eta:'5-10 min'},
    {name:'Tire Concierge',desc:'Buy, pickup & install',price:85,eta:'10-20 min'},
    {name:'Jump Start',desc:'Battery boost',price:45,eta:'5-10 min'},
    {name:'Battery Replace',desc:'Deliver & install',price:95,eta:'10-20 min'},
    {name:'Fuel Delivery',desc:'Gas, diesel, EV',price:55,eta:'5-10 min'},
    {name:'Lockout',desc:'Non-destructive unlock',price:75,eta:'5-10 min'},
    {name:'Winch Out & Recovery',desc:'Get you unstuck',price:95,eta:'10-20 min'},
  ]},
  {id:'mm',name:'Mobile Maintenance',icon:'\u{1F527}',color:'#14b8a6',services:[
    {name:'Oil Change',desc:'Full synthetic available',price:65,eta:'10-20 min'},
    {name:'Fluids / Top-ups',desc:'Coolant, brake, washer',price:35,eta:'5-10 min'},
    {name:'OBD Scan + Report',desc:'Diagnostic readout',price:40,eta:'5-10 min'},
    {name:'Bulb Replacement',desc:'Headlight, tail, signal',price:30,eta:'5-10 min'},
    {name:'Belt/Hose Swap',desc:'Minor belt & hose',price:85,eta:'20-40 min'},
    {name:'Brake Pads',desc:'On-site where feasible',price:120,eta:'20-40 min'},
  ]},
  {id:'gb',name:'Glass & Body',icon:'\u{1F539}',color:'#3B82F6',services:[
    {name:'Windshield Repair',desc:'Chip & crack repair',price:65,eta:'10-20 min'},
    {name:'Windshield Replace',desc:'Full replacement',price:0,eta:'Scheduled',quote:true},
    {name:'Paintless Dent Repair',desc:'No-paint dent removal',price:0,eta:'Scheduled',quote:true},
    {name:'Scratch Buff',desc:'Minor surface repair',price:75,eta:'10-20 min'},
  ]},
  {id:'cw',name:'Car Wash & Detailing',icon:'\u2728',color:'#8b5cf6',services:[
    {name:'Express Wash',desc:'Quick exterior wash',price:35,eta:'5-10 min'},
    {name:'Interior Detail',desc:'Deep clean interior',price:85,eta:'20-40 min'},
    {name:'Full Detail',desc:'Complete in & out',price:150,eta:'20-40 min'},
    {name:'Ceramic Coating',desc:'Professional coating',price:0,eta:'Scheduled',quote:true},
    {name:'Odor / Sanitization',desc:'Ozone & deep clean',price:65,eta:'10-20 min'},
  ]},
  {id:'ca',name:'Convenience Add-Ons',icon:'\u{1F6D2}',color:'#f59e0b',services:[
    {name:'Errand Assist',desc:'Parts pickup',price:40,eta:'10-20 min'},
    {name:'Accessory Install',desc:'Dash cam, mounts',price:55,eta:'10-20 min'},
    {name:'Safety Kit Delivery',desc:'Flares, first aid',price:35,eta:'5-10 min'},
    {name:'Wiper Blade Install',desc:'Replace worn wipers',price:25,eta:'5-10 min'},
    {name:'Key/Fob Support',desc:'Where legal',price:0,eta:'Scheduled',quote:true},
  ]},
  {id:'fs',name:'Fleet Services',icon:'\u{1F690}',color:'#06b6d4',services:[
    {name:'Fleet Jump/Lockout',desc:'Priority response',price:45,eta:'5-10 min'},
    {name:'Fleet Fuel',desc:'Bulk fuel delivery',price:55,eta:'10-20 min'},
    {name:'Fleet Wash',desc:'Multi-vehicle wash',price:40,eta:'10-20 min'},
    {name:'Fleet Inspections',desc:'Pre-trip compliance',price:60,eta:'10-20 min'},
  ]},
  {id:'ss',name:'Seasonal & Specialty',icon:'\u2744\uFE0F',color:'#f43f5e',services:[
    {name:'Winter Prep',desc:'Fluids, tires, battery',price:85,eta:'20-40 min'},
    {name:'Summer Prep',desc:'AC, coolant, tires',price:75,eta:'20-40 min'},
    {name:'Seasonal Tire Swap',desc:'Winter/summer swap',price:80,eta:'20-40 min'},
    {name:'Storm Cleanup',desc:'Post-storm assistance',price:0,eta:'Scheduled',quote:true},
  ]},
  {id:'pc',name:'Premium Concierge',icon:'\u{1F451}',color:'#D4A853',services:[
    {name:'Valet Fuel + Wash',desc:'Fuel & wash combo',price:75,eta:'10-20 min'},
    {name:'Pickup/Return Mechanic',desc:'We pick up, fix, return',price:0,eta:'Scheduled',quote:true},
    {name:'Tire/Rim Upgrade',desc:'Concierge sourcing',price:0,eta:'Scheduled',quote:true},
    {name:'VIP Roadside Priority',desc:'Top-tier dispatch',price:95,eta:'5-10 min'},
  ]},
];

const QUICK=[
  {name:'Towing',emoji:'\u{1F69B}',price:75,eta:'5-10 min',desc:'Secure tow'},
  {name:'Fuel Delivery',emoji:'\u26FD',price:55,eta:'5-10 min',desc:'Gas or diesel'},
  {name:'Jump Start',emoji:'\u{1F50B}',price:45,eta:'5-10 min',desc:'Battery boost'},
  {name:'Flat Tire Help',emoji:'\u{1F6DE}',price:65,eta:'5-10 min',desc:'Spare install or patch'},
  {name:'Lockout',emoji:'\u{1F511}',price:75,eta:'5-10 min',desc:'Non-destructive unlock'},
];

/* The full not-911 disclaimer is an App Store compliance requirement for NATIVE
   builds only. On the web it was a wall standing in front of the brand, so web
   visitors go straight into the app and the full text lives at /legal. */
const isNativePlatform=()=>{
  try{
    const c=typeof window!=='undefined'&&window.Capacitor;
    return !!(c&&typeof c.isNativePlatform==='function'&&c.isNativePlatform());
  }catch{return false;}
};

export default function SOSAppWrapper(){
  const[gateAcked,setGateAcked]=useState(()=>{
    if(typeof window==='undefined')return true;
    if(!isNativePlatform())return true;     // web — never wall the user
    return hasAcknowledgedNot911();         // native — Apple compliance gate stays
  });
  if(!gateAcked)return React.createElement(NotNineOneOneGate,{onAccept:()=>setGateAcked(true)});
  return React.createElement(SOSErrorBoundary,null,React.createElement(SOSAppInner));
}
function SOSAppInner(){
  const[screen,setScreen]=useState('loading');
  const[authMode,setAuthMode]=useState('signup');
  const[authRole,setAuthRole]=useState('citizen');
  const[email,setEmail]=useState('');const[pw,setPw]=useState('');const[name,setName]=useState('');
  const[err,setErr]=useState('');const[loading,setLoading]=useState(false);
  const[googleReady,setGoogleReady]=useState(false);
  const[session,setSession]=useState(null);const[sosUser,setSosUser]=useState(null);
  const[tab,setTab]=useState('home');
  const[openCat,setOpenCat]=useState(null);
  const[dispatch,setDispatch]=useState(null);// null | {phase,service}
  const[heroOn,setHeroOn]=useState(false);
  const[heroProfile,setHeroProfile]=useState(null);const[heroOffers,setHeroOffers]=useState([]);const[heroMissions,setHeroMissions]=useState([]);const[heroPayments,setHeroPayments]=useState([]);const[heroBusy,setHeroBusy]=useState(false);
  const[heroTab,setHeroTab]=useState('home');
  const[legalView,setLegalView]=useState(null);
  const[isOffline,setIsOffline]=useState(!navigator.onLine);
  useEffect(()=>{const on=()=>setIsOffline(false);const off=()=>setIsOffline(true);window.addEventListener('online',on);window.addEventListener('offline',off);return()=>{window.removeEventListener('online',on);window.removeEventListener('offline',off)}},[]);
  const[missions,setMissions]=useState([]);
  const[forgotMode,setForgotMode]=useState(false);
  const[resetSent,setResetSent]=useState(false);
  useEffect(()=>{
    let active=true;
    fetch(`${SB}/auth/v1/settings`,{headers:{apikey:SK,Accept:'application/json'},cache:'no-store'})
      .then(r=>r.ok?r.json():null)
      .then(d=>{if(active)setGoogleReady(d?.external?.google===true)})
      .catch(()=>{if(active)setGoogleReady(false)});
    return()=>{active=false};
  },[]);
  const refreshHero=async(s=session)=>{if(!s?.access_token)return;try{const w=await getHeroWorkspace(s.access_token);setHeroProfile(w.hero);setHeroOn(!!w.hero?.on_duty);setHeroOffers(w.offers);setHeroMissions(w.missions);setHeroPayments(w.payments);}catch(e){setErr(e.message)}};
  useEffect(()=>{if(screen!=='hero'||!session)return;refreshHero(session);const id=setInterval(()=>refreshHero(session),15000);return()=>clearInterval(id)},[screen,session]);
  useEffect(()=>{if(screen!=='hero'||!session||!heroOn||!heroProfile)return;const beat=async()=>{const loc=await getLocation();if(loc.lat==null||loc.lng==null)return;try{await api(`/rest/v1/sos_heroes?id=eq.${heroProfile.id}`,session.access_token,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({last_lat:loc.lat,last_lng:loc.lng,last_gps_at:new Date().toISOString(),updated_at:new Date().toISOString()})})}catch{}};beat();const id=setInterval(beat,60000);return()=>clearInterval(id)},[screen,session,heroOn,heroProfile?.id]);
  const updateHeroPresence=async(on)=>{if(!heroProfile||heroBusy)return;setHeroBusy(true);try{let loc={lat:null,lng:null};if(on)loc=await getLocation();await api(`/rest/v1/sos_heroes?id=eq.${heroProfile.id}`,session.access_token,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({on_duty:on,last_lat:loc.lat,last_lng:loc.lng,last_gps_at:on?new Date().toISOString():heroProfile.last_gps_at,updated_at:new Date().toISOString()})});setHeroOn(on);await refreshHero();}catch(e){setErr(e.message)}finally{setHeroBusy(false)}};
  const answerOffer=async(offer,accept)=>{setHeroBusy(true);setErr('');try{await rpc(accept?'sos_accept_mission_offer':'sos_decline_mission_offer',accept?{p_offer_id:offer.id}:{p_offer_id:offer.id,p_reason:'Unavailable'},session.access_token);await refreshHero();}catch(e){setErr(e.message)}finally{setHeroBusy(false)}};
  const transitionMission=async(mission,newStatus)=>{setHeroBusy(true);setErr('');try{const loc=await getLocation();await rpc('sos_transition_assigned_mission',{p_mission_id:mission.id,p_new_status:newStatus,p_lat:loc.lat,p_lng:loc.lng,p_note:null},session.access_token);await refreshHero();}catch(e){setErr(e.message)}finally{setHeroBusy(false)}};

  // Restore session
  useEffect(()=>{
    try{
      const s=getSession();
      if(s?.access_token){
        setSession(s);
        getSosUserId(s.user.id,s.access_token).then(u=>{
          if(u){setSosUser(u);setScreen(u.role==='hero'?'hero':'citizen');
            // Load mission history
            getMissions(u.id,s.access_token).then(m=>setMissions(m||[]));
          }
          else setScreen('auth');
        }).catch(()=>setScreen('auth'));
      }else setScreen('auth');
    }catch{setScreen('auth')}
  },[]);

  const doAuth=async()=>{
    if(loading)return;setLoading(true);setErr('');
    try{
      if(authMode==='signup'){
        if(!name.trim()){setErr('Enter your name');setLoading(false);return;}
        const created=await sbAuth('signup',{email,password:pw,data:{full_name:name.trim(),role:authRole,app:'sos',...sosSocialSignupMetadata()}});
        if(isExistingAccount(created)){await sendSetPasswordLink(email,authRole==='hero'?'hero':'app');setErr(EXISTING_ACCOUNT_MESSAGE);setLoading(false);return;}
      }
      const d=await sbAuth('token?grant_type=password',{email,password:pw});
      localStorage.setItem('sos_session',JSON.stringify(d));setSession(d);
      const u=await getSosUserId(d.user.id,d.access_token);setSosUser(u);
      setScreen(u?.role==='hero'?'hero':'citizen');
    }catch(e){
      let m=e.message||'Failed';
      if(m.includes('Invalid login'))m='Wrong email or password';
      if(m.includes('already registered'))m='Already registered \u2014 try Sign In';
      setErr(m);
    }finally{setLoading(false);}
  };

  const signOut=()=>{localStorage.removeItem('sos_session');setSession(null);setSosUser(null);setScreen('auth');setTab('home');setHeroTab('home');};
  const signInWithGoogle=()=>{
    if(loading)return;
    setErr('');
    const destination=authRole==='hero'?'/hero/claim':'/app';
    localStorage.setItem('sos_pending_auth_role',authRole);
    const redirect=`${window.location.origin}${destination}`;
    const target=new URL(`${SB}/auth/v1/authorize`);
    target.searchParams.set('provider','google');
    target.searchParams.set('redirect_to',redirect);
    window.location.assign(target.toString());
  };

  const request=(svc)=>{tapLight();if(!isLaunchService(svc.name)){setDispatch({phase:'error',service:svc,message:notAvailableMessage(svc.name),unavailable:true});return;}setDispatch({phase:'confirm',service:svc});};
  const confirmReq=async()=>{tapHeavy();
    setDispatch(p=>({...p,phase:'finding'}));
    const loc=await getLocation();
    let saved=false;let message='';
    try{
      if(!session||!sosUser)throw new Error('Sign in to request a Hero.');
      if(loc.lat==null)throw new Error('Allow precise location so S.O.S. can dispatch a Hero to you.');
      if(!inLaunchMarket(loc.lat,loc.lng))throw new Error(OUT_OF_MARKET_MESSAGE);
      await requestCustomerMission({token:session.access_token,serviceId:launchServiceId(dispatch.service.name),serviceName:dispatch.service.name,location:loc});
      saved=true;
    }catch(e){message=e?.message||'';}
    // Truthful flow: show "request received" only after the server accepted it.
    setDispatch(p=>({...p,phase:saved?'requested':'error',message}));
  };
  const finishMission=()=>{tap();setDispatch(null);setOpenCat(null);if(session&&sosUser)getMissions(sosUser.id,session.access_token).then(m=>setMissions(m||[]));};
  const authorizeMission=async(mission)=>{setLoading(true);setErr('');try{const d=await api('/functions/v1/create-mission-checkout',session.access_token,{method:'POST',body:JSON.stringify({mission_id:mission.id})});if(d?.covered){window.alert(d.message||'Covered by your S.O.S. reward. Nothing to pay.');window.location.reload();return}if(!d?.checkout_url)throw new Error('Secure checkout is unavailable');await openPaymentUrl(d.checkout_url);}catch(e){setErr(e.message)}finally{setLoading(false)}};
  const rateMission=async(mission)=>{const value=Number(window.prompt('Rate your Hero from 1 to 5'));if(!Number.isInteger(value)||value<1||value>5)return;try{await rpc('sos_rate_completed_mission',{p_mission_id:mission.id,p_rating:value,p_review_text:null,p_tags:[],p_is_public:true},session.access_token);window.alert('Rating submitted. Thank you.');}catch(e){setErr(e.message)}};

  const W={fontFamily:ff,color:C.text,background:C.bg,minHeight:'100vh',position:'relative'};
  const safeTop=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--sat')||'0')||44;

  // ═══ LOADING ═══
  if(screen==='loading')return(<div style={{...W,...F('column','center','center')}}><div style={{fontSize:28,fontWeight:900}}>S.O.S</div><div style={{fontSize:12,color:C.sub,marginTop:8}}>Loading...</div></div>);

  // ═══ AUTH ═══
  if(screen==='auth'){
    const ok=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&pw.length>=8&&(authMode==='signin'||name.trim().length>=2);
    return(
    <div style={{...W,padding:'60px 24px 24px'}}>
      <div style={{textAlign:'center',marginBottom:28}}>
        <div style={{fontWeight:900,fontSize:28,letterSpacing:-1}}>S.O.S</div>
        <div style={{fontSize:12,color:C.accent,fontWeight:700,letterSpacing:2,marginTop:2}}>SUPERHEROS ON STANDBY</div>
      </div>
      {/* Role */}
      <div style={{...F('row','center','center',0),background:C.card2,borderRadius:12,padding:3,marginBottom:16}}>
        {['citizen','hero'].map(r=><button key={r} onClick={()=>setAuthRole(r)} style={{flex:1,padding:'11px',borderRadius:10,border:'none',cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:ff,background:authRole===r?(r==='hero'?C.green:C.accent):'transparent',color:authRole===r?'#fff':C.sub,textTransform:'capitalize'}}>{r==='citizen'?'\u{1F198} Citizen':'\u{1F9B8} Hero'}</button>)}
      </div>
      {/* Mode */}
      <div style={{...F('row','center','center',0),background:C.card2,borderRadius:12,padding:3,marginBottom:20}}>
        {['signup','signin'].map(m=><button key={m} onClick={()=>{setAuthMode(m);setErr('')}} style={{flex:1,padding:'11px',borderRadius:10,border:'none',cursor:'pointer',fontSize:13,fontWeight:700,fontFamily:ff,background:authMode===m?C.card:'transparent',color:authMode===m?C.text:C.sub}}>{m==='signup'?'Sign Up':'Sign In'}</button>)}
      </div>
      {googleReady&&<>
        <button type="button" disabled={loading} onClick={signInWithGoogle} style={{width:'100%',padding:'15px',marginBottom:12,background:'#fff',color:'#111',border:'1px solid rgba(255,255,255,.2)',borderRadius:14,fontSize:14,fontWeight:800,cursor:loading?'not-allowed':'pointer',fontFamily:ff,display:'flex',alignItems:'center',justifyContent:'center',gap:10}}>
          <span aria-hidden="true" style={{fontSize:18,fontWeight:900}}>G</span>
          Continue with Google
        </button>
        <div style={{display:'flex',alignItems:'center',gap:10,margin:'0 0 12px',color:C.muted,fontSize:10,fontWeight:800,letterSpacing:1.2}}>
          <span style={{height:1,flex:1,background:C.border}}/>
          OR USE EMAIL
          <span style={{height:1,flex:1,background:C.border}}/>
        </div>
      </>}
      {authMode==='signup'&&<input value={name} onChange={e=>setName(e.target.value)} placeholder="Full Name" style={{width:'100%',padding:'14px 16px',background:C.card2,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,fontSize:14,outline:'none',boxSizing:'border-box',fontFamily:ff,marginBottom:12}}/>}
      <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email" style={{width:'100%',padding:'14px 16px',background:C.card2,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,fontSize:14,outline:'none',boxSizing:'border-box',fontFamily:ff,marginBottom:12}}/>
      <PasswordInput value={pw} onChange={e=>setPw(e.target.value)} placeholder="Password (8+ chars)" style={{width:'100%',padding:'14px 16px',background:C.card2,border:`1px solid ${C.border}`,borderRadius:12,color:C.text,fontSize:14,outline:'none',boxSizing:'border-box',fontFamily:ff,marginBottom:16}}/>
      {err&&<div style={{padding:'10px 14px',background:'rgba(239,68,68,.12)',border:'1px solid rgba(239,68,68,.3)',borderRadius:12,marginBottom:14,fontSize:13,color:C.red,fontWeight:600}}>{err}</div>}
      <button onClick={doAuth} disabled={!ok||loading} style={{width:'100%',padding:'16px',background:ok&&!loading?`linear-gradient(135deg,${authRole==='hero'?C.green:C.accent},${authRole==='hero'?'#059669':C.accentDk})`:'rgba(255,255,255,.08)',color:ok?'#fff':C.muted,border:'none',borderRadius:14,fontSize:16,fontWeight:700,cursor:ok&&!loading?'pointer':'not-allowed',fontFamily:ff}}>{loading?'\u00B7\u00B7\u00B7':(authMode==='signup'?'Create Account':'Sign In')}</button>
      {authMode==='signin'&&!forgotMode&&<button onClick={()=>{setForgotMode(true);setErr('');setResetSent(false)}} style={{background:'none',border:'none',color:C.muted,fontSize:12,cursor:'pointer',fontFamily:ff,marginTop:12,width:'100%',textAlign:'center'}}>Forgot password?</button>}
      {forgotMode&&!resetSent&&<div style={{marginTop:16,padding:16,background:C.card2,borderRadius:14,border:`1px solid ${C.border}`}}>
        <div style={{fontSize:14,fontWeight:700,marginBottom:8}}>Reset Password</div>
        <div style={{fontSize:12,color:C.sub,marginBottom:12}}>Enter your email to receive a reset link</div>
        <button onClick={async()=>{if(!email)return;setLoading(true);setErr('');try{await sbResetPw(email);setResetSent(true);}catch(e){setErr(e.message);}finally{setLoading(false);}}} style={{width:'100%',padding:'12px',background:C.accent,color:'#fff',border:'none',borderRadius:10,fontSize:14,fontWeight:700,cursor:'pointer',fontFamily:ff}}>{loading?'...':'Send Reset Link'}</button>
      </div>}
      {resetSent&&<div style={{marginTop:16,padding:16,background:`${C.green}15`,borderRadius:14,textAlign:'center'}}>
        <div style={{fontSize:14,fontWeight:700,color:C.green,marginBottom:4}}>{'\u2709\uFE0F'} Check your email</div>
        <div style={{fontSize:12,color:C.sub}}>Reset link sent to {email}</div>
        <button onClick={()=>{setForgotMode(false);setResetSent(false)}} style={{background:'none',border:'none',color:C.accent,fontSize:12,cursor:'pointer',fontFamily:ff,marginTop:8}}>Back to Sign In</button>
      </div>}
    </div>
  );}

  // ═══ DISPATCH OVERLAY ═══
  const DispatchOverlay=()=>{
    if(!dispatch)return null;
    const s=dispatch.service;
    return(
      <div style={{position:'fixed',inset:0,background:'rgba(8,12,20,.97)',zIndex:999,...F('column','center','center'),padding:24}}>
        {dispatch.phase==='confirm'&&(<div style={{background:C.card,borderRadius:20,padding:24,width:'100%',maxWidth:340,textAlign:'center',border:`1px solid ${C.border}`}}>
          <div style={{fontSize:18,fontWeight:800,marginBottom:12}}>Confirm Service</div>
          <div style={{fontSize:16,fontWeight:700,color:C.accent}}>{s.name}</div>
          <div style={{fontSize:13,color:C.sub,margin:'4px 0 16px'}}>{s.desc}</div>
          <div style={{fontSize:32,fontWeight:900,color:C.accent,marginBottom:4}}>{s.quote?'Quote':('$'+s.price)}</div>
          <div style={{fontSize:12,color:C.muted,marginBottom:24}}>ETA: {s.eta}</div>
          <button onClick={confirmReq} style={{width:'100%',padding:'16px',background:`linear-gradient(135deg,${C.accent},${C.accentDk})`,color:'#fff',border:'none',borderRadius:14,fontSize:16,fontWeight:700,cursor:'pointer',fontFamily:ff}}>{'\u{1F198}'} Dispatch Hero</button>
          <button onClick={()=>setDispatch(null)} style={{background:'none',border:'none',color:C.sub,marginTop:14,cursor:'pointer',fontSize:13,fontFamily:ff}}>Cancel</button>
        </div>)}
        {dispatch.phase==='finding'&&(<div style={{textAlign:'center'}}><div style={{width:80,height:80,borderRadius:'50%',border:`3px solid ${C.accent}`,margin:'0 auto 20px',...F('row','center','center'),fontSize:36}}>{'\u{1F9B8}'}</div><div style={{fontSize:20,fontWeight:800}}>Sending Your Request...</div><div style={{fontSize:14,color:C.sub,marginTop:8}}>Logging your request securely</div></div>)}
        {dispatch.phase==='requested'&&(<div style={{background:C.card,borderRadius:20,padding:24,width:'100%',maxWidth:340,textAlign:'center',border:`1px solid ${C.border}`}}>
          <div style={{width:80,height:80,borderRadius:'50%',background:`${C.green}20`,margin:'0 auto 16px',...F('row','center','center'),fontSize:36}}>{'\u2705'}</div>
          <div style={{fontSize:20,fontWeight:800,color:C.green}}>Request Received</div>
          <div style={{fontSize:13,color:C.sub,margin:'8px 0 16px'}}>We've logged your {s.name} request. A verified Hero will be assigned and our team will contact you to confirm. Track it under History.</div>
          <div style={{background:C.card2,borderRadius:12,padding:12,marginBottom:16,...F('row','center','space-between')}}>
            <span style={{fontSize:12,color:C.sub}}>Status</span><span style={{fontSize:12,fontWeight:700,color:C.gold}}>Pending assignment</span>
          </div>
          <button onClick={finishMission} style={{width:'100%',padding:'14px',background:C.green,color:'#fff',border:'none',borderRadius:12,fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:ff}}>Done</button>
        </div>)}
        {dispatch.phase==='error'&&(<div style={{background:C.card,borderRadius:20,padding:24,width:'100%',maxWidth:340,textAlign:'center',border:`1px solid ${C.border}`}}>
          <div style={{width:80,height:80,borderRadius:'50%',background:`${C.red}20`,margin:'0 auto 16px',...F('row','center','center'),fontSize:36}}>{'\u26A0\uFE0F'}</div>
          <div style={{fontSize:20,fontWeight:800,color:dispatch.unavailable?C.text:C.red}}>{dispatch.unavailable?NOT_AVAILABLE_LABEL:"Couldn't Send Request"}</div>
          <div style={{fontSize:13,color:C.sub,margin:'8px 0 16px'}}>{dispatch.message||"We couldn't reach the network. Please check your connection and try again."} For a life-threatening emergency, call 911.</div>
          {!dispatch.unavailable&&<button onClick={()=>setDispatch(p=>({...p,phase:'confirm'}))} style={{width:'100%',padding:'14px',background:C.accent,color:'#fff',border:'none',borderRadius:12,fontSize:15,fontWeight:700,cursor:'pointer',fontFamily:ff}}>Try Again</button>}
          <button onClick={()=>setDispatch(null)} style={{background:'none',border:'none',color:C.sub,marginTop:10,cursor:'pointer',fontSize:13,fontFamily:ff}}>Cancel</button>
        </div>)}
      </div>
    );
  };

  // ═══ CITIZEN APP ═══
  if(screen==='citizen'){
    const NavBar=()=>(
      <div style={{position:'fixed',bottom:0,left:0,right:0,background:C.card,borderTop:`1px solid ${C.border}`,padding:'8px 0 calc(20px + env(safe-area-inset-bottom, 0px))',...F('row','center','space-around'),zIndex:100}}>
        {[{id:'home',icon:'\u{1F3E0}',l:'Home'},{id:'services',icon:'\u{1F527}',l:'Services'},{id:'history',icon:'\u{1F4CB}',l:'History'},{id:'profile',icon:'\u{1F464}',l:'Profile'}].map(n=>(
          <button key={n.id} onClick={()=>{setTab(n.id);setOpenCat(null)}} style={{background:'none',border:'none',cursor:'pointer',fontFamily:ff,...F('column','center','center',2),padding:'4px 8px'}}>
            <span style={{fontSize:20}}>{n.icon}</span>
            <span style={{fontSize:10,fontWeight:600,color:tab===n.id?C.accent:C.muted}}>{n.l}</span>
          </button>
        ))}
      </div>
    );

    return(
      <div style={W}>
        {isOffline&&<div style={{position:'fixed',top:0,left:0,right:0,zIndex:200,background:C.red,color:'#fff',textAlign:'center',padding:'6px',fontSize:11,fontWeight:700,fontFamily:ff}}>No internet connection</div>}
        <DispatchOverlay/>
        <div style={{paddingBottom:80}}>
          {/* ── HOME TAB ── */}
          {tab==='home'&&(<div style={{padding:'20px 20px 0'}}>
            <div style={{...F('row','center','space-between'),marginBottom:20}}>
              <div><div style={{fontWeight:900,fontSize:22}}>S.O.S</div><div style={{fontSize:11,color:C.sub}}>Hi {sosUser?.full_name?.split(' ')[0]||session?.user?.user_metadata?.full_name?.split(' ')[0]||'there'} {'\u{1F44B}'}</div></div>
              <div style={{background:`${C.accent}15`,borderRadius:10,padding:'6px 12px',fontSize:11,fontWeight:700,color:C.accent}}>Live in {LAUNCH_MARKET.short}</div>
            </div>
            {/* SOS Button */}
            <div style={{textAlign:'center',margin:'20px 0 28px'}}>
              <div onClick={()=>{tapHeavy();request(QUICK[0])}} style={{width:110,height:110,borderRadius:'50%',background:`linear-gradient(135deg,${C.accent},${C.accentDk})`,margin:'0 auto 10px',cursor:'pointer',...F('row','center','center'),boxShadow:`0 0 50px ${C.accent}30`,fontSize:30,fontWeight:900,color:'#fff'}}>SOS</div>
              <div style={{fontSize:12,color:C.sub}}>Tap for Emergency Rescue</div>
            </div>
            {/* Quick */}
            <div style={{fontWeight:700,fontSize:15,marginBottom:10}}>Quick Rescue</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:8,marginBottom:24}}>
              {QUICK.map((s,i)=>(<div key={i} onClick={()=>request(s)} style={{background:C.card,borderRadius:14,padding:12,textAlign:'center',cursor:'pointer',border:`1px solid ${C.border}`}}>
                <div style={{fontSize:22,marginBottom:2}}>{s.emoji}</div>
                <div style={{fontWeight:600,fontSize:11}}>{s.name}</div>
                <div style={{fontSize:13,fontWeight:700,color:C.accent,marginTop:3}}>${s.price}</div>
              </div>))}
            </div>
            {/* Categories preview */}
            <div style={{fontWeight:700,fontSize:15,marginBottom:10}}>Browse Services</div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:8}}>
              {CATS.map(c=>(<div key={c.id} onClick={()=>{setTab('services');setOpenCat(c.id)}} style={{background:C.card,borderRadius:14,padding:14,cursor:'pointer',border:`1px solid ${C.border}`,...F('row','center','flex-start',10)}}>
                <div style={{width:36,height:36,borderRadius:10,background:`${c.color}15`,fontSize:18,...F('row','center','center'),flexShrink:0}}>{c.icon}</div>
                <div><div style={{fontWeight:700,fontSize:12}}>{c.name}</div><div style={{fontSize:10,color:C.muted}}>{c.services.filter(x=>isLaunchService(x.name)).length?`${c.services.filter(x=>isLaunchService(x.name)).length} live now`:NOT_AVAILABLE_LABEL}</div></div>
              </div>))}
            </div>
          </div>)}

          {/* ── SERVICES TAB ── */}
          {tab==='services'&&(<div style={{padding:'20px 20px 0'}}>
            <div style={{fontWeight:800,fontSize:20,marginBottom:16}}>All Services</div>
            {CATS.map(cat=>(<div key={cat.id} style={{marginBottom:10}}>
              <div onClick={()=>setOpenCat(openCat===cat.id?null:cat.id)} style={{background:C.card,borderRadius:14,padding:'14px 16px',cursor:'pointer',border:openCat===cat.id?`1px solid ${cat.color}40`:`1px solid ${C.border}`,...F('row','center','space-between')}}>
                <div style={F('row','center','flex-start',10)}>
                  <div style={{width:36,height:36,borderRadius:10,background:`${cat.color}15`,fontSize:18,...F('row','center','center'),flexShrink:0}}>{cat.icon}</div>
                  <div><div style={{fontWeight:700,fontSize:14}}>{cat.name}</div><div style={{fontSize:11,color:C.sub}}>{cat.services.filter(x=>isLaunchService(x.name)).length?`${cat.services.filter(x=>isLaunchService(x.name)).length} live · ${cat.services.length-cat.services.filter(x=>isLaunchService(x.name)).length} coming soon`:NOT_AVAILABLE_LABEL}</div></div>
                </div>
                <span style={{color:C.sub,fontSize:14}}>{openCat===cat.id?'\u25BE':'\u25B8'}</span>
              </div>
              {openCat===cat.id&&(<div style={{background:C.card2,borderRadius:12,marginTop:4,overflow:'hidden'}}>
                {cat.services.map((s,i)=>(<div key={i} onClick={()=>request(s)} aria-disabled={!isLaunchService(s.name)} style={{opacity:isLaunchService(s.name)?1:.45,padding:'12px 16px',borderBottom:i<cat.services.length-1?`1px solid ${C.border}`:'none',cursor:'pointer',...F('row','center','space-between')}}>
                  <div style={{flex:1}}><div style={{fontWeight:600,fontSize:13}}>{s.name}</div><div style={{fontSize:11,color:C.sub}}>{s.desc} {'\u00B7'} {isLaunchService(s.name)?s.eta:NOT_AVAILABLE_LABEL}</div></div>
                  <div style={{fontWeight:700,fontSize:isLaunchService(s.name)?14:10,color:isLaunchService(s.name)?(s.quote?C.gold:C.accent):C.muted,flexShrink:0,marginLeft:8}}>{!isLaunchService(s.name)?'SOON':s.quote?'Quote':('$'+s.price)}</div>
                </div>))}
              </div>)}
            </div>))}
          </div>)}

          {/* ── HISTORY TAB ── */}
          {tab==='history'&&(<div style={{padding:'20px 20px 0'}}>
            <div style={{fontWeight:800,fontSize:20,marginBottom:16}}>Mission History</div>
            {err&&<div style={{padding:10,color:C.red,fontSize:12}}>{err}</div>}
            {missions.length===0?<div style={{background:C.card,borderRadius:16,padding:32,textAlign:'center',border:`1px solid ${C.border}`}}>
              <div style={{fontSize:32,marginBottom:8}}>{'\u{1F4CB}'}</div>
              <div style={{fontWeight:700,fontSize:15}}>No missions yet</div>
              <div style={{fontSize:13,color:C.sub,marginTop:4}}>Your completed rescues will appear here</div>
            </div>:missions.map((m,i)=>(
              <div key={m.id} style={{background:C.card,borderRadius:14,padding:14,marginBottom:8,border:`1px solid ${C.border}`}}>
                <div style={{...F('row','center','space-between'),marginBottom:4}}>
                  <div style={{fontWeight:700,fontSize:14}}>{m.pickup_address||'Service Request'}</div>
                  <div style={{fontSize:11,fontWeight:600,color:m.status==='completed'?C.green:m.status==='requested'?C.accent:C.gold,background:m.status==='completed'?`${C.green}15`:m.status==='requested'?`${C.accent}15`:`${C.gold}15`,padding:'2px 8px',borderRadius:6}}>{m.status}</div>
                </div>
                <div style={{...F('row','center','space-between')}}>
                  <div style={{fontSize:12,color:C.sub}}>{new Date(m.created_at).toLocaleDateString()} {'\u00B7'} {m.request_type}</div>
                  <div style={{fontSize:13,fontWeight:700,color:C.accent}}>{m.estimated_price>0?('$'+m.estimated_price):'Quote'}</div>
                </div>
                {m.hero_id&&m.pricing_status==='confirmed'&&!m.sos_payments?.length&&<button disabled={loading} onClick={()=>authorizeMission(m)} style={{width:'100%',marginTop:12,padding:'12px',background:C.accent,color:'#fff',border:0,borderRadius:10,fontSize:12,fontWeight:700,cursor:'pointer',fontFamily:ff}}>Authorize ${Number(m.final_price).toFixed(2)} securely</button>}
                {m.sos_payments?.[0]&&<div style={{fontSize:11,color:C.sub,marginTop:10}}>Payment: {m.sos_payments[0].payment_status.replaceAll('_',' ')}</div>}
                {m.status==='completed'&&<button onClick={()=>rateMission(m)} style={{width:'100%',marginTop:10,padding:'11px',background:C.card2,color:C.gold,border:`1px solid ${C.border}`,borderRadius:10,fontWeight:700}}>Rate your Hero</button>}
              </div>
            ))}
          </div>)}

          {/* ── PROFILE TAB ── */}
          {tab==='profile'&&(<div style={{padding:'20px 20px 0'}}>
            <div style={{fontWeight:800,fontSize:20,marginBottom:16}}>Profile</div>
            <div style={{background:C.card,borderRadius:16,padding:20,border:`1px solid ${C.border}`,textAlign:'center',marginBottom:12}}>
              <div style={{width:64,height:64,borderRadius:'50%',background:`${C.accent}15`,margin:'0 auto 10px',...F('row','center','center'),fontSize:28}}>{'\u{1F464}'}</div>
              <div style={{fontWeight:700,fontSize:16}}>{sosUser?.full_name||session?.user?.user_metadata?.full_name||'Citizen'}</div>
              <div style={{fontSize:13,color:C.sub,marginTop:2}}>{session?.user?.email}</div>
              <div style={{fontSize:11,color:C.accent,fontWeight:600,marginTop:4}}>Pay per service</div>
            </div>
            {[{l:'Payment Methods',icon:'\u{1F4B3}'},{l:'Safety Settings',icon:'\u{1F512}'},{l:'Notifications',icon:'\u{1F514}'},{l:'Help & Support',icon:'\u2753'}].map((item,i)=>(
              <div key={i} style={{background:C.card,borderRadius:12,padding:'14px 16px',marginBottom:6,border:`1px solid ${C.border}`,...F('row','center','space-between'),cursor:'pointer'}}>
                <div style={F('row','center','flex-start',10)}><span style={{fontSize:18}}>{item.icon}</span><span style={{fontSize:14,fontWeight:600}}>{item.l}</span></div>
                <span style={{color:C.muted}}>{'\u25B8'}</span>
              </div>
            ))}
            <div style={{display:'flex',justifyContent:'center',gap:16,marginTop:12}}>
              <button onClick={()=>setLegalView('terms')} style={{background:'none',border:'none',color:C.muted,fontSize:11,cursor:'pointer',fontFamily:ff,textDecoration:'underline'}}>Terms of Service</button>
              <button onClick={()=>setLegalView('privacy')} style={{background:'none',border:'none',color:C.muted,fontSize:11,cursor:'pointer',fontFamily:ff,textDecoration:'underline'}}>Privacy Policy</button>
            </div>
            <button onClick={signOut} style={{width:'100%',padding:'14px',background:'transparent',border:`1px solid ${C.red}30`,color:C.red,borderRadius:12,fontSize:14,fontWeight:600,cursor:'pointer',fontFamily:ff,marginTop:8}}>Sign Out</button>
            <button onClick={async()=>{if(!window.confirm('Delete your SOS account? This permanently removes your profile and history and cannot be undone.'))return;try{await sbDeleteAccount(session?.access_token);window.alert('Your account has been permanently deleted.');signOut();}catch(e){window.alert('Could not delete your account: '+(e?.message||'please try again.'));}}} style={{width:'100%',padding:'12px',background:'none',border:'none',color:C.muted,fontSize:12,cursor:'pointer',fontFamily:ff,marginTop:4,textDecoration:'underline'}}>Delete Account</button>
          </div>)}
        </div>
        <NavBar/>
      </div>
    );
  }

  // ═══ HERO APP ═══
  if(screen==='hero'){
    const released=heroPayments.filter(p=>p.payment_status==='released').reduce((n,p)=>n+Number(p.hero_payout||0),0);
    const pending=heroPayments.filter(p=>['authorized','captured','transfer_pending'].includes(p.payment_status)).reduce((n,p)=>n+Number(p.hero_payout||0),0);
    const nextStatus={assigned:'en_route',en_route:'on_site',on_site:'working',working:'completed'};
    const nextLabel={en_route:'Start route',on_site:'Mark arrived',working:'Start work',completed:'Complete mission'};
    const HeroNav=()=>(
      <div style={{position:'fixed',bottom:0,left:0,right:0,background:C.card,borderTop:`1px solid ${C.border}`,padding:'8px 0 calc(20px + env(safe-area-inset-bottom, 0px))',...F('row','center','space-around'),zIndex:100}}>
        {[{id:'home',icon:'\u{1F3E0}',l:'Home'},{id:'missions',icon:'\u{1F4CB}',l:'Missions'},{id:'earnings',icon:'\u{1F4B0}',l:'Earnings'},{id:'profile',icon:'\u{1F464}',l:'Profile'}].map(n=>(
          <button key={n.id} onClick={()=>setHeroTab(n.id)} style={{background:'none',border:'none',cursor:'pointer',fontFamily:ff,...F('column','center','center',2),padding:'4px 8px'}}>
            <span style={{fontSize:20}}>{n.icon}</span>
            <span style={{fontSize:10,fontWeight:600,color:heroTab===n.id?C.green:C.muted}}>{n.l}</span>
          </button>
        ))}
      </div>
    );
    return(
      <div style={W}>
        <div style={{paddingBottom:80}}>
          {heroTab==='home'&&(<div style={{padding:'20px 20px 0'}}>
            <div style={{...F('row','center','space-between'),marginBottom:20}}>
              <div><div style={{fontWeight:900,fontSize:22,color:C.green}}>{'\u{1F9B8}'} Hero</div><div style={{fontSize:11,color:C.sub}}>{sosUser?.full_name||session?.user?.user_metadata?.full_name||'Hero'}</div></div>
            </div>
            <div style={{background:C.card,borderRadius:16,padding:'16px 20px',marginBottom:16,border:`1px solid ${C.border}`,...F('row','center','space-between')}}>
              <div><div style={{fontWeight:700,fontSize:15}}>On Patrol</div><div style={{fontSize:12,color:heroOn?C.green:C.sub}}>{heroOn?'Accepting missions':'Off duty'}</div></div>
              <button aria-label="Toggle availability" disabled={heroBusy||!heroProfile} onClick={()=>updateHeroPresence(!heroOn)} style={{width:52,height:28,borderRadius:14,background:heroOn?C.green:C.border,cursor:'pointer',padding:2,transition:'all .3s',border:0}}><div style={{width:24,height:24,borderRadius:12,background:'#fff',transform:heroOn?'translateX(24px)':'translateX(0)',transition:'all .3s'}}/></button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:20}}>
              {[{l:'Missions',v:String(heroMissions.filter(m=>m.status==='completed').length),c:C.accent},{l:'Rating',v:Number(heroProfile?.rating||0).toFixed(1),c:C.gold},{l:'Released',v:`$${released.toFixed(2)}`,c:C.green}].map((s,i)=>(<div key={i} style={{background:C.card,borderRadius:14,padding:14,textAlign:'center',border:`1px solid ${C.border}`}}><div style={{fontSize:20,fontWeight:800,color:s.c}}>{s.v}</div><div style={{fontSize:10,color:C.sub}}>{s.l}</div></div>))}
            </div>
            <div style={{background:C.card,borderRadius:16,padding:28,textAlign:'center',border:`1px solid ${C.border}`}}>
              {heroOn?<><div style={{fontSize:32,marginBottom:8}}>{'\u{1F4E1}'}</div><div style={{fontWeight:700,fontSize:15}}>{heroOffers.length?`${heroOffers.length} mission offer${heroOffers.length===1?'':'s'}`:'Available for missions'}</div><div style={{fontSize:12,color:C.sub,marginTop:4}}>Location heartbeat and offer inbox refresh every 15 seconds</div></>
              :<><div style={{fontSize:32,marginBottom:8}}>{'\u{1F634}'}</div><div style={{fontWeight:700,fontSize:15}}>Off Patrol</div><div style={{fontSize:12,color:C.sub,marginTop:4}}>Toggle On Patrol to accept missions</div></>}
            </div>
          </div>)}
          {heroTab==='missions'&&(<div style={{padding:'20px 20px 0'}}><div style={{fontWeight:800,fontSize:20,marginBottom:16}}>Mission inbox</div>{err&&<div style={{color:C.red,fontSize:12,marginBottom:10}}>{err}</div>}{heroOffers.map(o=><div key={o.id} style={{background:C.card,borderRadius:16,padding:18,marginBottom:10,border:`1px solid ${C.green}55`}}><div style={{fontWeight:800}}>New mission offer</div><div style={{fontSize:12,color:C.sub,margin:'6px 0'}}>ETA {o.eta_minutes||'—'} min · ${Number(o.payout_amount||0).toFixed(2)} payout · expires {o.expires_at?new Date(o.expires_at).toLocaleTimeString():'soon'}</div><div style={F('row','center','stretch',8)}><button disabled={heroBusy} onClick={()=>answerOffer(o,true)} style={{flex:1,padding:12,border:0,borderRadius:10,background:C.green,color:'#fff',fontWeight:800}}>Accept</button><button disabled={heroBusy} onClick={()=>answerOffer(o,false)} style={{flex:1,padding:12,border:`1px solid ${C.border}`,borderRadius:10,background:'transparent',color:C.sub}}>Decline</button></div></div>)}{heroMissions.map(m=><div key={m.id} style={{background:C.card,borderRadius:16,padding:18,marginBottom:10,border:`1px solid ${C.border}`}}><div style={{...F('row','center','space-between')}}><b>{m.requested_service_name||'Roadside mission'}</b><span style={{fontSize:11,color:C.gold}}>{m.status.replaceAll('_',' ')}</span></div><div style={{fontSize:12,color:C.sub,margin:'8px 0'}}>{m.pickup_address||'Location shared after assignment'}</div>{nextStatus[m.status]&&<button disabled={heroBusy} onClick={()=>transitionMission(m,nextStatus[m.status])} style={{width:'100%',padding:12,border:0,borderRadius:10,background:C.green,color:'#fff',fontWeight:800}}>{nextLabel[nextStatus[m.status]]}</button>}</div>)}{!heroOffers.length&&!heroMissions.length&&<div style={{color:C.sub,textAlign:'center',padding:30}}>No offers or assigned missions.</div>}</div>)}
          {heroTab==='earnings'&&(<div style={{padding:'20px 20px 0'}}><div style={{fontWeight:800,fontSize:20,marginBottom:16}}>Earnings</div><div style={{background:C.card,borderRadius:16,padding:22,border:`1px solid ${C.border}`}}><div style={{fontSize:12,color:C.sub}}>Released to Stripe Connect</div><div style={{fontWeight:900,fontSize:34,color:C.green}}>${released.toFixed(2)}</div><div style={{fontSize:12,color:C.sub,marginTop:16}}>Captured / awaiting release</div><div style={{fontWeight:800,fontSize:22,color:C.gold}}>${pending.toFixed(2)}</div><div style={{fontSize:11,color:C.muted,marginTop:14}}>{heroProfile?.stripe_connect_id?'Payout account connected':'Payout account is not connected. Contact operations before accepting paid missions.'}</div></div></div>)}
          {heroTab==='profile'&&(<div style={{padding:'20px 20px 0'}}>
            <div style={{fontWeight:800,fontSize:20,marginBottom:16}}>Hero Profile</div>
            <div style={{background:C.card,borderRadius:16,padding:20,border:`1px solid ${C.border}`,textAlign:'center',marginBottom:12}}>
              <div style={{width:64,height:64,borderRadius:'50%',background:`${C.green}15`,margin:'0 auto 10px',...F('row','center','center'),fontSize:28}}>{'\u{1F9B8}'}</div>
              <div style={{fontWeight:700,fontSize:16}}>{sosUser?.full_name||session?.user?.user_metadata?.full_name||'Hero'}</div>
              <div style={{fontSize:13,color:C.sub,marginTop:2}}>{session?.user?.email}</div>
            </div>
            <div style={{display:'flex',justifyContent:'center',gap:16,marginTop:12}}>
              <button onClick={()=>setLegalView('terms')} style={{background:'none',border:'none',color:C.muted,fontSize:11,cursor:'pointer',fontFamily:ff,textDecoration:'underline'}}>Terms of Service</button>
              <button onClick={()=>setLegalView('privacy')} style={{background:'none',border:'none',color:C.muted,fontSize:11,cursor:'pointer',fontFamily:ff,textDecoration:'underline'}}>Privacy Policy</button>
            </div>
            <button onClick={signOut} style={{width:'100%',padding:'14px',background:'transparent',border:`1px solid ${C.red}30`,color:C.red,borderRadius:12,fontSize:14,fontWeight:600,cursor:'pointer',fontFamily:ff,marginTop:8}}>Sign Out</button>
            <button onClick={async()=>{if(!window.confirm('Delete your SOS account? This permanently removes your profile and history and cannot be undone.'))return;try{await sbDeleteAccount(session?.access_token);window.alert('Your account has been permanently deleted.');signOut();}catch(e){window.alert('Could not delete your account: '+(e?.message||'please try again.'));}}} style={{width:'100%',padding:'12px',background:'none',border:'none',color:C.muted,fontSize:12,cursor:'pointer',fontFamily:ff,marginTop:4,textDecoration:'underline'}}>Delete Account</button>
          </div>)}
        </div>
        <HeroNav/>
      </div>
    );
  }
  // ═══ LEGAL MODAL (renders on top of any screen) ═══
  const LegalOverlay=legalView?(
    <div style={{position:'fixed',inset:0,zIndex:999,background:'rgba(8,12,20,0.97)',overflowY:'auto',padding:'50px 16px 40px'}} onClick={()=>setLegalView(null)}>
      <div onClick={e=>e.stopPropagation()} style={{maxWidth:420,margin:'0 auto',background:C.card,borderRadius:20,padding:'20px 16px',border:`1px solid ${C.border}`}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}>
          <div style={{fontWeight:800,fontSize:17}}>{legalView==='terms'?'Terms of Service':'Privacy Policy'}</div>
          <button onClick={()=>setLegalView(null)} style={{background:'none',border:'none',color:C.sub,fontSize:18,cursor:'pointer',fontFamily:ff}}>{'\u2715'}</button>
        </div>
        <div style={{fontSize:11,color:C.sub,lineHeight:1.8,whiteSpace:'pre-wrap'}}>{legalView==='terms'?'TERMS OF SERVICE \u2014 The Kollective Hospitality Group\nLast Updated: April 2, 2026\n\n1. ACCEPTANCE OF TERMS\nBy using any application provided by The Kollective Hospitality Group ("KHG"), including Good Times, SOS, On Call, and Help 911, you agree to these Terms.\n\n2. ELIGIBILITY\nYou must be at least 18 years old.\n\n3. ACCOUNT REGISTRATION\nYou are responsible for maintaining the confidentiality of your credentials.\n\n4. USE OF SERVICES\nSOS provides roadside assistance dispatch connecting citizens with verified Heroes. Services include emergency roadside, mobile maintenance, glass & body, car wash & detailing, convenience add-ons, fleet services, seasonal & specialty, and premium concierge.\n\n5. PAYMENTS\nCertain services require payment. All fees are non-refundable except as required by law. Shield plan subscriptions may be canceled at any time.\n\n6. SERVICE PROVIDER DISCLAIMER\nKHG connects users with independent service providers ("Heroes"). We are not liable for services provided by third parties.\n\n7. INTELLECTUAL PROPERTY\nAll content and technology are owned by KHG.\n\n8. LIMITATION OF LIABILITY\nKHG shall not be liable for indirect, incidental, or consequential damages.\n\n9. GOVERNING LAW\nGoverned by the laws of Georgia, United States.\n\n10. CONTACT\nThe Kollective Hospitality Group\nAtlanta, Georgia\nthedoctordorsey@gmail.com':'PRIVACY POLICY \u2014 The Kollective Hospitality Group\nLast Updated: April 2, 2026\n\n1. INFORMATION WE COLLECT\nAccount info (name, email, phone), location data for dispatch, payment info via third-party processors.\n\n2. HOW WE USE IT\nTo provide services, dispatch Heroes, process payments, improve the app, and comply with legal obligations.\n\n3. SHARING\nWe do not sell your data. We share with Heroes (name, location for dispatch), payment processors, analytics (anonymized), and law enforcement when required.\n\n4. SECURITY\nEncryption in transit, secure database storage, access controls.\n\n5. RETENTION\nData retained while your account is active. Request deletion by contacting us.\n\n6. YOUR RIGHTS\nAccess, correct, or delete your data. Opt out of non-essential communications.\n\n7. CHILDREN\nNot intended for users under 18.\n\n8. CONTACT\nThe Kollective Hospitality Group\nAtlanta, Georgia\nthedoctordorsey@gmail.com'}</div>
      </div>
    </div>
  ):null;

  // Render legal overlay on top of whatever screen is active
  if(legalView)return(<div style={W}>{LegalOverlay}</div>);

  return null;
}
