import {createClient} from 'npm:@supabase/supabase-js@2.119.2';
import {FROM,REPLY_TO,EMAIL_FLOW_TAG,renderEmail,safeProviderResult,constantTimeEqual} from '../_shared/sos-email.mjs';
const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false,autoRefreshToken:false}});
const response=(status:number,obj:unknown)=>Response.json(obj,{status,headers:{'Cache-Control':'no-store'}});
Deno.serve(async req=>{
  const secret=Deno.env.get('SOS_EMAIL_WORKER_TOKEN');
  if(req.method!=='POST'||!secret||!constantTimeEqual(req.headers.get('authorization')||'','Bearer '+secret))return response(401,{error:'unauthorized'});
  // A secret is not an enable signal. The database switch remains authoritative.
  const apiKey=Deno.env.get('RESEND_API_KEY');
  if(!apiKey)return response(503,{error:'resend_key_unconfigured'});
  const {data:jobs,error}=await db.rpc('sos_email_claim_v1',{p_limit:10});
  if(error)return response(503,{error:'claim_failed'});
  const counts={claimed:jobs?.length||0,accepted:0,retry:0,failed:0,suppressed:0};
  for(const job of jobs||[]){
    let result:{state:string;provider_id?:string;reason?:string};
    // Recheck kill switch and suppression just before the external call.
    const check=await db.rpc('sos_email_job_allowed_v1',{p_id:job.id,p_lease:job.lease_id});
    if(check.error){result={state:'retry',reason:'gate_check_failed'};}
    else if(check.data!==true){result={state:'retry',reason:'gate_closed'};}
    else{
      try{
        const content=renderEmail(job.template_key);
        let res:Response|undefined;
        try{res=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+apiKey,'Content-Type':'application/json','Idempotency-Key':'sos-v1/'+job.id},body:JSON.stringify({from:FROM,to:[job.email],reply_to:REPLY_TO,...content,tags:[{name:'brand',value:'sos'},{name:'flow',value:EMAIL_FLOW_TAG},{name:'template',value:job.template_key}]}),signal:AbortSignal.timeout(15000)});}catch{/* transient; never log payload, recipient or token */}
        if(res){let body={};try{body=await res.json();}catch{}result=safeProviderResult(res.status,body);}
        else result={state:'retry',reason:'transport_error'};
      }catch{result={state:'failed',reason:'template_not_allowed'};}
    }
    const {error:finish}=await db.rpc('sos_email_finish_v1',{p_id:job.id,p_lease:job.lease_id,p_result:result.state,p_provider_id:result.provider_id||null,p_reason:result.reason||null});
    if(finish)return response(503,{error:'receipt_write_failed',counts});
    if(result.state in counts)counts[result.state as keyof typeof counts]++;
    // Back off immediately after provider throttling; unprocessed leases safely expire.
    if(result.reason==='provider_http_429')break;
  }
  return response(200,counts);
});
