'use client';

import { useParams, usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Business, Yard } from '../lib/data/public';
import { address, groupedHours, mapsHref, telHref, type todayStatus } from '../lib/format';
import { selectPublic, navigationYard, yardParam, yardQuery } from '../lib/yard';
import { MobileMenu, NavLinks, type NavItem } from '../components/NavLinks';
import { IconArrow, IconClock, IconMail, IconPhone, IconPin } from '../components/icons';

const NAV: NavItem[] = [
  { href: '/prices', label: 'Prices' },
  { href: '/sell', label: 'How it works' },
  { href: '/materials', label: 'Materials' },
  { href: '/about', label: 'About' },
];

export function Brand({ business, fallbackName }: { business: Business | null; fallbackName: string | null; size?: 'header' | 'footer' }) {
  const name = business?.name || fallbackName;
  if (business?.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={business.logoUrl} alt={name || 'Home'} />;
  }
  if (!name) return <span className="sf-brand-name">Home</span>;
  const words = name.trim().split(/\s+/);
  const head = words.length > 2 ? words[0] : name;
  const rest = words.length > 2 ? words.slice(1).join(' ') : null;
  return (
    <span>
      <span className="sf-brand-name" data-length={head.length > 9 ? 'long' : head.length > 6 ? 'medium' : 'short'}>{head}</span>
      {rest ? <span className="sf-brand-sub">{rest}</span> : null}
    </span>
  );
}

type Contact = Pick<Yard, 'slug' | 'name' | 'acceptsPublic' | 'phone' | 'email' | 'addressLine1' | 'addressLine2' | 'city' | 'region' | 'postalCode' | 'hours'> & {
  today: ReturnType<typeof todayStatus>;
};

// App Router layouts persist across navigations. Derive links and contact from
// the current URL on every navigation, including Back and location details.
export function YardShell({ children, business, yards, account }: {
  children: ReactNode; business: Business | null; yards: Contact[]; account: NavItem;
}) {
  const pathname = usePathname();
  const params = useParams();
  const search = useSearchParams();
  // An unready compatibility router is not an absent yard selection.
  if (pathname == null || params == null || search == null) return null;
  const detail = pathname.startsWith('/locations/') && pathname !== '/locations/';
  if (detail && typeof params.slug !== 'string') return null;
  const slug = detail ? yardParam(params.slug) : navigationYard(search);
  const main = slug === null ? selectPublic(yards) || yards[0] : yards.find((y) => y.slug === slug && !!slug);
  const query = yardQuery(slug);
  const businessOnly = main != null && main.acceptsPublic !== true;
  const home = businessOnly ? '/commercial' + query : '/' + query;
  const items = businessOnly ? [
    { href: home, label: 'Commercial' },
    { href: '/locations' + query, label: 'Locations' },
    { href: '/containers' + query, label: 'Containers' },
    { href: '/about' + query, label: 'About' },
  ] : NAV.map((item) => ({ ...item, href: item.href + query }));
  const phone = main?.phone || business?.supportPhone;
  const email = main?.email || business?.supportEmail;
  const fallbackName = main?.name || null;
  const today = main?.today;
  const addr = main ? address(main) : null;
  const destination = businessOnly ? '/account/company' : pathname === '/sell/check-in' ? pathname + query : home;
  const signIn = account.href === '/account/sign-in' && (slug != null || businessOnly)
    ? { ...account, href: account.href + '?next=' + encodeURIComponent(destination) }
    : account.href === '/account' ? { ...account, href: businessOnly ? '/account/company' : account.href + query } : account;

  return (
    <div data-storefront>
      <a className="sf-skip" href="#main">Skip to content</a>
      <header className="sf-header">
        <div className="sf-wrap sf-header-row">
          <Link href={home} className="sf-brand" aria-label={`${business?.name || fallbackName || 'Home'}, ${businessOnly ? 'commercial' : 'home'}`}>
            <Brand business={business} fallbackName={fallbackName} />
          </Link>
          <NavLinks items={items} />
          <div className="sf-header-side">
            <Link className="sf-signin" href={signIn.href}>{account.label} <IconArrow size={32} /></Link>
          </div>
          <MobileMenu items={items} account={signIn} />
        </div>
      </header>

      <main id="main" className="sf-main">{children}</main>

      <footer className="sf-footer">
        <div className="sf-wrap">
          <div className="sf-footer-row">
            <div>
              <Link href={home} className="sf-brand" aria-label={businessOnly ? 'Commercial' : 'Home'}><Brand business={business} fallbackName={fallbackName} size="footer" /></Link>
              {business?.about ? <p style={{ marginTop: 12 }}>{leadSentences(business.about, 170)}</p> : null}
            </div>
            <div>
              <h3><IconClock size={20} /> Hours</h3>
              {main && (yards.length > 1 || slug != null) ? <p className="sf-footer-yard">{main.name}</p> : null}
              {main && today?.hasHours ? (
                <ul>
                  <li>{today.exception ? today.label : today.open ? 'Open now' : 'Closed now'}</li>
                  {today.exception && main.hours && Object.keys(main.hours).length ? <li>Regular hours</li> : null}
                  {main.hours && Object.keys(main.hours).length ? groupedHours(main.hours).map((g) => <li key={g.days}>{g.days}: {g.text}</li>) : null}
                </ul>
              ) : <p>Hours are on each yard’s page.</p>}
            </div>
            <div>
              <h3><IconPin size={20} /> Location</h3>
              {addr?.oneLine ? (
                <>
                  <p>{addr.line1}<br />{addr.line2}</p>
                  <p style={{ marginTop: 6 }}><a href={mapsHref(addr.oneLine)} target="_blank" rel="noopener noreferrer">Get directions →</a></p>
                </>
              ) : <p><Link href={'/locations' + query}>See our locations</Link></p>}
              {yards.length > 1 ? <p style={{ marginTop: 6 }}><Link href={'/locations' + query}>All {yards.length} locations</Link></p> : null}
            </div>
            <div>
              <h3><IconPhone size={18} /> Contact</h3>
              <ul>
                {phone ? <li><a href={telHref(phone)}>{phone}</a></li> : null}
                {email ? <li><a className="sf-footer-mail" href={`mailto:${email}`}><IconMail size={16} /><span>{breakableEmail(email)}</span></a></li> : null}
                <li><Link href={'/locations' + query}>Locations</Link></li>
                <li><Link href={'/about' + query}>About us</Link></li>
              </ul>
            </div>
            <div>
              <h3>Sellers</h3>
              <ul>
                {!businessOnly ? <li><Link href={'/sell/check-in' + query}>Check in online</Link></li> : null}
                <li><Link href={'/containers' + query}>Containers</Link></li>
                <li><Link href={'/commercial' + query}>Commercial</Link></li>
                {!businessOnly ? <li><Link href={'/calculator' + query}>Scrap calculator</Link></li> : null}
                {!businessOnly ? <li><Link href={'/rules' + query}>Selling rules</Link></li> : null}
                {!businessOnly ? <li><Link href={'/fees' + query}>Drop-off fees</Link></li> : null}
                <li><Link href={'/track' + query}>Find a receipt</Link></li>
              </ul>
            </div>
          </div>
          <div className="sf-footer-base">
            <span>© {new Date().getFullYear()} {business?.legalName || business?.name || fallbackName || ''}</span>
            {!businessOnly ? <Link href={'/prices/print' + query}>Printable price sheet</Link> : null}
            <Link href="/pickup">Request a pickup</Link>
            <Link href="/commercial/apply">Open a business account</Link>
            <Link href="/buyers">Buy material</Link>
            <Link href={'/market' + query}>Material for sale</Link>
            <Link href="/donate">Donate your scrap</Link>
            {business?.isNonprofit && business.ein ? <span>Nonprofit · EIN {business.ein}</span> : null}
          </div>
        </div>
      </footer>
    </div>
  );
}

/** Soft break points after "@" and before each dot, so a long address wraps at a natural place, never mid-word. */
function breakableEmail(email: string) {
  return email.split(/(?<=@)|(?=\.)/).flatMap((part, i) => (i ? [<wbr key={i} />, part] : [part]));
}

/** Whole sentences up to about `max` characters; never cuts mid-sentence. */
function leadSentences(text: string, max: number): string {
  const parts = text.trim().match(/[^.!?]+[.!?]+(\s+|$)|[^.!?]+$/g) || [text];
  let out = '';
  for (const part of parts) {
    if (out && (out + part).trim().length > max) break;
    out += part;
  }
  return out.trim();
}
