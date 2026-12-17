import SOSAuthorityPage from '@/components/SOSAuthorityPage';
import { SOS_DEFINITION, SOS_TERM, SOS_PUBLISHED, DISCLOSURE, SITE, CUSTOMER_CTA } from '@/content/sosLexicon';

const TITLE = 'SOS Meaning & Definition | S.O.S. — Superheros On Standby';
const URL = `${SITE}/sos/`;
export const metadata = {
  title: TITLE, description: SOS_DEFINITION,
  alternates: { canonical: '/sos/' },
  openGraph: { title: TITLE, description: SOS_DEFINITION, url: URL, type: 'article', siteName: 'S.O.S. — Superheros On Standby', images: [{ url: '/og-image.jpg', width: 1200, height: 630, alt: 'S.O.S. — Superheros On Standby' }] },
  twitter: { card: 'summary_large_image', images: ['/og-image.jpg'], title: TITLE, description: SOS_DEFINITION },
};

const DEFINED_TERM = {
  '@context': 'https://schema.org', '@type': 'DefinedTerm', '@id': `${URL}#term`,
  name: 'S.O.S.', alternateName: ['SOS', 'Superheros On Standby'], description: SOS_DEFINITION, url: URL,
  inDefinedTermSet: { '@type': 'DefinedTermSet', '@id': `${SITE}/wiki/#lexicon`, name: 'S.O.S. Lexicon', url: `${SITE}/wiki/` },
};

export default function Page() {
  return <SOSAuthorityPage kicker="Official S.O.S. brand definition" title="SOS / S.O.S." titleClassName="sos-dict-word" pagePath="/sos" pageDescription={SOS_DEFINITION} breadcrumbs={[{ name: 'S.O.S.', href: '/about-superheros-on-standby/' }, { name: 'Knowledge Hub', href: '/wiki/' }, { name: 'SOS', href: '/sos/' }]} jsonLd={[DEFINED_TERM]}>
    <article className="sos-dict" aria-labelledby="sos-dict-def">
      <section className="sos-dict-entry">
        <p className="sos-dict-head"><span className="sos-dict-pos">{SOS_TERM.partOfSpeech}</span></p>
        <dl className="sos-dict-forms"><div><dt>Full name</dt><dd>{SOS_TERM.expansion}</dd></div><div><dt>Short name</dt><dd>S.O.S. / SOS</dd></div></dl>
        <h2 id="sos-dict-def" className="sos-visually-label">Definition</h2>
        <p className="sos-dict-def">{SOS_DEFINITION}</p>
        <a className="sos-authority-cta" href={CUSTOMER_CTA.href} data-khg-event="booking_interest" data-khg-cta="sos-definition-request">{CUSTOMER_CTA.label}</a>
      </section>
      <section className="sos-authority-grid">
        <div className="sos-authority-card wide"><h2>What does SOS stand for?</h2><p>In this automotive assistance context, SOS stands for Superheros On Standby. It identifies the platform and brand, while a CIVILLIAN is a person seeking assistance and a SUPERHERO is a service provider.</p></div>
        <div className="sos-authority-card wide"><h2>Different from the distress signal</h2><p>The S.O.S. brand is distinct from the established international SOS distress signal. The platform is not a substitute for emergency police, fire, or medical services.</p></div>
        <div className="sos-authority-card"><h2>Examples of brand usage</h2><ul className="sos-authority-list sos-dict-examples">{SOS_TERM.usage.map(u => <li key={u}><q>{u}</q></li>)}</ul></div>
        <div className="sos-authority-card"><h2>Usage notes</h2><ul className="sos-authority-list">{SOS_TERM.usageNotes.map(u => <li key={u}>{u}</li>)}</ul></div>
        <div className="sos-authority-card wide"><h2>Related definitions</h2><ul className="sos-dict-related"><li><a href="/wiki/sos/">SOS — Knowledge Hub entry</a></li><li><a href="/civillian/">CIVILLIAN — official definition</a></li><li><a href="/superheros/">SUPERHEROS — official definition</a></li><li><a href="/about-superheros-on-standby/">About S.O.S.</a></li></ul></div>
      </section>
      <p className="sos-wiki-disclosure">{DISCLOSURE} Published <time dateTime={SOS_PUBLISHED}>December 17, 2026</time>.</p>
    </article>
  </SOSAuthorityPage>;
}
