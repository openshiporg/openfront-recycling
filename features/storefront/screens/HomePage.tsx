import Link from 'next/link';
import { getBusiness, getPriceBoard, getYardRules, getYards } from '../lib/data/public';
import { address, dateTime, groupedHours, mapsHref, methodsText, todayStatus, unitLabel } from '../lib/format';
import { IconArrow, IconPin } from '../components/icons';
import { selectPublic, yardParam } from '../lib/yard';
import { ChooseYard, LoadError, NotOpenYet } from '../components/ui';
import { priceText } from './PricesPage';

export default async function HomePage({ searchParams }: { searchParams?: Promise<{ yard?: string | string[] }> }) {
  const slug = yardParam((await searchParams)?.yard);
  const [businessR, yardsR, boardR] = await Promise.all([getBusiness(), getYards(), getPriceBoard(slug)]);
  if (!yardsR.ok) return <LoadError what="yard information" />;
  const yards = yardsR.data;
  const selected = selectPublic(yards, slug);
  if (slug !== null && !selected) return <ChooseYard />;
  if (!yards.length && !businessR.ok) return <LoadError what="the home page" />;
  if (!yards.length && businessR.ok && !businessR.data) return <NotOpenYet />;
  const board = boardR.ok ? boardR.data : null;
  const yard = slug !== null ? selected : board ? selectPublic(yards, board.yard.slug) : selected || yards[0];
  if (board && yard?.id !== board.yard.id) return <ChooseYard />;
  const rulesR = yard ? await getYardRules(yard.slug) : null;
  const rules = rulesR?.ok ? rulesR.data : null;
  const methods = rules?.payoutMethods?.length ? rules.payoutMethods : yard?.payoutMethods;
  const held = rules?.defaultPaymentHoldDays || rules?.restrictions.some((r) => r.paymentHoldDays);
  const today = yard ? todayStatus(yard.hours, yard.timezone, yard.closures) : null;
  const hours = yard?.hours && today?.hasHours ? groupedHours(yard.hours) : [];
  const addr = yard && address(yard);
  const yardSlug = board?.yard.slug || yard?.slug;
  const query = yardSlug ? '?yard=' + encodeURIComponent(yardSlug) : '';
  const location = yard ? '/locations/' + encodeURIComponent(yard.slug) : '/locations';
  const publicYard = yard?.acceptsPublic === true;
  const businessOnly = !!yard && !publicYard;
  const rates = board?.entries.filter((row) => row.direction === 'pay_seller' && row.materialSlug).slice(0, 5);

  return (
    <div className="looproom">
      <section className="loop-hero" aria-labelledby="loop-title">
        <h1 id="loop-title">
          <span className="sf-skip">Turn your scrap into money</span>
          <span className="loop-first" aria-hidden="true" />
          <span className="loop-second" aria-hidden="true" />
        </h1>
        <p className="loop-message">Turn <br />materials <br />into <br />value — <br />right in <br />your <br />neighborhood.</p>
        <div className="loop-tools">
          {businessOnly ? <><h2 className="sf-h2">{yard?.name}</h2><p>Business accounts only</p></> : (
            <form role="search" action="/materials">
              <label htmlFor="loop-search">What are you bringing?</label>
              <div className="loop-input">
                <button type="submit" aria-label="Search materials">
                  <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                    <circle cx="13" cy="13" r="10.5" /><path d="m21 21 9 9" />
                  </svg>
                </button>
                <input id="loop-search" type="search" name="q" placeholder="Search a material (e.g. copper, aluminum, brass, wire)" />
                {yardSlug ? <input type="hidden" name="yard" value={yardSlug} /> : null}
              </div>
            </form>)}
          <nav aria-label="Plan your visit">
            <Link className="sf-btn" href={publicYard ? '/sell/check-in' + query : businessOnly ? '/commercial' + query : '/locations'}>
              {publicYard ? 'Check in' : businessOnly ? 'Commercial' : 'Find a yard'} <IconArrow size={60} />
            </Link>
            {businessOnly ? <Link className="sf-btn sf-btn-ghost" href={location}>Yard details</Link> :
              <Link className="sf-btn sf-btn-ghost" href={'/prices' + query}>Prices</Link>}
          </nav>
        </div>
        <div className="loop-visit">
          <div className="loop-hours">
            <Link href={location}>Hours</Link>
            <div>
              {yards.length > 1 && yard ? <Link href={location}>{yard.name}</Link> : null}
              {today?.exception ? <p>{today.label}{hours.length ? <><br />Regular hours</> : null}</p> : null}
              {hours.length ? <dl>{hours.map(({ days, text }) => (
                <div key={days}><dt>{days}</dt><dd>{text}</dd></div>
              ))}</dl> : <Link href={location}>View locations</Link>}
            </div>
          </div>
          <div className="loop-address">
            <IconPin size={26} />
            {addr?.oneLine ? <div>
              <a href={mapsHref(addr.oneLine)} target="_blank" rel="noopener noreferrer">Get directions</a>
              <p>{addr.oneLine}</p>
            </div> : <Link href={location}>Yard locations</Link>}
          </div>
        </div>
      </section>
      <section className="loop-guide" aria-label="Price board and yard details">
        {businessOnly ? (
          <nav aria-label="Business services">
            <Link href={location}>Yard information</Link>
            <Link href="/account/company">Company portal</Link>
            <Link href="/locations">All locations</Link>
          </nav>
        ) : <>
          {board && rates?.length ? (
            <ul>{rates.map((row) => (
              <li key={row.materialId}>
                <Link href={'/materials/' + encodeURIComponent(row.materialSlug) + query}>
                  {row.materialName} <strong>{priceText(row, board.currencyCode)} / {unitLabel(row.unit)}</strong>
                </Link>
              </li>
            ))}</ul>
          ) : null}
          {!boardR.ok ? <LoadError what="the price board" /> : board?.entries.length ? (
            <p>{board.yard.name} · {board.publishedAt ? <>Published {dateTime(board.publishedAt, board.yard.timezone)}</> : 'Publication date unavailable'}</p>
          ) : <p>No prices published. Contact the yard for a quote.</p>}
          <nav aria-label="Explore materials">
            <Link href={'/prices' + query}>All prices</Link>
            <Link href={'/materials' + query}>Browse materials</Link>
            <Link href={'/calculator' + query}>Estimate your load</Link>
            <Link href={location}>{today?.hasHours ? today.label : 'Hours and directions'}</Link>
          </nav>
          <h2>At the scale</h2>
          <p>{publicYard ? 'Check in with your ID, vehicle and materials. Show your pass at the scale. ' : ''}
            We weigh and grade each material before payment.{methods?.length ? ' Payment by ' + methodsText(methods) + '.' : ''}
            {held ? ' Payment holds apply to some loads.' : ''}</p>
          <nav aria-label="Seller resources">
            <Link href={'/sell' + query}>How to sell</Link><Link href={'/rules' + query}>What to bring</Link>
            <Link href={'/fees' + query}>Drop-off fees</Link><Link href="/track">Find a receipt</Link>
            <Link href="/containers">Containers</Link><Link href="/commercial">Commercial</Link>
          </nav>
        </>}
      </section>
    </div>
  );
}
