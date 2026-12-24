"use client";
import { useRef, useState } from "react";

import "./review.css";
const ENTITY="s-o-s";
const ENDPOINT="https://wfkohcwxxsrhcxhepfql.supabase.co/functions/v1/reputation-feedback-v1";
const PUBLIC_KEY=process.env.NEXT_PUBLIC_KHG_BOH_REVIEW_ANON_KEY;
export default function ReviewPage() {
 const [kind,setKind]=useState("firsthand_feedback");
 const [rating,setRating]=useState("");
 const [state,setState]=useState("idle");
 const [message,setMessage]=useState("");
 const started=useRef(Date.now());
 const requestId=useRef(null);
 async function submit(e){
  e.preventDefault();
  if(state==="sending")return;
  if(!PUBLIC_KEY){setState("error");setMessage("Feedback setup is not yet complete. Please try again later.");return;}
  const f=e.currentTarget;const d=new FormData(f);
  requestId.current ||= crypto.randomUUID();
  setState("sending");setMessage("");
  try{
   const response=await fetch(ENDPOINT,{method:"POST",headers:{Authorization:"Bearer "+PUBLIC_KEY,apikey:PUBLIC_KEY,"Content-Type":"application/json"},body:JSON.stringify({entity_key:ENTITY,kind,context:String(d.get("context")||""),message:String(d.get("message")||""),rating:kind==="firsthand_feedback"&&rating?Number(rating):null,adult_confirmed:d.get("adult")==="on",publication_permission:d.get("permission")==="yes",request_id:requestId.current,started_at:started.current,company_website:String(d.get("company_website")||"")})});
   const result=await response.json().catch(()=>null);
   if(!response.ok||result?.ok!==true)throw new Error(result?.error||"We could not save your feedback. Please try again.");
   setState("success");setMessage("Thank you. Your feedback has been received for review.");f.reset();setKind("firsthand_feedback");setRating("");requestId.current=null;started.current=Date.now();
  }catch(error){setState("error");setMessage(error instanceof Error?error.message:"We could not save your feedback. Please try again.");}
 }
 return <main className="review-page"><div className="review-shell"><a className="review-back" href="/">← Back to S.O.S.</a><div className="review-hero"><p className="review-brand">S.O.S. — SUPERHEROS ON STANDBY</p><h1>YOUR EXPERIENCE MATTERS.</h1><p>If S.O.S. helped you on the road, tell us what worked and what we can improve. If you tested the app or want to support the mission, choose the matching option.</p></div><form className="review-form" onSubmit={submit}><h2>Share honest feedback</h2><p>All feedback is reviewed privately first. No rating is required, and your response does not affect service or access.</p><label>What would you like to share?<select value={kind} onChange={e=>{setKind(e.target.value);setRating("");}}><option value="firsthand_feedback">Firsthand roadside or platform experience</option><option value="beta_feedback">App or beta feedback</option><option value="community_support">Community support or suggestions</option></select></label><label>Which service or interaction?<input name="context" minLength={3} maxLength={180} required placeholder="Example: flat tire assistance or app onboarding"/></label>{kind==="firsthand_feedback"&&<label>Optional experience rating<select value={rating} onChange={e=>setRating(e.target.value)}><option value="">Prefer not to rate</option><option value="1">1 — Very poor</option><option value="2">2 — Poor</option><option value="3">3 — Fair</option><option value="4">4 — Good</option><option value="5">5 — Excellent</option></select></label>}<label>Your feedback<textarea name="message" required minLength={12} maxLength={1500} rows={6} placeholder="Tell us in your own words. Please do not include addresses, phone numbers or other sensitive personal information."/></label><label className="review-check"><input type="checkbox" name="adult" required/>I am 18 or older and am sharing my own honest feedback.</label><label className="review-check"><input type="checkbox" name="permission" value="yes"/>You may consider my anonymous words for future marketing, subject to verification. Optional.</label><div className="review-honeypot" aria-hidden="true"><label>Company website<input name="company_website" tabIndex={-1} autoComplete="off"/></label></div><button type="submit" className="review-submit" disabled={state==="sending"||!PUBLIC_KEY}>{state==="sending"?"Sending…":"Submit feedback"}</button>{!PUBLIC_KEY&&<p role="status" className="review-status">Feedback intake is being configured. Submission is not yet available.</p>}{message&&<p role="status" className="review-status">{message}</p>}</form><footer>Honest feedback helps us improve. Submissions are not automatically public reviews or testimonials.</footer></div></main>;
}
