// S.O.S. — code-managed templates. No recipient or secret is stored here.
// All links are canonical, static destinations; no caller-provided HTML or URLs.
export const SITE = 'https://superherosonstandby.com';
export const FROM = 'S.O.S. — Superheros On Standby <info@sosatl.com>';
export const REPLY_TO = 'superherosonstandby@gmail.com';
const T = (subject, title, body, path, cta, kind = 'transactional') =>
  Object.freeze({subject,title,body,path,cta,kind});
export const templates = Object.freeze({
  get_download:T('Your S.O.S. app link','Keep S.O.S. on standby','Here is the app link you requested. Open it on your phone and follow the instructions for your device.','/download/','Get the app'),
  get_civilian:T('Your link to register as a Civilian','Register before you need us','Open S.O.S. and create your Civilian account when you are ready. You can request roadside assistance for towing, lockouts, fuel, tires or battery jumps. Availability varies.','/app/','Open S.O.S.'),
  get_superhero:T('Your S.O.S. Superhero application link','Become a Superhero','You requested the application link. Complete the application and submit your documents through the secure application portal. Application is not approval or dispatch eligibility.','/hero/apply/','Start application'),
  get_team:T('Your S.O.S. team inquiry link','Explore opportunities with S.O.S.','Thank you for your interest. Visit our connection page to submit your inquiry. This email is not an employment offer.','/connect/','Connect with S.O.S.'),
  get_partner:T('Your S.O.S. partnership inquiry link','Partner with S.O.S.','You requested partnership information. Use the connection page to tell us about your organization and the type of partnership you are interested in.','/connect/','Send a partnership inquiry'),
  civilian_welcome:T('Welcome to S.O.S.','You are on standby','Your S.O.S. Civilian account is ready to access. Add your vehicle information and explore your roadside assistance options.','/app/','Open your account'),
  hero_welcome:T('Welcome to your S.O.S. Superhero account','Start your origin story','Your Superhero account is available. Continue your application, verification and onboarding in the secure portal. Account creation alone does not establish approval.','/hero/apply/','Continue onboarding'),
  application_received:T('S.O.S. application received','Your application is on file','We received your application. Open your secure portal to review your status and next steps. Submission is not approval.','/hero/apply/','View application'),
  application_documents:T('Complete your S.O.S. application','Documents needed','Your application requires additional documentation. Sign in to your secure application portal to see exactly what is needed. Never reply with identity documents.','/hero/apply/','Review requirements'),
  application_review:T('S.O.S. application update','Application in review','Your application status has changed to review. Watch your secure portal for changes and further instructions.','/hero/apply/','View status'),
  application_approved:T('Your S.O.S. application status has changed','Application approved','Your application is marked approved. Complete any remaining activation and verification requirements before going on duty. Approval is not a guarantee of assignments or earnings.','/hero/apply/','Review activation'),
  application_conditional:T('Your S.O.S. application has an update','Conditional approval','Your application has been conditionally approved. Review the remaining requirements in your secure portal; dispatch access is not guaranteed.','/hero/apply/','Review requirements'),
  application_waitlisted:T('S.O.S. application status update','Application waitlisted','Your application is currently waitlisted. Sign in for current information and any next steps.','/hero/apply/','View status'),
  application_closed:T('S.O.S. application status update','Your application has changed','Sign in to the secure application portal for the current decision and next steps. For your privacy, details are not included in email.','/hero/apply/','View application'),
  mission_requested:T('S.O.S. service request received','We received your request','Your service request has been recorded. Open S.O.S. for the latest availability and status. A request does not guarantee assignment or arrival.','/app/','View request'),
  mission_assigned:T('S.O.S. mission update','A Superhero has been assigned','Your mission status changed to assigned. Use the app for current dispatch information; this email is not a real-time ETA.','/app/','Track your mission'),
  mission_complete:T('Your S.O.S. mission was completed','Service marked complete','Your mission status is marked complete. Review the service and any payment details in your account. Contact support in the app if something is not right.','/app/','Review mission'),
  mission_canceled:T('S.O.S. mission cancellation','Your mission status changed','Your mission is marked canceled. Open your account to review details and any applicable settlement. If you still need assistance, use S.O.S. to request service.','/app/','View mission'),
  mission_offer:T('A S.O.S. mission offer is available','Mission offer','Open the Superhero app to check current availability and decide whether to respond. Offers may expire; a message is not a guarantee of work.','/hero/','Open Superhero portal'),
  hero_mission_complete:T('S.O.S. mission marked complete','Mission recorded','Your mission was marked complete. Open the Superhero portal for service details and payment status. This does not confirm payout.','/hero/','Review your mission'),
  payment_captured:T('Your S.O.S. payment update','Payment captured','Your mission payment has been captured. Sign in to review the actual amount and available payment records.','/app/','View payment details'),
  payment_failed:T('Your S.O.S. payment needs attention','Check your payment','The payment status has changed. Sign in to review the details and next step. Never send card information by email.','/app/','Review payment'),
  refund_update:T('Your S.O.S. refund update','Refund status updated','A refund status has been recorded. Sign in to check the amount and status; your bank or payment provider controls when it appears.','/app/','View refund details'),
  payout_update:T('Your S.O.S. payout status update','Payout released','Your mission settlement was marked released to the Superhero. Review the official payout details in your portal. Actual bank settlement timing may vary.','/hero/','View earnings'),
  membership_update:T('Your S.O.S. membership update','Membership status changed','Your membership status has changed. Open your account to review plan, status and payment information.','/app/','View membership'),
  support_received:T('S.O.S. support request received','Your support request is on record','We received your support request. Sign in for updates or use the support page. For an immediate emergency, call 911.','/support/','View support'),
  support_resolved:T('Your S.O.S. support status update','Support request updated','Your support request status is marked resolved. If your issue persists, contact support from your account.','/support/','View support'),
  // These drafts require explicit consent, central suppression, campaign approval and a separate marketing route.
  registration_reminder:T('Finish your S.O.S. registration','Complete your registration','If you still want to complete your registration, open S.O.S. and continue.','/app/','Continue registration','marketing'),
  vehicle_reminder:T('Add your vehicle to S.O.S.','Complete your vehicle profile','Adding your vehicle can help you prepare before requesting assistance.','/app/','Open profile','marketing'),
  rating_reminder:T('Tell us about your S.O.S. experience','How was your service?','If you would like to leave feedback, review your completed mission in the app.','/app/','Rate your service','marketing'),
  civilian_reactivation:T('Keep S.O.S. on standby','Ready when you need roadside help','Open S.O.S. to review your account and current roadside service options.','/app/','Open S.O.S.','marketing'),
  hero_onboarding_reminder:T('Continue your S.O.S. Superhero onboarding','Finish your origin story','If you want to continue, open your secure portal for your outstanding steps.','/hero/apply/','Continue onboarding','marketing'),
  hero_reactivation:T('Your S.O.S. Superhero availability','Review your availability','If you want to accept offers when eligible, sign in to review your availability and verification status.','/hero/','Open Superhero portal','marketing'),
  document_expiry:T('S.O.S. verification reminder','Review your documents','A verification requirement may need renewal. Sign in and check your current document status; never attach documents to a reply.','/hero/apply/','Review requirements'),
  referral_confirmation:T('Your S.O.S. referral update','Referral recorded','Your referral activity has been recorded. Sign in for current information and applicable terms; rewards are not guaranteed until confirmed.','/app/','View account'),
});
export const intents = Object.freeze({
  download:{template:'get_download',path:'/download/'},
  civilian:{template:'get_civilian',path:'/app/'},
  superhero:{template:'get_superhero',path:'/hero/apply/'},
  team:{template:'get_team',path:'/connect/'},
  partner:{template:'get_partner',path:'/connect/'},
});
export const cleanTag = v => typeof v === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(v) ? v.toLowerCase() : '';
export const validEmail = v => typeof v === 'string' && v.length <= 254 && /^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/.test(v);
export const escapeHtml = v => String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function parseRequest(x){
  if (!x || typeof x !== 'object' || Array.isArray(x) || !Object.hasOwn(intents,x.intent) ||
      x.requested !== true || !validEmail(x.email?.trim()) || x.honey) throw new Error('invalid_request');
  return {email:x.email.trim().toLowerCase(),intent:x.intent,source:cleanTag(x.source)||'direct',
    campaign:cleanTag(x.campaign)||'general',placement:cleanTag(x.placement)||'unspecified',
    marketing_opt_in:x.marketing_opt_in===true};
}
export function renderEmail(key){
  if (!Object.hasOwn(templates,key)) throw new Error('unknown_template');
  const t=templates[key];
  if(t.kind!=='transactional')throw new Error('marketing_route_disabled');
  const url=SITE+t.path;
  const text=[t.title,t.body,t.cta+': '+url,'S.O.S. — Superheros On Standby','649 11th Street NW, Atlanta, GA 30318','S.O.S. is roadside assistance, not an emergency service. In an emergency, call 911.'].join('\n\n');
  const html='<!doctype html><html lang="en"><body style="margin:0;background:#f5f5f5;font:16px Arial,sans-serif;color:#171717"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px"><table role="presentation" width="100%" style="max-width:580px;background:#fff;border:1px solid #dedede"><tr><td style="background:#121212;color:white;padding:24px;font-size:16px;font-weight:bold;border-top:5px solid #e3000b">S.O.S. — SUPERHEROS ON STANDBY</td></tr><tr><td style="padding:30px 24px"><h1 style="font-size:25px;line-height:1.2;margin:0 0 18px">'+escapeHtml(t.title)+'</h1><p style="line-height:1.6">'+escapeHtml(t.body)+'</p><p style="margin:28px 0"><a style="display:inline-block;background:#e3000b;color:#fff;padding:14px 22px;border-radius:4px;text-decoration:none;font-weight:bold" href="'+url+'">'+escapeHtml(t.cta)+'</a></p><p style="font-size:13px;color:#666;word-break:break-all">'+url+'</p></td></tr><tr><td style="padding:20px 24px;background:#f2f2f2;font-size:12px;line-height:1.6;color:#555">S.O.S. — Superheros On Standby<br>649 11th Street NW, Atlanta, GA 30318<br>Not an emergency service. In an emergency, call 911.<br><a href="'+SITE+'/privacy/">Privacy</a></td></tr></table></td></tr></table></body></html>';
  return {subject:t.subject,html,text};
}
export function safeProviderResult(status,body){
  if(status>=200&&status<300&&typeof body?.id==='string'&&/^[A-Za-z0-9-]{8,128}$/.test(body.id)) return {state:'accepted',provider_id:body.id};
  return {state:status===429||status>=500||status===0||(status>=200&&status<300)?'retry':'failed',reason:'provider_http_'+status};
}
export function constantTimeEqual(a,b){
  if(typeof a!=='string'||typeof b!=='string')return false;
  const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b);let d=x.length^y.length;
  for(let i=0;i<Math.max(x.length,y.length);i++)d|=(x[i]??0)^(y[i]??0);
  return d===0;
}

// Provider tags are internal routing rules, not personal data. Only this flow is handled here.
export const EMAIL_FLOW_TAG = 'sos_app_email_v1';
export function isSOSProviderEvent(event) {
  const data=event?.data;
  if (!data || typeof data.from !== 'string' || data.tags?.flow!==EMAIL_FLOW_TAG || data.tags?.brand!=='sos') return false;
  const match=data.from.trim().match(/<([^<>]+)>$/);
  return (match?match[1]:data.from.trim()).toLowerCase()==='info@sosatl.com';
}
export async function boundedRawBody(req,limit=65536) {
  const reader=req.body?.getReader(); if(!reader) throw new Error('missing_body');
  let size=0; const chunks=[];
  try{
    while(true){const item=await reader.read();if(item.done)break;size+=item.value.length;
      if(size>limit){await reader.cancel();throw new Error('body_limit');}chunks.push(item.value);}
  }finally{reader.releaseLock();}
  const body=new Uint8Array(size);let offset=0;for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.length;}
  return new TextDecoder('utf-8',{fatal:true}).decode(body);
}
export async function verifyProviderSignature(secret,id,timestamp,sig,raw,nowSeconds=Date.now()/1000) {
  if(typeof secret!=='string'||!secret.startsWith('whsec_')||!id||id.length>200||!/^\d{1,12}$/.test(timestamp)||Math.abs(nowSeconds-Number(timestamp))>300||typeof sig!=='string'||sig.length>4096)return false;
  try{
    const key=await crypto.subtle.importKey('raw',Uint8Array.from(atob(secret.slice(6)),c=>c.charCodeAt(0)),{name:'HMAC',hash:'SHA-256'},false,['sign']);
    const signed=await crypto.subtle.sign('HMAC',key,new TextEncoder().encode(id+'.'+timestamp+'.'+raw));
    const expected=btoa(String.fromCharCode(...new Uint8Array(signed)));
    return sig.split(' ').some(s=>s.startsWith('v1,')&&constantTimeEqual(s.slice(3),expected));
  }catch{return false;}
}
