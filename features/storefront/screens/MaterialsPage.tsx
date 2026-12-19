import Link from 'next/link';
import { getCatalog, getPriceBoard, getPublicYards } from '../lib/data/public';
import { label, perUnit } from '../lib/format';
import { selectPublic, yardQuery as queryForYard } from '../lib/yard';
import { ChooseYard, LoadError, PageHead, StateCard } from '../components/ui';
import { priceText } from './PricesPage';

// Only use a specimen when it illustrates this grade. Other materials keep
// the yard's own photography or a neutral category caption.
export function metalPhoto(category: string | null | undefined, name: string) {
  if (category === 'brass' && /yellow brass/i.test(name)) return '/storefront/tap.webp';
  if (category === 'brass' && /red brass/i.test(name)) return '/storefront/valve.webp';
  if (category === 'copper' && /bare bright/i.test(name)) return '/storefront/wire.webp';
  if (category === 'aluminum' && /rim/i.test(name)) return '/storefront/rims.webp';
  if (category === 'stainless' && /304|316/.test(name)) return '/storefront/offcuts.webp';
  if (category === 'ferrous') return '/storefront/steel.jpg';
  if (category === 'other-non-ferrous') return '/storefront/nonferrous.jpg';
  return null;
}

export default async function MaterialsPage({ q, category, yard }: { q?: string | null; category?: string | null; yard?: string | null }) {
  const [catalogR, boardR, yardsR] = await Promise.all([getCatalog(), getPriceBoard(yard), getPublicYards()]);
  if (yard != null) {
    if (!yardsR.ok) return <LoadError what="yard information" />;
    if (!selectPublic(yardsR.data, yard)) return <ChooseYard />;
  }
  if (!catalogR.ok) return (<><PageHead title="Accepted materials" /><LoadError what="the materials list" /></>);
  const { categories, materials } = catalogR.data;
  const board = boardR.ok ? boardR.data : null;
  const yardQuery = yard ? '?yard=' + encodeURIComponent(yard) : '';
  const filterHref = (slug?: string) => {
    const params = new URLSearchParams();
    if (yard) params.set('yard', yard);
    if (q) params.set('q', q);
    if (slug) params.set('category', slug);
    return '/materials' + (params.size ? '?' + params.toString() : '');
  };
  const priceBy = new Map((board?.entries || []).map((e) => [e.materialId, e]));
  const needle = (q || '').trim().toLowerCase();
  const shown = materials.filter((m) =>
    (!category || m.category?.slug === category) &&
    (!needle || [m.name, m.specName, m.description, m.category?.name].some((t) => (t || '').toLowerCase().includes(needle))),
  );
  const usedCats = categories.filter((c) => materials.some((m) => m.category?.slug === c.slug));

  return (
    <>
      <PageHead title="Accepted materials" crumbs={[{ href: '/' + queryForYard(yard), label: 'Home' }, { label: 'Materials' }]} lead="What we buy, what we take for a fee, and how to prepare it so you get the best price." />
      <div className="sf-wrap sf-section sf-stack">
        <form className="sf-cluster" role="search" action="/materials">
          <label className="sf-skip" htmlFor="mq">Search materials</label>
          <input id="mq" className="sf-input" style={{ maxWidth: 420 }} type="search" name="q" defaultValue={q || ''} placeholder="Search, for example copper or radiators" />
          {yard ? <input type="hidden" name="yard" value={yard} /> : null}
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <button className="sf-btn sf-btn-sm" type="submit">Search</button>
        </form>
        {usedCats.length > 1 ? (
          <nav className="sf-chiprow" aria-label="Categories">
            <Link className="sf-chip" href={filterHref()} aria-current={!category ? 'true' : undefined}>All</Link>
            {usedCats.map((c) => (
              <Link key={c.id} className="sf-chip" href={filterHref(c.slug)} aria-current={category === c.slug ? 'true' : undefined}>{c.name}</Link>
            ))}
          </nav>
        ) : null}

        {materials.length === 0 ? (
          <StateCard title="No materials listed yet">The yard has not published its materials list. Call the yard to ask what they take.</StateCard>
        ) : shown.length === 0 ? (
          <StateCard title="Nothing matches" action={<Link className="sf-btn sf-btn-sm" href={'/materials' + yardQuery}>Show all materials</Link>}>No material matches “{q}”. Try a shorter word, or call the yard.</StateCard>
        ) : (
          <div className="sf-grid sf-grid-4">
            {shown.map((m) => {
              const p = priceBy.get(m.id);
              const img = m.imageUrl || categories.find((c) => c.slug === m.category?.slug)?.imageUrl || metalPhoto(m.category?.slug, m.name);
              return (
                <Link key={m.id} href={`/materials/${m.slug}${yardQuery}`} className="sf-card sf-matcard">
                  {img ? (
                    <div className="sf-matcard-img">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img} alt="" loading="lazy" />
                    </div>
                  ) : null}
                  <div className="sf-matcard-body">
                    <span className="sf-muted sf-small">{m.category?.name || label('categoryKind', m.category?.kind)}</span>
                    <strong>{m.name}</strong>
                    {p && board ? (
                      <span><span className={`sf-price${m.direction === 'charge_customer' ? ' sf-price-fee' : ''}`}>{priceText(p, board.currencyCode)}</span> <span className="sf-muted sf-small">{perUnit(p.unit)}{m.direction === 'charge_customer' ? ' fee' : ''}</span></span>
                    ) : (
                      <span className="sf-muted sf-small">{m.direction === 'charge_customer' ? 'Drop-off fee: ask the yard' : 'Price on request'}</span>
                    )}
                    {m.acceptsFromPublic === false ? <span className="sf-badge sf-badge-warn">Business accounts only</span> : null}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        {board && shown.length ? <p className="sf-muted sf-small">Prices shown are {board.yard.name}’s. Open a material to see another yard’s price.</p> : null}
      </div>
    </>
  );
}
