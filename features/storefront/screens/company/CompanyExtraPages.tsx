import Link from 'next/link';
import { getAccountDocuments, getAccountTeam, getAccountVehicles } from '../../lib/data/company-extra';
import { getAccountOverview, getAccountTickets } from '../../lib/data/company';
import { LoadError, StateCard } from '../../components/ui';
import { CertificateForm, InviteTeamForm, UpdateTeamForm } from '../../components/forms/TeamForms';
import { calendarDate, label, shortDate, weight } from '../../lib/format';

const base = (slug: string) => `/account/company/${slug}`;
export const DOCUMENT_KINDS: Record<string, string> = { w9: 'W-9', licence: 'Licence', insurance: 'Insurance', contract: 'Contract', certificate: 'Certificate', other: 'Other' };

export async function CompanyDocumentsPage({ slug, kind }: { slug: string; kind: string | null }) {
  const [r, ov, all] = await Promise.all([getAccountDocuments(slug, kind), getAccountOverview(slug), kind ? getAccountDocuments(slug) : Promise.resolve(null)]);
  if (!r.ok) return <LoadError what="your documents" />;
  const canRequest = ov.ok && ov.data && ['admin', 'member'].includes(ov.data.role);
  const tickets = canRequest ? await getAccountTickets(slug, { take: 100 }) : null;
  const pending = new Set(r.data.certificatesRequested.map((t) => t.ticketId));
  const issued = new Set((all?.ok ? all.data.documents : r.data.documents).filter((d) => d.kind === 'certificate').map((d) => d.ticketId));
  const eligible = tickets?.ok ? tickets.data.items.filter((t) => ['completed', 'settled'].includes(t.status) && !pending.has(t.id) && !issued.has(t.id)) : [];
  return <>
    <h1 className="sf-h3" style={{ margin: 0 }}>Documents and certificates</h1>
    <nav className="sf-yardswitch sf-companynav" aria-label="Document kind"><Link href={`${base(slug)}/documents`} aria-current={!kind ? 'page' : undefined}>All</Link>{Object.entries(DOCUMENT_KINDS).map(([k, l]) => <Link key={k} href={`${base(slug)}/documents?kind=${k}`} aria-current={k === kind ? 'page' : undefined}>{l}</Link>)}</nav>
    {!r.data.documents.length ? <StateCard title="No shared documents">Documents the yard shares with your company appear here.</StateCard> : r.data.documents.map((d) => <section key={d.id} className="sf-card sf-stack" style={{ gap: 8 }}>
      <div className="sf-between"><h2 className="sf-h3" style={{ margin: 0 }}>{d.title}</h2><span className="sf-badge">{DOCUMENT_KINDS[d.kind] || d.kind}</span></div>
      <div className="sf-small sf-muted">{shortDate(d.createdAt)}{d.ticketNumber ? ` · ticket ${d.ticketNumber}` : ''}</div>
      {d.body ? <p style={{ margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{d.body}</p> : null}
      {d.fileUrl ? <div><a className="sf-btn sf-btn-sm sf-btn-ghost" href={d.fileUrl} download={d.fileName || undefined}>Download {d.fileName || 'document'}{d.fileSize ? ` (${Math.ceil(d.fileSize / 1024)} KB)` : ''}</a></div> : null}
    </section>)}
    {r.data.certificatesRequested.length ? <section className="sf-card"><h2 className="sf-h3" style={{ marginTop: 0 }}>Certificates requested</h2><ul>{r.data.certificatesRequested.map((t) => <li key={t.ticketId}>Ticket {t.ticketNumber} · waiting for the yard</li>)}</ul></section> : null}
    {canRequest ? <section className="sf-card sf-stack"><h2 className="sf-h3" style={{ margin: 0 }}>Request a certificate</h2><p className="sf-small sf-muted" style={{ margin: 0 }}>The yard issues certificates for completed tickets. The latest 100 tickets are shown.</p>{tickets && !tickets.ok ? <LoadError what="completed tickets" /> : eligible.length ? <CertificateForm slug={slug} tickets={eligible} /> : <p style={{ margin: 0 }}>No completed tickets are awaiting a certificate request.</p>}</section> : null}
  </>;
}

export async function CompanyTeamPage({ slug }: { slug: string }) {
  const [r, ov] = await Promise.all([getAccountTeam(slug), getAccountOverview(slug)]);
  if (!r.ok) return <LoadError what="your team" />;
  return <><h1 className="sf-h3" style={{ margin: 0 }}>Company team</h1>
    {r.data.members.map((m) => <section className="sf-card sf-stack" key={m.id} style={{ gap: 8 }}>
      <div className="sf-between"><strong style={{ overflowWrap: 'anywhere' }}>{m.name || m.email || 'Invited contact'}{m.isMe ? ' (you)' : ''}</strong><span className={`sf-badge ${m.status === 'invited' ? 'sf-badge-warn' : 'sf-badge-ok'}`}>{m.status === 'invited' ? 'Invitation pending' : label('contactRole', m.role)}</span></div>
      <div className="sf-small sf-muted" style={{ overflowWrap: 'anywhere' }}>{[m.name ? m.email : null, m.phone, m.since ? `since ${shortDate(m.since)}` : null].filter(Boolean).join(' · ')}</div>
      {r.data.canManage ? <details><summary className="sf-link">Change role or remove access</summary><div style={{ marginTop: 12 }}><UpdateTeamForm slug={slug} member={m} /></div></details> : null}
    </section>)}
    {r.data.canManage && ov.ok && ov.data ? <section className="sf-card sf-stack"><h2 className="sf-h3" style={{ margin: 0 }}>Invite a colleague</h2><InviteTeamForm slug={slug} accountId={ov.data.account.id} /></section> : null}
  </>;
}

export async function CompanyVehiclesPage({ slug }: { slug: string }) {
  const [r, ov] = await Promise.all([getAccountVehicles(slug), getAccountOverview(slug)]);
  if (!r.ok) return <LoadError what="company vehicles" />;
  const unit = ov.ok && ov.data ? ov.data.weightUnit : 'lb';
  return <><h1 className="sf-h3" style={{ margin: 0 }}>Company vehicles and tares</h1><p className="sf-muted" style={{ margin: 0 }}>The scale house records and updates your truck’s empty weight. Expired tares need a fresh weighing.</p>
    {!r.data.length ? <StateCard title="No company vehicles recorded">Ask the scale house to link your truck to this account on your next visit.</StateCard> : r.data.map((v) => <section key={v.id} className="sf-card sf-stack" style={{ gap: 10 }}>
      <div className="sf-between"><div><strong>{v.plate}{v.plateRegion ? ` · ${v.plateRegion}` : ''}</strong><div className="sf-small sf-muted">{[v.make, v.model, v.color, v.kind.replace(/_/g, ' ')].filter(Boolean).join(' · ')}</div></div>{v.tareExpired ? <span className="sf-badge sf-badge-warn">Tare expired</span> : null}</div>
      <dl className="sf-grid sf-grid-3" style={{ margin: 0 }}><div><dt className="sf-small sf-muted">Stored tare</dt><dd style={{ margin: 0 }}>{v.storedTare !== null ? weight(v.storedTare, unit) : 'Not recorded'}</dd></div><div><dt className="sf-small sf-muted">Tare valid until</dt><dd style={{ margin: 0 }}>{v.storedTareExpiresOn ? calendarDate(v.storedTareExpiresOn, true) : 'No expiry recorded'}</dd></div><div><dt className="sf-small sf-muted">Completed tickets</dt><dd style={{ margin: 0 }}>{v.ticketCount}{v.lastTicketAt ? ` · last ${shortDate(v.lastTicketAt)}` : ''}</dd></div></dl>
    </section>)}
  </>;
}
