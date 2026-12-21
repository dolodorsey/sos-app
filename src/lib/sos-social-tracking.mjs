const SESSION_KEY='sos-social-source:v2';
const TTL=24*60*60*1000;
const VALID=/^(?:s-o-s-[0-9a-f]{16}|sos-email-(?:download|civilian|superhero|team|partner)-(?:instagram_bio|instagram_story|qr|website)-(?:superheros_onstandby|atlsuperheros|sos_atl|parking_flyer|vehicle_sticker|station_network|street_team|main_site))$/;
export function signupSourceMetadata(search,raw,now=Date.now()){
  const incoming=new URLSearchParams(search||'').get('khg_track');
  if(incoming!==null)return VALID.test(incoming)?{sos_social_tracking_code:incoming}:{};
  try{
    const item=JSON.parse(raw||'null');
    if(item&&VALID.test(item.code)&&Number.isFinite(item.at)&&item.at<=now&&now-item.at<=TTL)return {sos_social_tracking_code:item.code};
  }catch{}
  return {};
}
export function captureSosSocialSource(){
  try{
    const incoming=new URLSearchParams(window.location.search).get('khg_track');
    if(incoming===null)return;
    if(VALID.test(incoming))window.sessionStorage.setItem(SESSION_KEY,JSON.stringify({code:incoming,at:Date.now()}));
    else window.sessionStorage.removeItem(SESSION_KEY);
  }catch{}
}
export function sosSocialSignupMetadata(){
  try{return signupSourceMetadata(window.location.search,window.sessionStorage.getItem(SESSION_KEY));}catch{return {};}
}
