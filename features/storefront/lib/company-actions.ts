'use server';

import { revalidatePath } from 'next/cache';
import { gql } from './data/client';
import type { FormState } from './actions';
const text = (f: FormData, k: string) => String(f.get(k) || '').trim();
const ROLES = ['admin', 'member', 'billing', 'driver'];

export async function requestCertificateAction(_prev: FormState, form: FormData): Promise<FormState> {
  const accountSlug = text(form, 'slug'), ticketId = text(form, 'ticketId');
  if (!ticketId) return { error: 'Choose a completed ticket.' };
  const r = await gql(`mutation($accountSlug: String!, $ticketId: ID!) { requestTicketCertificate(accountSlug: $accountSlug, ticketId: $ticketId) { ticketId certificateRequested } }`, { accountSlug, ticketId });
  if (!r.ok) return { error: r.error };
  revalidatePath(`/account/company/${accountSlug}/documents`);
  return { error: null, success: 'Certificate requested. It appears here when the yard issues it.' };
}

export async function inviteTeamAction(_prev: FormState, form: FormData): Promise<FormState> {
  const accountId = text(form, 'accountId'), email = text(form, 'email'), role = text(form, 'role'), slug = text(form, 'slug');
  const fields = { email, role };
  if (!email || !ROLES.includes(role)) return { error: 'Enter an email address and choose a role.', fields };
  const r = await gql<{ inviteAccountContact: { contactId: string; token: string } }>(`mutation($accountId: ID!, $email: String!, $role: String!) { inviteAccountContact(accountId: $accountId, email: $email, role: $role) { contactId token } }`, { accountId, email, role });
  if (!r.ok) return { error: r.error, fields };
  revalidatePath(`/account/company/${slug}/team`);
  return { error: null, success: 'Invitation created. Share this private link with the person you invited. They must sign in with that email address.', fields: { ...fields, invitePath: `/account/company/join?token=${encodeURIComponent(r.data.inviteAccountContact.token)}` } };
}

export async function updateTeamAction(_prev: FormState, form: FormData): Promise<FormState> {
  const contactId = text(form, 'contactId'), slug = text(form, 'slug'), role = text(form, 'role'), remove = form.get('remove') === 'on';
  if (!ROLES.includes(role)) return { error: 'Choose a role.' };
  const r = await gql(`mutation($contactId: ID!, $role: String, $remove: Boolean) { updateAccountContact(contactId: $contactId, role: $role, remove: $remove) { id } }`, { contactId, role: remove ? null : role, remove });
  if (!r.ok) return { error: r.error };
  revalidatePath(`/account/company/${slug}`, 'layout');
  return { error: null, success: remove ? 'Contact removed.' : 'Role saved.' };
}
