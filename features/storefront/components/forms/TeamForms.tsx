'use client';

import { useState } from 'react';
import { inviteTeamAction, requestCertificateAction, updateTeamAction } from '../../lib/company-actions';
import { ActionForm, Submit } from '../ActionForm';
import type { TeamMember } from '../../lib/data/company-extra';

const roles = [['admin', 'Admin'], ['member', 'Member'], ['billing', 'Billing'], ['driver', 'Driver']];
function RoleOptions() { return <>{roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</>; }

export function CertificateForm({ slug, tickets }: { slug: string; tickets: Array<{ id: string; displayNumber: string }> }) {
  return <ActionForm action={requestCertificateAction}>
    {() => <><input type="hidden" name="slug" value={slug} /><label className="sf-field">Completed ticket<select className="sf-select" name="ticketId" required><option value="">Choose a ticket</option>{tickets.map((t) => <option key={t.id} value={t.id}>{t.displayNumber}</option>)}</select></label><Submit pending="Requesting…">Request a certificate</Submit></>}
  </ActionForm>;
}

function InviteLink({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const url = typeof window === 'undefined' ? path : `${window.location.origin}${path}`;
  return <div className="sf-stack" style={{ gap: 8 }}><label className="sf-field">Private invitation link<input className="sf-input" readOnly value={url} onFocus={(e) => e.currentTarget.select()} /></label><button className="sf-btn sf-btn-ghost sf-btn-sm" type="button" onClick={async () => { try { await navigator.clipboard.writeText(url); setCopied(true); } catch { setError(true); } }}>{copied ? 'Copied' : 'Copy link'}</button>{error ? <p className="sf-small" role="status">Select the link above and copy it.</p> : null}</div>;
}

export function InviteTeamForm({ slug, accountId }: { slug: string; accountId: string }) {
  return <ActionForm action={inviteTeamAction}>{(f) => <>
    <input type="hidden" name="slug" value={slug} /><input type="hidden" name="accountId" value={accountId} />
    <label className="sf-field">Email address<input className="sf-input" type="email" name="email" required defaultValue={f.email} /></label>
    <label className="sf-field">Role<select className="sf-select" name="role" defaultValue={f.role || 'member'}><RoleOptions /></select></label>
    <p className="sf-small sf-muted" style={{ margin: 0 }}>Admins manage the team. Members arrange services. Billing contacts see money records. Drivers see the team but not money pages.</p>
    <Submit pending="Creating…">Create invitation</Submit>
    {f.invitePath ? <InviteLink key={f.invitePath} path={f.invitePath} /> : null}
  </>}</ActionForm>;
}

export function UpdateTeamForm({ slug, member }: { slug: string; member: TeamMember }) {
  return <ActionForm action={updateTeamAction}>{() => <>
    <input type="hidden" name="slug" value={slug} /><input type="hidden" name="contactId" value={member.id} />
    <label className="sf-field">Role<select className="sf-select" name="role" defaultValue={member.role}><RoleOptions /></select></label>
    <label className="sf-check"><input type="checkbox" name="remove" /> Remove this person’s access{member.isMe ? ' (this is you)' : ''}</label>
    <Submit className="sf-btn sf-btn-sm" pending="Saving…">Save contact</Submit>
  </>}</ActionForm>;
}
