import Link from 'next/link';
import { getBusiness, getPriceBoard, getYardRules, getYards, type PriceRow } from '../lib/data/public';
import { dateTime, methodsText, todayStatus, unitLabel } from '../lib/format';
import { LoadError, NotOpenYet } from '../components/ui';
import { priceText } from './PricesPage';
import { metalPhoto } from './MaterialsPage';

// Curate by subject rather than board position. Never attach a photo or price
// to an unrelated grade when a yard publishes a smaller or different board.
const subjects = [
  { category: 'brass', grade: /yellow brass/i, title: 'Brass Fixtures' },
  { category: 'copper', grade: /bare bright/i, title: 'Copper Wire' },
  { category: 'aluminum', grade: /rim/i, title: 'Aluminum Rims' },
  { category: 'brass', grade: /red brass/i, title: 'Brass Valves' },
  { category: 'stainless', grade: /304/, title: 'Stainless Offcuts' },
];

function collection(entries: PriceRow[]) {
  const available = entries.filter((r) => r.direction === 'pay_seller' && r.materialSlug);
  const picks: { row: PriceRow; title: string; photo: string }[] = [];
  for (const subject of subjects) {
    const row = available.find((r) => r.categorySlug === subject.category && subject.grade.test(r.materialName));
    if (!row || picks.some((p) => p.row.materialId === row.materialId)) continue;
    const photo = row.imageUrl || metalPhoto(row.categorySlug, row.materialName);
    if (photo) picks.push({ row, title: row.imageUrl ? row.categoryName || 'Material' : subject.title, photo });
  }
  for (const row of available) {
    if (picks.length === 5) break;
    if (picks.some((p) => p.row.materialId === row.materialId)) continue;
    const photo = row.imageUrl || metalPhoto(row.categorySlug, row.materialName);
    if (photo) picks.push({ row, title: row.categoryName || 'Material', photo });
  }
  return picks;
}

export default async function HomePage() {
  const [businessR, yardsR, boardR] = await Promise.all([getBusiness(), getYards(), getPriceBoard(null)]);
  if (!businessR.ok && yardsR.ok && !yardsR.data.length) return <LoadError what="the home page" />;
  if (!yardsR.ok) return <LoadError what="yard information" />;
  const yards = yardsR.data;
  if (!yards.length && businessR.ok && !businessR.data) return <NotOpenYet />;
  const board = boardR.ok ? boardR.data : null;
  const yard = board ? yards.find((y) => y.id === board.yard.id) : yards.find((y) => y.acceptsPublic !== false) || yards[0];
  const rulesR = yard ? await getYardRules(yard.slug) : null;
  const rules = rulesR?.ok ? rulesR.data : null;
  const today = yard ? todayStatus(yard.hours, yard.timezone, yard.closures) : null;
  const tz = board?.yard.timezone || yard?.timezone || null;
  const yardSlug = board?.yard.slug || yard?.slug;
  const query = yardSlug ? '?yard=' + encodeURIComponent(yardSlug) : '';
  const location = yard ? '/locations/' + encodeURIComponent(yard.slug) : '/locations';
  const publicYard = yard && yard.acceptsPublic !== false;
  const anotherPublicYard = yards.some((other) => other.acceptsPublic !== false);
  const picks = collection(board?.entries || []);
  const textRate = picks.length === 0 ? board?.entries.find((row) => row.direction === 'pay_seller') : undefined;
  const methods = rules?.payoutMethods?.length ? rules.payoutMethods : yard?.payoutMethods;
  const held = rules?.defaultPaymentHoldDays || rules?.restrictions.some((r) => r.paymentHoldDays);

  return (
    <div className="assay">
      <div className="assay-intro">
        <h1>Turning metal back<br />into value.</h1>
        <nav aria-label="Plan your visit">
          {publicYard ? <Link href={'/sell/check-in' + query}>Start check-in</Link> :
            <Link href={anotherPublicYard || !yard ? '/locations' : '/commercial'}>{anotherPublicYard || !yard ? 'Find a yard' : 'Business accounts'}</Link>}
          <Link href={location}>Yard hours</Link>
        </nav>
      </div>
      {board && picks.length > 0 ? (
        <section aria-label={'Selected buying prices at ' + board.yard.name} className={picks.length === 5 ? 'assay-works assay-full' : 'assay-works'}>
          {picks.map(({ row, title, photo }) => (
            <Link key={row.materialId} className="assay-piece" href={'/materials/' + encodeURIComponent(row.materialSlug) + query}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo} alt="" />
              <span className="assay-label">
                <em>{title}</em>
                <span>Grade: {row.materialName}</span>
                <strong>{priceText(row, board.currencyCode)} / {unitLabel(row.unit)}</strong>
              </span>
            </Link>
          ))}
        </section>
      ) : null}
      <section className="assay-guide" aria-label="Price board and yard details">
        {board && textRate ? (
          <p className="assay-label">
            <span>Grade: {textRate.materialName}</span>
            <strong>{priceText(textRate, board.currencyCode)} / {unitLabel(textRate.unit)}</strong>
          </p>
        ) : null}
        {!boardR.ok ? <LoadError what="the price board" /> : board?.entries.length ? (
          <p>{board.yard.name} · {board.publishedAt ? <>Published {dateTime(board.publishedAt, tz)}</> : 'Publication date unavailable'}</p>
        ) : <p>No prices published. Contact the yard for a quote.</p>}
        <nav aria-label="Explore materials">
          <Link href={'/prices' + query}>All prices</Link>
          <Link href="/materials">Browse materials</Link>
          <Link href={'/calculator' + query}>Estimate your load</Link>
          <Link href={location}>{today ? (today.closureReason || 'Today: ' + today.text) : 'Hours and directions'}</Link>
        </nav>
        <h2>At the scale</h2>
        <p>{publicYard ? 'Check in with your ID, vehicle and materials. Show your pass at the scale. ' : ''}
          We weigh and grade each material before payment.{methods?.length ? ' Payment by ' + methodsText(methods) + '.' : ''}
          {held ? ' Payment holds apply to some loads.' : ''}</p>
        <nav aria-label="Seller resources">
          <Link href="/sell">How to sell</Link><Link href="/rules">What to bring</Link>
          <Link href="/fees">Drop-off fees</Link><Link href="/track">Find a receipt</Link>
          <Link href="/containers">Containers</Link><Link href="/commercial">Commercial</Link>
        </nav>
      </section>
    </div>
  );
}
