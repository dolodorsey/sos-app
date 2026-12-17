import SOSAuthorityPage from '@/components/SOSAuthorityPage';
import { CIVILLIAN_DEFINITION, CIVILLIAN_TERM, CUSTOMER_CTA, DISCLOSURE, SITE, UPDATED } from '@/content/sosLexicon';

const TITLE = 'CIVILLIAN Meaning & Definition | S.O.S. Automotive Assistance';
const DESCRIPTION = CIVILLIAN_DEFINITION;
const URL = `${SITE}/civillian/`;

export const metadata = {
  title: TITLE, description: DESCRIPTION,
  alternates: { canonical: '/civillian/' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, type: 'article', siteName: 'S.O.S. — Superheros On Standby', images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'S.O.S. — Superheros On Standby' }] },
  twitter: { card: 'summary_large_image', images: ['/og-image.jpg'], title: TITLE, description: DESCRIPTION },
};

const DEFINED_TERM = {
  '@context': 'https://schema.org', '@type': 'DefinedTerm', '@id': `${URL}#term`,
  name: 'CIVILLIAN', alternateName: 'CIVILLIANS', description: CIVILLIAN_DEFINITION, url: URL,
  inDefinedTermSet: { '@type': 'DefinedTermSet', '@id': `${SITE}/wiki/#lexicon`, name: 'S.O.S. Lexicon', url: `${SITE}/wiki/` },
};

export default function Page() {
  return <SOSAuthorityPage kicker="Official S.O.S. definition" title="CIVILLIAN" titleClassName="sos-dict-word" pagePath="/civillian" pageDescription={DESCRIPTION} breadcrumbs={[{ name: 'S.O.S.', href: '/about-superheros-on-standby/' }, { name: 'Knowledge Hub', href: '/wiki/' }, { name: 'CIVILLIAN', href: '/civillian/' }]} jsonLd={[DEFINED_TERM]}>
    <article className="sos-dict" aria-labelledby="sos-dict-def">
      <section className="sos-dict-entry">
        <p className="sos-dict-head"><span className="sos-dict-pos">{CIVILLIAN_TERM.partOfSpeech}</span></p>
        <dl className="sos-dict-forms"><div><dt>Singular</dt><dd>CIVILLIAN</dd></div><div><dt>Plural</dt><dd>CIVILLIANS</dd></div></dl>
        <h2 id="sos-dict-def" className="sos-visually-label">Definition</h2>
        <p className="sos-dict-def">{CIVILLIAN_DEFINITION}</p>
        <a className="sos-authority-cta" href={CUSTOMER_CTA.href} data-khg-event="booking_interest" data-khg-cta="civillian-definition-request">{CUSTOMER_CTA.label}</a>
      </section>
      <section className="sos-authority-grid">
        <div className="sos-authority-card wide"><h2>Meaning and origin</h2><p>{CIVILLIAN_TERM.origin}</p><p>A CIVILLIAN may be a driver, vehicle owner, passenger or person responsible for a vehicle. Assistance may be urgent or routine. The term describes the person seeking help, not their automotive knowledge or legal status.</p></div>
        <div className="sos-authority-card wide"><h2>Types of assistance</h2><p>Roadside assistance, towing, jump-starts, tire changes, fuel delivery and lockout assistance, as well as mobile vehicle repair, diagnostics or maintenance in the broader automotive context. Availability through S.O.S. depends on its current service offerings.</p></div>
        <div className="sos-authority-card"><h2>Using the word</h2><ul className="sos-authority-list sos-dict-examples">{CIVILLIAN_TERM.usage.map((u) => <li key={u}><q>{u}</q></li>)}</ul></div>
        <div className="sos-authority-card"><h2>Usage notes</h2><ul className="sos-authority-list">{CIVILLIAN_TERM.usageNotes.map((u) => <li key={u}>{u}</li>)}</ul></div>
        <div className="sos-authority-card wide"><h2>Keep reading</h2><ul className="sos-dict-related"><li><a href="/wiki/civillian/">CIVILLIAN — Knowledge Hub entry</a></li><li><a href="/superheros/">SUPERHEROS — official definition</a></li><li><a href="/wiki/roadside-assistance/">Roadside assistance</a></li><li><a href="/wiki/">Knowledge Hub</a></li></ul></div>
      </section>
      <p className="sos-wiki-disclosure">{DISCLOSURE} Last updated <time dateTime={UPDATED}>December 16, 2026</time>.</p>
    </article>
  </SOSAuthorityPage>;
}
