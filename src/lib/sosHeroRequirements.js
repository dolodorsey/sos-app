// S.O.S. Hero requirements — what each Hero uploads and signs before review.
// The database enforces the same list (public.sos_hero_application_missing, migration
// 20261203090000). Change both together.
//
// Agreement text is versioned. A signature stores the version and a SHA-256 of the exact
// text shown, so S.O.S. can prove what was signed. Changing any text below means bumping
// AGREEMENT_VERSION (and the version in the migration's required list).
//
// DRAFT FOR ATTORNEY REVIEW: these agreements were written for launch and should be
// reviewed by a Georgia attorney. Re-signing after edits is one bump of the version.

export const AGREEMENT_VERSION = '2026-12-03';

const TRADE = ['tow', 'lockout'];
const EQUIPMENT = { fuel: 'approved gas can(s)', jump: 'jump pack or cables', flat: 'jack, lug wrench and tire tools', lockout: 'vehicle entry tools' };

// Each item: [document_type(s) that satisfy it, title, hint, options]
export function requiredDocs(launch = []) {
  const ids = Array.isArray(launch) ? launch : [];
  const docs = [
    { key: 'drivers_license', types: ['drivers_license'], title: 'Driver license', hint: 'Clear photo of the front of your current license' },
    { key: 'selfie', types: ['selfie', 'other'], title: 'Selfie', hint: 'Face clearly visible, no hat or sunglasses', capture: 'user' },
    { key: 'insurance', types: ['insurance'], title: 'Auto insurance card', hint: 'For the car or truck you drive to jobs. Must be current.' },
  ];
  if (ids.includes('tow')) {
    docs.push(
      { key: 'commercial_insurance', types: ['commercial_insurance'], title: 'Tow truck insurance certificate', hint: 'Commercial auto liability with on-hook towing coverage, in your name or your company’s' },
      { key: 'vehicle_registration', types: ['vehicle_registration'], title: 'Tow truck registration', hint: 'Current registration for the truck you tow with' },
    );
  }
  if (ids.some(id => TRADE.includes(id))) {
    docs.push({ key: 'trade_proof', types: ['business_license', 'certification'], title: 'Proof you already do this work', hint: 'Business card, business license, tow or locksmith certificate, or past invoices' });
  }
  const gear = ids.filter(id => EQUIPMENT[id]).map(id => EQUIPMENT[id]);
  if (gear.length) {
    docs.push({ key: 'equipment_photo', types: ['equipment_photo'], title: 'Photo of your equipment', hint: `Show your ${gear.join(', ')}` });
  }
  return docs;
}

export const OPTIONAL_DOCS = [
  ['government_id', 'Other government ID'],
  ['vehicle_photo', 'Vehicle photo'],
  ['business_license', 'Business license'],
  ['certification', 'Certification'],
];

const CONTRACTOR = `S.O.S. HERO INDEPENDENT CONTRACTOR AGREEMENT

This agreement is between Superheros On Standby ("S.O.S.") and you, the service provider ("Hero"). S.O.S. runs an app that connects drivers who need roadside help with independent Heroes nearby.

1. YOU RUN YOUR OWN BUSINESS. You are an independent contractor, not an employee, partner or agent of S.O.S. Nothing in this agreement creates employment. You are not entitled to wages, overtime, benefits, unemployment or workers' compensation from S.O.S.

2. YOU DECIDE WHEN AND WHETHER TO WORK. S.O.S. does not set your hours. You choose when to go on duty and may accept or decline any job offer for any reason. You may work for anyone else at the same time, including other roadside apps and your own customers.

3. HOW YOU DO THE WORK. You decide how to perform each job, using your own skill and judgment, while following the law, the safety rules you sign with this agreement, and the job details the customer gives. S.O.S. does not train you to do roadside work and does not supervise your work.

4. YOUR VEHICLE, TOOLS AND COSTS. You provide and pay for your own vehicle, fuel, phone, data, tools, equipment and supplies, and all costs of running your business.

5. PAYOUTS. For each job you complete, the payout is shown in the app before you accept it. S.O.S. collects payment from the customer and sends your payout by the method you choose in the app (direct deposit or mailed check). S.O.S. may hold or adjust a payout for a job that was not completed, was fraudulent, or is disputed by the customer.

6. TAXES. You are responsible for all of your own taxes. S.O.S. does not withhold taxes from payouts. You will give accurate tax information (a W-9 or the tax details collected during payout setup), and S.O.S. or its payment processor will report your payouts to the IRS on a Form 1099 where required.

7. INSURANCE. You will keep valid auto insurance on any vehicle you drive to jobs, and you understand that a personal auto policy may not cover business use. If you tow, you will keep commercial auto liability insurance with on-hook towing coverage on every tow truck you use. You will upload current proof of insurance and keep it current. You are responsible for any loss your insurance does not cover.

8. LICENSES, PERMITS AND VEHICLE RULES. You will hold every license, permit and registration your work requires, including a valid driver license, current vehicle registration, and, for tow trucks that require one, a USDOT number displayed on the truck. You will follow all traffic, motor carrier and hazardous materials rules that apply to you.

9. VERIFICATION. You authorize S.O.S. to verify your identity, documents and insurance. Background checks are covered by the separate disclosure and authorization you sign. S.O.S. may decline or end your access if you do not meet its safety standards.

10. CUSTOMERS AND THEIR PROPERTY. You will treat customers with respect, never harass or threaten anyone, and never ask a customer to pay you outside the app for a job that came through S.O.S. You are responsible for damage you cause to a customer's vehicle or property.

11. PRIVACY. You will use customer names, phone numbers, locations and vehicle details only to complete the job, and you will not keep, share or sell them.

12. NOT AN EMERGENCY SERVICE. S.O.S. is not 911. If anyone is in danger, you will tell the customer to call 911, and call 911 yourself when needed.

13. RESPONSIBILITY. You will defend and hold S.O.S. harmless from claims, losses and costs that come from your work, your vehicle, your negligence or your breaking this agreement or the law. S.O.S. is not liable for lost profits or indirect damages.

14. ENDING THIS AGREEMENT. You may stop using S.O.S. at any time. S.O.S. may suspend or end your access for safety, fraud, customer complaints, expired documents or breaking this agreement. Sections 6, 10, 11 and 13 continue after it ends.

15. GENERAL. Georgia law governs this agreement. If any part is found unenforceable, the rest still applies. S.O.S. may update this agreement by asking you to sign a new version in the app; you may decline and stop using S.O.S. This is the whole agreement between you and S.O.S. about your work as a Hero.`;

// Standalone background check disclosure: nothing but the disclosure (Fair Credit Reporting Act).
const BG_DISCLOSURE = `DISCLOSURE REGARDING BACKGROUND INVESTIGATION

Superheros On Standby ("S.O.S.") may obtain information about you from a consumer reporting agency for the purpose of deciding whether to approve you as an independent S.O.S. Hero, and, as allowed by law, at any time while you remain an S.O.S. Hero. This information is a "consumer report" (a background check). It may include identity verification, sex offender registry status, criminal records for sex offenses, domestic violence and crimes against children, and your driving record (motor vehicle report).`;

const BG_AUTHORIZATION = `AUTHORIZATION FOR BACKGROUND CHECK

I have read the Disclosure Regarding Background Investigation and "A Summary of Your Rights Under the Fair Credit Reporting Act."

I authorize Superheros On Standby ("S.O.S.") and the consumer reporting agency it uses to obtain a consumer report about me, as described in the disclosure, for the purpose of evaluating me as an independent S.O.S. Hero and, as allowed by law, while I remain an S.O.S. Hero. I authorize courts, registries and motor vehicle agencies to release this information.

I agree that an electronic copy of this authorization is as valid as the original.`;

const ESIGN = `CONSENT TO SIGN AND RECEIVE DOCUMENTS ELECTRONICALLY

I agree to sign my S.O.S. Hero agreements electronically by typing my full name, and to receive agreements, notices and tax forms from S.O.S. electronically in the app or by email. My typed name has the same effect as my handwritten signature.

I can ask for a paper copy of anything I sign by emailing help@superherosonstandby.com. I can withdraw this consent by stopping use of S.O.S. I have a phone or computer that can open and save these documents.`;

const SAFETY_BASE = [
  'S.O.S. is not 911. If anyone is hurt or in danger, I tell the customer to call 911 and call 911 myself when needed.',
  'I park safely, use hazard lights, and stay out of traffic lanes. I stop a job if the scene is unsafe.',
  'I only do work I am trained and equipped to do safely.',
  'I never ask for cash or payment outside the app for an S.O.S. job.',
];
const SAFETY_BY_SERVICE = {
  tow: [
    'Towing: my truck is properly registered and insured with commercial auto liability and on-hook coverage, and displays a USDOT number when required.',
    'Towing: I only tow a vehicle the customer asked me to tow, to the destination they chose. I do not do non-consensual (private property) tows through S.O.S.',
  ],
  lockout: [
    'Lockout: before I open any vehicle, I check the customer’s photo ID against the registration, insurance card or rental agreement. If I can’t verify they own or rent the vehicle, I do not open it and I report it in the app.',
    'Lockout: if the document is locked inside, I check it right after opening and close the vehicle again if it does not match.',
  ],
  fuel: [
    'Fuel: I carry gasoline only in approved gas cans of 8 gallons or less each, closed and secured upright in my vehicle, never in the passenger area.',
    'Fuel: no smoking or open flame near fuel. I pour with the customer’s engine off.',
  ],
  jump: [
    'Jump start: I follow the jump pack or cable instructions, connect in the correct order, and never jump a cracked or leaking battery.',
  ],
  flat: [
    'Flat tire: I use wheel chocks and a proper jack point, never get under a vehicle held only by a jack, and torque the lug nuts before leaving.',
  ],
};

export function safetyText(launch = []) {
  const ids = Array.isArray(launch) ? launch : [];
  const lines = [...SAFETY_BASE, ...ids.flatMap(id => SAFETY_BY_SERVICE[id] || [])];
  return `S.O.S. HERO SAFETY RULES\n\nI agree to follow these rules on every S.O.S. job:\n\n${lines.map((l, i) => `${i + 1}. ${l}`).join('\n')}`;
}

export const FCRA_SUMMARY_URL = 'https://files.consumerfinance.gov/f/documents/bcfp_consumer-rights-summary_2018-09.pdf';

// Order = order shown. The disclosure is shown alone on its own screen (Fair Credit Reporting Act).
export function requiredAgreements(launch = []) {
  return [
    { key: 'esign_consent', title: 'Electronic signature consent', short: 'Sign documents in the app', text: ESIGN },
    { key: 'contractor_agreement', title: 'Independent contractor agreement', short: 'How working with S.O.S. works', text: CONTRACTOR },
    { key: 'background_disclosure', title: 'Background check disclosure', short: 'Read and acknowledge', text: BG_DISCLOSURE, standalone: true, action: 'Acknowledge' },
    { key: 'background_authorization', title: 'Background check authorization', short: 'Your permission to run it', text: BG_AUTHORIZATION, link: { href: FCRA_SUMMARY_URL, label: 'A Summary of Your Rights Under the Fair Credit Reporting Act' } },
    { key: 'safety_rules', title: 'Safety rules', short: 'For the services you picked', text: safetyText(launch) },
  ];
}

export const AGREEMENT_KEYS = ['esign_consent', 'contractor_agreement', 'background_disclosure', 'background_authorization', 'safety_rules'];

// Typed signature must contain the applicant's first and last name.
export function signatureMatches(typed, firstName, lastName) {
  const norm = s => String(s || '').toLowerCase().replace(/[^a-z\s'-]/g, ' ').replace(/\s+/g, ' ').trim();
  const t = norm(typed);
  const f = norm(firstName), l = norm(lastName);
  if (t.length < 3) return false;
  if (!f || !l) return t.split(' ').length >= 2;
  return t.includes(f) && t.includes(l);
}

export async function textHash(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
}
