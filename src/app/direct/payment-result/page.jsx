'use client';
import {useEffect,useState} from "react";
import "../../../components/sos-direct.css";
export default function DirectPaymentResult(){const [cancelled,setCancelled]=useState(false);useEffect(()=>setCancelled(new URLSearchParams(window.location.search).get("cancelled")==="1"),[]);return <main className="sd-public sos-direct"><section><p>S.O.S. DIRECT</p><h1>{cancelled?"Checkout closed":"Payment submitted"}</h1><p>{cancelled?"Reopen the payment link if it is still valid.":"Your Superhero will verify payment with Stripe. Check your receipt for confirmation."}</p><a href="/">Return to S.O.S.</a></section></main>}
