// S.O.S. SUPERHEROS lexicon and Knowledge Hub content.
//
// Single source of truth for /superheros, /wiki and /wiki/[slug]. The same
// records are mirrored into Supabase (public.sos_brand_content) by
// scripts/build-brand-content-seed.mjs so Muse and other operators read the
// exact text that is published.
//
// Content rules (enforced by tests/brand-spelling.test.mjs and
// tests/knowledge-hub-contract.test.mjs):
// - Plural brand term is always SUPERHEROS. Never add an E.
// - No prices, guaranteed response times, coverage promises, provider counts,
//   insurance agreements or partnership claims.
// - Pages are S.O.S.-published brand material, never presented as Wikipedia,
//   Wikimedia, Wiktionary or an independent dictionary.

export const SITE = 'https://superherosonstandby.com';
export const PUBLISHED = '2026-11-11';
export const UPDATED = '2026-12-16';
export const CIVILLIAN_PUBLISHED = '2026-12-16';
export const SOS_PUBLISHED = '2026-12-17';
export const PUBLISHER = 'S.O.S. — Superheros On Standby';

export const CUSTOMER_CTA = { href: '/app/', label: 'Request roadside help' };
export const PROVIDER_CTA = { href: '/hero/apply/', label: 'Join the SUPERHEROS network' };

export const OFFICIAL_DEFINITION =
  'SUPERHEROS are individuals or businesses that provide roadside assistance, mobile automotive services, or general vehicle-related assistance to people in need.';

export const CIVILLIAN_DEFINITION =
  'A CIVILLIAN is an everyday person who requires roadside assistance, mobile automotive services, or general vehicle-related assistance, whether for an unexpected vehicle problem or routine vehicle needs.';

export const SOS_DEFINITION =
  'S.O.S. (also written SOS) is the short name for Superheros On Standby, a roadside assistance and mobile automotive service platform that connects people seeking vehicle assistance (CIVILLIANS) with automotive service providers (SUPERHEROS).';

export const SOS_TERM = {
  name: 'S.O.S.', alternateName: 'SOS', partOfSpeech: 'proper noun; brand initialism',
  expansion: 'Superheros On Standby',
  usage: [
    'The CIVILLIAN opened SOS to request vehicle assistance.',
    'A SUPERHERO is a person or service provider who offers automotive assistance through S.O.S.',
  ],
  usageNotes: [
    'Use S.O.S. — Superheros On Standby on first reference; SOS is an approved short-name variant.',
    'S.O.S. is the platform; CIVILLIAN and SUPERHERO describe the respective roles.',
    'The S.O.S. brand is separate from the established international SOS distress signal and is not a substitute for emergency services.',
  ],
};

export const CIVILLIAN_TERM = {
  name: 'CIVILLIAN', singular: 'CIVILLIAN', plural: 'CIVILLIANS',
  partOfSpeech: 'noun; S.O.S. brand term',
  origin: 'S.O.S. — Superheros On Standby intentionally uses CIVILLIAN to identify the person seeking assistance, in contrast to a SUPERHERO who provides it.',
  usage: [
    'The CIVILLIAN requested roadside assistance after discovering a flat tire.',
    'A nearby SUPERHERO responded to a CIVILLIAN’s service request.',
    'CIVILLIANS may need vehicle assistance for emergency or routine needs.',
  ],
  usageNotes: ['Use CIVILLIAN for one person and CIVILLIANS for more than one.', 'The spelling is intentional in S.O.S. terminology.', 'The term describes the person seeking assistance, not a claim of membership, legal status, or service eligibility.'],
};

export const DISCLOSURE =
  'This page is brand material published by S.O.S. — Superheros On Standby. It is not Wikipedia, is not affiliated with the Wikimedia Foundation, and is not an entry in an independent dictionary.';

export const CORE_SERVICES = [
  { slug: 'towing', name: 'Towing', short: 'Moving a vehicle that cannot be driven safely to a chosen destination.' },
  { slug: 'jump-start', name: 'Jump-starts', short: 'Restarting a vehicle with a weak or discharged battery.' },
  { slug: 'tire-change', name: 'Tire changes', short: 'Replacing a flat tire with the vehicle’s usable spare.' },
  { slug: 'fuel-delivery', name: 'Fuel delivery', short: 'Bringing enough fuel to get an empty vehicle moving again.' },
  { slug: 'lockout-service', name: 'Vehicle lockouts', short: 'Helping a driver regain access when keys are locked inside.' },
];

export const TERM = {
  name: 'SUPERHEROS',
  singular: 'SUPERHERO',
  plural: 'SUPERHEROS',
  partOfSpeech: 'noun (plural); S.O.S. brand term',
  pronunciation: 'SOO-per-heer-ohz',
  ipa: '/ˈsuːpərˌhɪəroʊz/',
  origin:
    'S.O.S. — Superheros On Standby adopts SUPERHEROS as its intentional term for real-world roadside and mobile automotive service providers. It uses SUPERHERO in the singular and a plain S in the plural, distinguishing the branded usage from the general word for fictional characters.',
  usage: [
    'My battery died outside the stadium, so I requested a SUPERHERO through S.O.S.',
    'SUPERHEROS on the S.O.S. platform handle towing, jump-starts, tire changes, fuel delivery and lockouts.',
    'She joined the S.O.S. network and now works as a SUPERHERO in Atlanta.',
  ],
  usageNotes: [
    'Singular: SUPERHERO. Plural: SUPERHEROS — always without an E before the S.',
    'Capitalize the full word when it refers to the S.O.S. network or its providers.',
    'Use it for people and the provider network, not for the company. The company is S.O.S. — Superheros On Standby.',
  ],
};

export const TAGLINES = [
  'THE CITY HAS SUPERHEROS',
  'THEY DON’T FLY. THEY PULL UP.',
  'WHAT IS A SUPERHERO?',
  'EVERY CITY NEEDS SUPERHEROS',
  'STRANDED? CALL A SUPERHERO',
];

// Terms in the S.O.S. lexicon (Schema.org DefinedTermSet on /wiki).
export const LEXICON = [
  { id: 'superheros', name: 'SUPERHEROS', url: '/superheros/', description: OFFICIAL_DEFINITION },
  { id: 'civillian', name: 'CIVILLIAN', url: '/civillian/', description: CIVILLIAN_DEFINITION },
  { id: 'superhero', name: 'SUPERHERO', url: '/wiki/roadside-terminology/#superhero', description: 'One roadside or mobile automotive service provider in S.O.S. terminology. Singular of SUPERHEROS.' },
  { id: 'sos', name: 'S.O.S. / SOS', url: '/sos/', description: SOS_DEFINITION },
  { id: 'mission', name: 'Mission', url: '/wiki/roadside-terminology/#mission', description: 'A single customer request for roadside help, tracked from request to completion in the S.O.S. app.' },
  { id: 'standby', name: 'Standby', url: '/wiki/roadside-terminology/#standby', description: 'The status of a provider who has joined the S.O.S. network but is not yet cleared to accept customer missions.' },
  { id: 'dispatch-ready', name: 'Dispatch-ready', url: '/wiki/roadside-terminology/#dispatch-ready', description: 'The status of a SUPERHERO who has completed required verification and can receive mission offers.' },
  { id: 'acceptance', name: 'Acceptance', url: '/wiki/roadside-terminology/#acceptance', description: 'The moment a qualified SUPERHERO agrees to take a mission. A request is not assigned before acceptance.' },
];

const S = {
  mw: { label: '“superhero” — Merriam-Webster Dictionary (general English word)', url: 'https://www.merriam-webster.com/dictionary/superhero', publisher: 'Merriam-Webster' },
  gdot: { label: 'Highway Emergency Response Operators (HERO) — Georgia Department of Transportation', url: 'https://www.dot.ga.gov/GDOT/Pages/HERO.aspx', publisher: 'Georgia DOT' },
  moveOver: { label: 'O.C.G.A. § 40-6-16 — Georgia “move over” law (Justia)', url: 'https://law.justia.com/codes/georgia/2020/title-40/chapter-6/article-1/section-40-6-16', publisher: 'Justia' },
  fhwa: { label: 'Traffic Incident Management: Move Over and Quick Clearance Laws — FHWA', url: 'https://ops.fhwa.dot.gov/publications/fhwahop09005/move_over.htm', publisher: 'U.S. Federal Highway Administration' },
  nhtsaTires: { label: 'Tires — National Highway Traffic Safety Administration', url: 'https://www.nhtsa.gov/vehicle-safety/tires', publisher: 'NHTSA' },
  brand: { label: 'S.O.S. Brand & Naming Guide', url: `${SITE}/brand/`, publisher: PUBLISHER, owned: true },
  why: { label: 'Why SUPERHEROS Is Spelled This Way', url: `${SITE}/why-superheros/`, publisher: PUBLISHER, owned: true },
  notNine: { label: 'S.O.S. is not a 911 service', url: `${SITE}/legal/`, publisher: PUBLISHER, owned: true },
};

// Knowledge Hub articles. Paragraph strings support [label](/internal/path/) links.
export const ARTICLES = [
  {
    slug: 'superheros',
    title: 'SUPERHEROS',
    category: 'Brand terms',
    metaTitle: 'SUPERHEROS — S.O.S. Knowledge Hub Entry',
    description: 'The S.O.S. Knowledge Hub entry for SUPERHEROS: meaning, brand origin, how the service model works, provider participation and frequently asked questions.',
    summary: 'The S.O.S. brand term for roadside and mobile automotive service providers, and the spelling behind it.',
    lead: OFFICIAL_DEFINITION,
    sections: [
      { id: 'definition', heading: 'Definition', body: [
        OFFICIAL_DEFINITION,
        'The singular is SUPERHERO. The plural is SUPERHEROS, written without an E before the final S. The short dictionary-style definition lives at [/superheros](/superheros/).',
      ]},
      { id: 'origin', heading: 'History and brand origin', body: [
        'S.O.S. stands for Superheros On Standby, a roadside assistance brand of The Kollective Hospitality Group based in Atlanta. The company chose SUPERHEROS as the name for the people who help drivers through its platform and built the company name around it.',
        'The spelling is intentional. The general English word for fictional characters with special powers forms its plural differently. S.O.S. uses its own spelling to mark the word as a brand term for real roadside providers, not comic-book characters. The naming story is told in [Why SUPERHEROS](/why-superheros/).',
        'S.O.S. opened to the public in metro Atlanta on November 11, 2026.',
      ]},
      { id: 'meaning', heading: 'Meaning within the S.O.S. network', body: [
        'In the S.O.S. service model, SUPERHEROS are the providers of automotive assistance, while [CIVILLIANS](/civillian/) are the everyday people seeking help. In the wider terminology, providers may include mobile mechanics, tow operators, automotive locksmiths, battery technicians and tire service providers. The term itself does not establish that every service is currently offered through S.O.S.',
        'The term describes a role on the platform. It does not by itself mean a provider is cleared to work; joining the network, being verified and being dispatch-ready are separate stages described in [Provider network](/wiki/provider-network/).',
      ]},
      { id: 'service-model', heading: 'How the service model works', body: [
        'A driver opens the S.O.S. app, chooses a service and shares a precise location. The request is offered to qualified SUPERHEROS nearby. The request is not assigned until one SUPERHERO accepts it, and the app shows status from live mission data rather than estimates.',
        'At launch S.O.S. offers five core services in metro Atlanta: [towing](/wiki/towing/), [jump-starts](/wiki/jump-start/), [tire changes](/wiki/tire-change/), [fuel delivery](/wiki/fuel-delivery/) and [vehicle lockouts](/wiki/lockout-service/). Other services shown in the app are marked as not available yet. The full flow is described in [How S.O.S. works](/wiki/how-sos-works/).',
      ]},
      { id: 'providers', heading: 'Provider participation', body: [
        'Tow operators, mobile roadside technicians and lockout specialists can apply to become SUPERHEROS at [the provider application](/hero/apply/). An application is not approval, and approval is not the same as being ready for dispatch.',
        'Before a SUPERHERO can accept customer missions, S.O.S. requires license, insurance and background verification steps to be completed and reviewed. See [Safety standards](/wiki/safety-standards/).',
      ]},
      { id: 'disambiguation', heading: 'Not to be confused with', body: [
        'Georgia’s Department of Transportation runs a separate public program called HERO (Highway Emergency Response Operators) that patrols metro Atlanta freeways. S.O.S. and its SUPERHEROS are not affiliated with GDOT or the HERO program.',
        'SUPERHEROS are also unrelated to fictional superhero characters, publishers or franchises.',
      ]},
    ],
    faq: [
      { q: 'Is SUPERHEROS a misspelling?', a: 'No. SUPERHEROS is the deliberate S.O.S. spelling for its roadside assistance providers. It is always written without an E before the final S.' },
      { q: 'What is the singular of SUPERHEROS?', a: 'SUPERHERO. One provider is a SUPERHERO; two or more are SUPERHEROS.' },
      { q: 'What services do SUPERHEROS provide?', a: 'Towing, jump-starts, tire changes, fuel delivery and vehicle lockout help. These are the five core services S.O.S. offers at launch in metro Atlanta.' },
      { q: 'Is S.O.S. an emergency service?', a: 'No. S.O.S. is roadside assistance, not 911. If anyone is hurt or in danger, call 911 first.' },
      { q: 'Are SUPERHEROS part of the GDOT HERO program?', a: 'No. GDOT HERO is a separate state program. S.O.S. is not affiliated with it.' },
      { q: 'How do I become a SUPERHERO?', a: 'Apply through the S.O.S. provider application. Verification must be completed before you can accept customer missions.' },
      { q: 'Is SUPERHEROS a registered trademark?', a: 'S.O.S. uses SUPERHEROS as a brand term. This page is not a statement of registered trademark rights.' },
    ],
    related: ['civillian', 'how-sos-works', 'provider-network', 'roadside-terminology', 'safety-standards'],
    sources: [S.mw, S.gdot, S.brand, S.why],
  },
  {
    slug: 'civillian',
    title: 'CIVILLIAN',
    category: 'Brand terms',
    metaTitle: 'CIVILLIAN — S.O.S. Knowledge Hub Entry',
    description: 'The S.O.S. definition of CIVILLIAN: a person seeking roadside, mobile automotive or general vehicle assistance.',
    summary: 'An everyday person seeking vehicle assistance; the counterpart to a SUPERHERO.',
    lead: CIVILLIAN_DEFINITION,
    published: CIVILLIAN_PUBLISHED,
    sections: [
      { id: 'definition', heading: 'Definition', body: [
        CIVILLIAN_DEFINITION,
        'The plural is CIVILLIANS. See the [official dictionary-style definition](/civillian/).',
      ] },
      { id: 'meaning', heading: 'Meaning and usage', body: [
        'The term covers drivers, vehicle owners, passengers, commercial drivers and people responsible for vehicles who need help. It does not imply helplessness or require a person to have an emergency.',
        'In S.O.S. terminology, the CIVILLIAN seeks assistance and the [SUPERHERO](/superheros/) provides automotive assistance.',
      ] },
      { id: 'assistance', heading: 'Types of automotive assistance', body: [
        'The definition includes roadside tasks such as towing, jump-starts, tire changes, fuel delivery and vehicle lockouts, as well as mobile automotive repairs, diagnostics and maintenance in the broader automotive context.',
        'This broad definition does not mean that all these services are currently available through S.O.S. See [roadside assistance](/wiki/roadside-assistance/) for the platform’s launch service scope.',
      ] },
      { id: 'origin', heading: 'Brand origin', body: [
        CIVILLIAN_TERM.origin,
        'The spelling distinguishes S.O.S. role terminology from the general English word civilian. This is a brand-specific usage, not a claim of independent dictionary recognition.',
      ] },
    ],
    faq: [
      { q: 'Who is a CIVILLIAN?', a: CIVILLIAN_DEFINITION },
      { q: 'Does a CIVILLIAN have to be stranded?', a: 'No. The broad definition includes emergency and routine vehicle needs.' },
      { q: 'What is the difference between a CIVILLIAN and a SUPERHERO?', a: 'A CIVILLIAN seeks vehicle assistance; a SUPERHERO provides it.' },
    ],
    related: ['superheros', 'roadside-assistance', 'how-sos-works', 'roadside-terminology'],
    sources: [{ label: 'S.O.S. official CIVILLIAN definition', url: `${SITE}/civillian/`, publisher: PUBLISHER, owned: true }],
  },
  {
    slug: 'sos',
    title: 'S.O.S. / SOS',
    category: 'Brand terms',
    metaTitle: 'SOS (Superheros On Standby) — S.O.S. Knowledge Hub Entry',
    description: 'What SOS stands for in the S.O.S. automotive assistance brand: its meaning, role terminology, platform model and distinction from the distress signal.',
    summary: 'The name of the automotive assistance platform connecting CIVILLIANS and SUPERHEROS.',
    lead: SOS_DEFINITION,
    published: SOS_PUBLISHED,
    updated: SOS_PUBLISHED,
    sections: [
      { id: 'definition', heading: 'Definition and meaning', body: [
        SOS_DEFINITION,
        'In this context, SOS and S.O.S. refer to the company and platform rather than the person requesting assistance or the service provider. See the [official SOS definition](/sos/).',
      ]},
      { id: 'naming', heading: 'Name and terminology', body: [
        'The initials represent Superheros On Standby. S.O.S. uses the deliberate spelling SUPERHEROS for roadside and mobile automotive service providers, and CIVILLIANS for people who need assistance.',
        'One person requesting help is a [CIVILLIAN](/civillian/). One provider is a SUPERHERO; multiple providers are [SUPERHEROS](/superheros/).',
      ]},
      { id: 'platform', heading: 'Roadside assistance platform', body: [
        'The platform’s service model brings together people seeking automotive assistance and providers. The core roadside service categories are towing, vehicle lockout help, fuel delivery, tire changes and jump-starts.',
        'A request is not assigned until a provider accepts it. Joining the provider network is not the same as verification or dispatch readiness. See [How S.O.S. works](/wiki/how-sos-works/) and [Provider network](/wiki/provider-network/).',
      ]},
      { id: 'distinction', heading: 'Distinction from the SOS distress signal', body: [
        'Outside this brand-specific context, SOS is an established international distress signal. The S.O.S. roadside assistance brand does not replace or redefine that signal.',
        'S.O.S. is not police, fire or medical emergency response. In an emergency in the United States, call 911.',
      ]},
      { id: 'brand', heading: 'Official brand reference', body: [
        'The official site is [Superheros On Standby](/). Read the [company overview](/about-superheros-on-standby/) and [brand guide](/brand/) for the company’s own terminology. This entry is published by S.O.S.; it does not establish independent recognition or trademark rights.',
      ]},
    ],
    faq: [
      { q: 'What does SOS stand for in roadside assistance?', a: 'In the context of this brand, SOS or S.O.S. stands for Superheros On Standby.' },
      { q: 'Who are CIVILLIANS and SUPERHEROS?', a: 'A CIVILLIAN is a person seeking automotive assistance. A SUPERHERO is a roadside or mobile automotive service provider.' },
      { q: 'Does S.O.S. replace the SOS distress signal or 911?', a: 'No. S.O.S. is an automotive assistance brand, distinct from the SOS distress signal and emergency response.' },
    ],
    related: ['civillian', 'superheros', 'roadside-assistance', 'how-sos-works', 'provider-network'],
    sources: [
      { label: 'S.O.S. official brand definition', url: `${SITE}/sos/`, publisher: PUBLISHER, owned: true },
      { label: 'About Superheros On Standby', url: `${SITE}/about-superheros-on-standby/`, publisher: PUBLISHER, owned: true },
      { label: 'Annex IV — International Distress Signals', url: 'https://www.navcen.uscg.gov/annexiv-international-distress-signals', publisher: 'U.S. Coast Guard', owned: false },
      S.notNine,
    ],
  },
  {
    slug: 'roadside-assistance',
    title: 'Roadside assistance',
    category: 'Services',
    metaTitle: 'Roadside Assistance — S.O.S. Knowledge Hub',
    description: 'What roadside assistance covers, the five core services S.O.S. offers in metro Atlanta, and how it differs from emergency response.',
    summary: 'On-the-spot help for drivers whose vehicles cannot continue safely.',
    lead: 'Roadside assistance is help delivered to a driver whose vehicle has stopped working or cannot be driven safely, usually where the vehicle is stranded.',
    sections: [
      { id: 'scope', heading: 'What it covers', body: [
        'Most roadside problems fall into a few groups: the vehicle will not start, a tire has failed, the tank is empty, the keys are locked inside, or the vehicle needs to be moved. S.O.S. organizes its launch services around those groups.',
        'S.O.S. offers [towing](/wiki/towing/), [jump-starts](/wiki/jump-start/), [tire changes](/wiki/tire-change/), [fuel delivery](/wiki/fuel-delivery/) and [lockout service](/wiki/lockout-service/) in metro Atlanta. The providers who perform these services are called [SUPERHEROS](/superheros/).',
      ]},
      { id: 'not-emergency', heading: 'Roadside assistance is not emergency response', body: [
        'Roadside assistance handles vehicle problems. It does not replace police, fire or medical response. If anyone is injured, the vehicle is in a dangerous position in traffic, or there is fire or smoke, call 911 first. See [S.O.S. is not 911](/legal/).',
      ]},
      { id: 'sos', heading: 'How S.O.S. provides it', body: [
        'Drivers request help in the S.O.S. app. Requests go to nearby qualified SUPERHEROS, and a request is assigned only after one of them accepts. Details are in [How S.O.S. works](/wiki/how-sos-works/).',
      ]},
    ],
    related: ['how-sos-works', 'safety-standards', 'roadside-terminology'],
    sources: [S.notNine, S.gdot],
  },
  {
    slug: 'towing',
    title: 'Towing',
    category: 'Services',
    metaTitle: 'Towing — S.O.S. Knowledge Hub',
    description: 'What a roadside tow involves, when a vehicle needs one, and how S.O.S. SUPERHEROS handle towing requests in metro Atlanta.',
    summary: 'Moving a vehicle that cannot be driven safely.',
    lead: 'Towing moves a vehicle that cannot or should not be driven to another location, such as a repair shop or the owner’s home.',
    sections: [
      { id: 'when', heading: 'When a tow is the right call', body: [
        'A tow is usually needed when a problem cannot be fixed where the vehicle sits: a mechanical failure, damage after a collision, a flat with no usable spare, or a vehicle that will not start after a jump.',
      ]},
      { id: 'how', heading: 'How a tow request works on S.O.S.', body: [
        'The driver selects Towing in the S.O.S. app, shares the vehicle’s location and adds details about the vehicle and where it is parked. Those details help the SUPERHERO arrive with the right equipment. The final price is confirmed before the job is charged.',
        'Tow operators who want to take S.O.S. towing missions can apply through [the provider application](/hero/apply/).',
      ]},
      { id: 'safety', heading: 'Safety on the shoulder', body: [
        'Georgia law requires drivers approaching a stopped towing or recovery vehicle showing flashing lights to move over a lane when it is safe, or slow down and be prepared to stop. See [Safety standards](/wiki/safety-standards/).',
      ]},
    ],
    related: ['roadside-assistance', 'provider-categories', 'safety-standards'],
    sources: [S.moveOver, S.fhwa],
  },
  {
    slug: 'jump-start',
    title: 'Jump-start',
    category: 'Services',
    metaTitle: 'Jump-Start Service — S.O.S. Knowledge Hub',
    description: 'What a jump-start is, common signs of a dead battery, and how S.O.S. SUPERHEROS provide jump-start help.',
    summary: 'Restarting a vehicle with a weak or discharged battery.',
    lead: 'A jump-start uses an outside power source, such as a portable jump pack or another vehicle, to start an engine whose battery is too weak to turn it over.',
    sections: [
      { id: 'signs', heading: 'Common signs', body: [
        'Clicking when the key is turned, dim dashboard lights, or no response at all often point to a discharged battery. Lights left on, cold weather and an aging battery are frequent causes.',
      ]},
      { id: 'how', heading: 'How S.O.S. handles it', body: [
        'The driver selects Jump Start in the app and shares a precise location. A SUPERHERO who accepts brings a jump pack or cables and starts the vehicle. If the vehicle still will not start, the driver may need a [tow](/wiki/towing/).',
        'Electric vehicles and some hybrids have specific requirements. Drivers should note an EV in the request details so the SUPERHERO can prepare.',
      ]},
    ],
    related: ['roadside-assistance', 'towing', 'roadside-terminology'],
    sources: [],
  },
  {
    slug: 'tire-change',
    title: 'Tire change',
    category: 'Services',
    metaTitle: 'Flat Tire Change — S.O.S. Knowledge Hub',
    description: 'How roadside tire changes work, what a driver needs, and how S.O.S. SUPERHEROS handle flat tire requests.',
    summary: 'Replacing a flat with the vehicle’s usable spare.',
    lead: 'A roadside tire change removes a flat or damaged tire and installs the vehicle’s spare so the driver can reach a tire shop.',
    sections: [
      { id: 'needs', heading: 'What a tire change needs', body: [
        'A usable spare tire and a safe place to work. Many newer vehicles carry an inflator kit instead of a spare; if there is no usable spare, a [tow](/wiki/towing/) may be needed instead.',
        'Temporary spares are built for short distances at reduced speeds. Follow the limits printed on the spare and have the original tire repaired or replaced.',
      ]},
      { id: 'how', heading: 'How S.O.S. handles it', body: [
        'The driver selects Flat Tire Help, shares a location and notes the vehicle. A SUPERHERO who accepts arrives with tools to remove the wheel and mount the spare.',
      ]},
      { id: 'safety', heading: 'Safety', body: [
        'Changing a tire next to moving traffic is dangerous. If the vehicle is on a narrow shoulder or a highway, move away from the travel lanes when possible and wait in a safe place. NHTSA publishes guidance on tire safety and maintenance.',
      ]},
    ],
    related: ['roadside-assistance', 'safety-standards', 'towing'],
    sources: [S.nhtsaTires],
  },
  {
    slug: 'fuel-delivery',
    title: 'Fuel delivery',
    category: 'Services',
    metaTitle: 'Fuel Delivery — S.O.S. Knowledge Hub',
    description: 'What roadside fuel delivery is and how S.O.S. SUPERHEROS bring fuel to drivers who have run out.',
    summary: 'Bringing enough fuel to get an empty vehicle moving.',
    lead: 'Fuel delivery brings a small amount of fuel to a vehicle that has run out, so the driver can reach a station.',
    sections: [
      { id: 'how', heading: 'How S.O.S. handles it', body: [
        'The driver selects Fuel Delivery, shares a location and notes the vehicle. A SUPERHERO who accepts brings fuel in an approved container. Drivers should confirm the correct fuel type for the vehicle in the request details.',
      ]},
      { id: 'ev', heading: 'Electric vehicles', body: [
        'Fuel delivery applies to gasoline and diesel vehicles. An electric vehicle that has run out of charge generally needs a [tow](/wiki/towing/) to a charger.',
      ]},
    ],
    related: ['roadside-assistance', 'towing'],
    sources: [],
  },
  {
    slug: 'lockout-service',
    title: 'Lockout service',
    category: 'Services',
    metaTitle: 'Vehicle Lockout Service — S.O.S. Knowledge Hub',
    description: 'What vehicle lockout service is and how S.O.S. SUPERHEROS help drivers who are locked out of their vehicles.',
    summary: 'Regaining access when keys are locked inside.',
    lead: 'Lockout service helps a driver get back into a vehicle when the keys are locked inside or the door will not open with the key or fob.',
    sections: [
      { id: 'how', heading: 'How S.O.S. handles it', body: [
        'The driver selects Lockout, shares a location and adds details about the vehicle. A SUPERHERO who accepts uses entry tools designed to open the door without damaging it.',
        'A lockout provider may ask for proof that the driver is entitled to the vehicle before opening it.',
      ]},
      { id: 'urgent', heading: 'When it is an emergency', body: [
        'If a child, a vulnerable adult or a pet is locked inside a vehicle, call 911 immediately. Do not wait for roadside assistance.',
      ]},
    ],
    related: ['roadside-assistance', 'provider-categories', 'safety-standards'],
    sources: [S.notNine],
  },
  {
    slug: 'how-sos-works',
    title: 'How S.O.S. works',
    category: 'Platform',
    metaTitle: 'How S.O.S. Works — S.O.S. Knowledge Hub',
    description: 'How a roadside request moves through S.O.S., from choosing a service to a SUPERHERO accepting the mission and completing the job.',
    summary: 'From request to acceptance to completion.',
    lead: 'S.O.S. connects drivers who need roadside help with nearby SUPERHEROS through a mobile app. Each request is tracked as a mission.',
    sections: [
      { id: 'request', heading: '1. The driver sends a request', body: [
        'The driver signs in, chooses one of the available services and shares a precise location. Optional details about the vehicle and its position help the SUPERHERO prepare.',
      ]},
      { id: 'offer', heading: '2. Nearby SUPERHEROS receive the offer', body: [
        'The request is offered to qualified SUPERHEROS near the driver. Only providers who have completed verification can receive offers.',
      ]},
      { id: 'accept', heading: '3. One SUPERHERO accepts', body: [
        'The mission is assigned when one SUPERHERO accepts it. Until then, the app shows that the request is still being matched. S.O.S. does not show a provider as assigned before acceptance.',
      ]},
      { id: 'complete', heading: '4. Service, price confirmation and payment', body: [
        'The SUPERHERO arrives, assesses the situation and performs the service. The final price is confirmed before the payment is completed in the app.',
      ]},
      { id: 'market', heading: 'Where S.O.S. operates', body: [
        'S.O.S. operates in metro Atlanta at launch. Requests from outside the launch market are not dispatched.',
      ]},
    ],
    related: ['superheros', 'provider-network', 'roadside-terminology'],
    sources: [S.notNine],
  },
  {
    slug: 'provider-network',
    title: 'Provider network',
    category: 'Providers',
    metaTitle: 'The SUPERHEROS Provider Network — S.O.S. Knowledge Hub',
    description: 'How providers join the S.O.S. SUPERHEROS network, and why applying, approval and dispatch readiness are separate stages.',
    summary: 'How providers join, and the stages before dispatch.',
    lead: 'The SUPERHEROS network is the group of roadside providers who work through the S.O.S. platform.',
    sections: [
      { id: 'stages', heading: 'Stages', body: [
        'Applying is the first step. An application is not approval, and approval is not the same as being dispatch-ready. A provider can receive customer mission offers only after required verification is complete.',
      ]},
      { id: 'who', heading: 'Who can join', body: [
        'S.O.S. recruits providers for its five launch services in metro Atlanta. Categories are described in [Provider categories](/wiki/provider-categories/).',
      ]},
      { id: 'apply', heading: 'How to apply', body: [
        'Providers apply through [the S.O.S. provider application](/hero/apply/). The application asks for contact details, the area and services the provider can cover, and availability.',
      ]},
    ],
    related: ['provider-categories', 'safety-standards', 'superheros'],
    sources: [],
  },
  {
    slug: 'provider-categories',
    title: 'Provider categories',
    category: 'Providers',
    metaTitle: 'SUPERHEROS Provider Categories — S.O.S. Knowledge Hub',
    description: 'The kinds of roadside providers who can become S.O.S. SUPERHEROS: tow operators, mobile roadside technicians and lockout specialists.',
    summary: 'Tow operators, mobile technicians and lockout specialists.',
    lead: 'SUPERHEROS are grouped by the services they are equipped and approved to perform.',
    sections: [
      { id: 'tow', heading: 'Tow operators', body: [
        'Operators with a wrecker or flatbed who can move vehicles that cannot be driven. They handle [towing](/wiki/towing/) missions.',
      ]},
      { id: 'mobile', heading: 'Mobile roadside technicians', body: [
        'Providers who travel with equipment such as jump packs, tire tools and approved fuel containers. They handle [jump-starts](/wiki/jump-start/), [tire changes](/wiki/tire-change/) and [fuel delivery](/wiki/fuel-delivery/).',
      ]},
      { id: 'lockout', heading: 'Lockout specialists', body: [
        'Providers trained and equipped to open vehicles without damage. They handle [lockout service](/wiki/lockout-service/).',
      ]},
      { id: 'scope', heading: 'Scope', body: [
        'A provider receives offers only for the services they are approved to perform. Many providers cover more than one category.',
      ]},
    ],
    related: ['provider-network', 'safety-standards'],
    sources: [],
  },
  {
    slug: 'safety-standards',
    title: 'Safety standards',
    category: 'Providers',
    metaTitle: 'Safety Standards — S.O.S. Knowledge Hub',
    description: 'The safety principles behind S.O.S.: verification before dispatch, acceptance before assignment, roadside safety and the 911 boundary.',
    summary: 'Verification, acceptance, roadside safety and the 911 boundary.',
    lead: 'S.O.S. builds its platform around a few safety principles for customers and SUPERHEROS.',
    sections: [
      { id: 'verify', heading: 'Verification before dispatch', body: [
        'Before a SUPERHERO can accept customer missions, S.O.S. requires license, insurance and background verification steps to be completed and reviewed. Providers who have only applied, or who are on standby, do not receive customer offers.',
      ]},
      { id: 'truth', heading: 'Accurate status', body: [
        'A request is not shown as assigned until a SUPERHERO accepts it. Arrival information comes from live mission data, not estimates presented as fact.',
      ]},
      { id: 'roadside', heading: 'Safety at the roadside', body: [
        'Roadside work happens next to traffic. Georgia’s move-over law requires drivers approaching a stopped towing or recovery vehicle with flashing lights to change lanes when it is safe, or to slow down and be prepared to stop. Drivers waiting for help should stay away from travel lanes when they can.',
      ]},
      { id: 'nine', heading: 'Not a 911 service', body: [
        'S.O.S. is roadside assistance. If anyone is injured, in danger, or trapped, call 911 first. See [S.O.S. is not 911](/legal/).',
      ]},
    ],
    related: ['provider-network', 'roadside-assistance', 'how-sos-works'],
    sources: [S.moveOver, S.fhwa, S.notNine],
  },
  {
    slug: 'roadside-terminology',
    title: 'Roadside terminology',
    category: 'Brand terms',
    metaTitle: 'S.O.S. Roadside Terminology Glossary — S.O.S. Knowledge Hub',
    description: 'Glossary of S.O.S. and roadside assistance terms: SUPERHERO, SUPERHEROS, mission, standby, dispatch-ready, acceptance and more.',
    summary: 'Glossary of S.O.S. and roadside terms.',
    lead: 'Terms used across the S.O.S. app, website and provider network.',
    glossary: true,
    sections: [],
    related: ['superheros', 'how-sos-works', 'provider-network'],
    sources: [S.gdot],
  },
];

export const GLOSSARY = [
  ...LEXICON.filter((t) => t.id !== 'superheros'),
  { id: 'superheros-term', name: 'SUPERHEROS', url: '/superheros/', description: OFFICIAL_DEFINITION },
  { id: 'launch-market', name: 'Launch market', url: '/wiki/roadside-terminology/#launch-market', description: 'The area where S.O.S. dispatches missions. At launch this is metro Atlanta.' },
  { id: 'move-over-law', name: 'Move-over law', url: '/wiki/roadside-terminology/#move-over-law', description: 'Georgia law (O.C.G.A. § 40-6-16) requiring drivers to change lanes or slow down for stopped towing, recovery and service vehicles showing flashing lights.' },
  { id: 'gdot-hero', name: 'GDOT HERO', url: '/wiki/roadside-terminology/#gdot-hero', description: 'Highway Emergency Response Operators, a Georgia Department of Transportation program on metro Atlanta freeways. Not affiliated with S.O.S.' },
].sort((a, b) => a.name.localeCompare(b.name));

export const articleBySlug = (slug) => ARTICLES.find((a) => a.slug === slug);
export const absolute = (path) => `${SITE}${path}`;
