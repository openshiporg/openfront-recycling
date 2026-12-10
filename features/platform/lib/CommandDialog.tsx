'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Notice, Pill, selectClass, type PillVariant } from './ui';
import { useCommand } from './useCommand';
import { useMoneyIntent } from './useMoneyIntent';
import { MONEY_PREFIX } from './moneyIntent';
import { useChatMode } from '@/features/dashboard/components/DashboardLayout';

export type CommandField = {
  name: string; label: string; type?: 'text' | 'money' | 'number' | 'date' | 'datetime-local' | 'select' | 'textarea' | 'checkbox' | 'rows';
  /** For `rows`: the columns of one line. The value sent is a JSON list of lines. */
  columns?: CommandField[]; addLabel?: string;
  options?: Array<{ value: string; label: string }>; required?: boolean; defaultValue?: string; help?: string; placeholder?: string;
};
export type CommandInput = Record<string, string>;
export type CommandResult = { ok: true; data?: unknown } | { ok: false; error: string; refused?: boolean };

type Props = {
  label: React.ReactNode; title?: string; description?: React.ReactNode; fields?: CommandField[]; fixed?: CommandInput;
  action: (input: CommandInput) => Promise<CommandResult>; variant?: PillVariant; size?: 'sm' | 'md'; submitLabel?: string;
  /** Money commands keep one idempotency key per unresolved submission. */
  moneyScope?: string; disabled?: boolean; doneNote?: string;
};

/**
 * One staff command as a button. With fields (or a description) it opens a dialog first; without, it runs on press.
 * The server action receives the fixed values plus what was typed, all as strings.
 */
export function CommandDialog({ label, title, description, fields = [], fixed = {}, action, variant = 'raised', size = 'sm', submitLabel, moneyScope, disabled, doneNote }: Props) {
  const cmd = useCommand();
  const intent = useMoneyIntent(moneyScope || 'none');
  const { user } = useChatMode();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const blank = (f: CommandField) => Object.fromEntries((f.columns || []).map((c) => [c.name, c.defaultValue ?? (c.type === 'checkbox' ? 'false' : '')]));
  const initial = () => Object.fromEntries(fields.map((f) => [f.name, f.defaultValue ?? (f.type === 'checkbox' ? 'false' : f.type === 'rows' ? JSON.stringify(f.required ? [blank(f)] : []) : '')]));
  const rowsOf = (name: string): CommandInput[] => { try { return JSON.parse(values[name] || '[]'); } catch { return []; } };
  const [values, setValues] = useState<CommandInput>(initial);
  const needsDialog = fields.length > 0 || Boolean(description);
  const send = () => {
    for (const f of fields) {
      if (f.type === 'rows') {
        if (f.required && !rowsOf(f.name).length) return cmd.setError(`${f.label}: add at least one line.`);
        for (const row of rowsOf(f.name)) for (const c of f.columns || []) if (c.required && !String(row[c.name] || '').trim()) return cmd.setError(`${f.label}: ${c.label.toLowerCase()} is needed on every line.`);
      } else if (f.required && !String(values[f.name] || '').trim()) return cmd.setError(`${f.label} is needed.`);
    }
    const payload = { ...fixed, ...values };
    cmd.run(async () => {
      if (!moneyScope) return action(payload);
      const r = await intent(payload, (p) => action(p as CommandInput));
      // A definite refusal did nothing, so the kept submission is retired and the fields may be corrected.
      if (!r.ok && r.refused) sessionStorage.removeItem(`${MONEY_PREFIX}${user?.id || ''}:${moneyScope}`);
      return r;
    }, () => { setOpen(false); setDone(true); });
  };
  const set = (name: string, value: string) => setValues((v) => ({ ...v, [name]: value }));
  if (!needsDialog) {
    return (
      <span className="inline-flex flex-col items-start gap-1">
        <Pill variant={variant} size={size} disabled={disabled || cmd.pending} onClick={send}>{cmd.pending ? 'Working…' : label}</Pill>
        {cmd.error ? <span role="alert" className="max-w-xs whitespace-normal text-xs text-destructive">{cmd.error}</span> : done && doneNote ? <span role="status" className="text-xs text-muted-foreground">{doneNote}</span> : null}
      </span>
    );
  }
  return (
    <>
      <Pill variant={variant} size={size} disabled={disabled} onClick={() => { setValues(initial()); cmd.setError(null); setOpen(true); }}>{label}</Pill>
      <Dialog open={open} onOpenChange={(v) => { if (!cmd.pending) setOpen(v); }}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{title || label}</DialogTitle>{description ? <DialogDescription>{description}</DialogDescription> : null}</DialogHeader>
          <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
            {fields.map((f, i) => {
              const id = `cd-${f.name}`;
              return (
                <div key={f.name} className={f.type === 'checkbox' ? 'flex items-center gap-2' : 'grid gap-1.5'}>
                  {f.type === 'checkbox' ? (
                    <><input id={id} type="checkbox" className="size-4" checked={values[f.name] === 'true'} onChange={(e) => set(f.name, e.target.checked ? 'true' : 'false')} /><Label htmlFor={id}>{f.label}</Label></>
                  ) : f.type === 'rows' ? (
                    <fieldset className="grid gap-2">
                      <legend className="mb-1.5 text-sm font-medium">{f.label}{f.required ? '' : ' (optional)'}</legend>
                      {rowsOf(f.name).map((row, r) => (
                        <div key={r} className="flex flex-wrap items-end gap-2 rounded-[6px] border p-2">
                          {(f.columns || []).map((c) => {
                            const cid = `${id}-${r}-${c.name}`;
                            const put = (v: string) => set(f.name, JSON.stringify(rowsOf(f.name).map((x, n) => (n === r ? { ...x, [c.name]: v } : x))));
                            return c.type === 'checkbox' ? (
                              <label key={c.name} htmlFor={cid} className="flex h-9 items-center gap-1.5 text-xs"><input id={cid} type="checkbox" className="size-4" checked={row[c.name] === 'true'} onChange={(e) => put(e.target.checked ? 'true' : 'false')} />{c.label}</label>
                            ) : (
                              <div key={c.name} className={c.type === 'select' ? 'grid min-w-40 flex-[2] gap-1' : 'grid min-w-24 flex-1 gap-1'}>
                                <Label htmlFor={cid} className="text-xs text-muted-foreground">{c.label}</Label>
                                {c.type === 'select' ? (
                                  <select id={cid} className={selectClass} value={row[c.name] || ''} onChange={(e) => put(e.target.value)}><option value="">Choose…</option>{(c.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
                                ) : <Input id={cid} inputMode={c.type === 'money' || c.type === 'number' ? 'decimal' : undefined} value={row[c.name] || ''} onChange={(e) => put(e.target.value)} placeholder={c.placeholder} />}
                              </div>
                            );
                          })}
                          <Pill variant="flat" size="sm" aria-label={`Remove line ${r + 1}`} onClick={() => set(f.name, JSON.stringify(rowsOf(f.name).filter((_, n) => n !== r)))}>Remove</Pill>
                        </div>
                      ))}
                      <div><Pill variant="flat" size="sm" onClick={() => set(f.name, JSON.stringify([...rowsOf(f.name), blank(f)]))}>{f.addLabel || 'Add a line'}</Pill></div>
                    </fieldset>
                  ) : (
                    <>
                      <Label htmlFor={id}>{f.label}{f.required ? '' : ' (optional)'}</Label>
                      {f.type === 'select' ? (
                        <select id={id} className={selectClass} value={values[f.name] || ''} onChange={(e) => set(f.name, e.target.value)}>
                          {f.required && f.defaultValue ? null : <option value="">{f.required ? 'Choose…' : '—'}</option>}
                          {(f.options || []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      ) : f.type === 'textarea' ? (
                        <textarea id={id} rows={3} className="min-h-20 w-full rounded-[6px] border bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" value={values[f.name] || ''} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />
                      ) : (
                        <Input id={id} autoFocus={i === 0} type={f.type === 'date' || f.type === 'datetime-local' ? f.type : 'text'} inputMode={f.type === 'money' || f.type === 'number' ? 'decimal' : undefined} value={values[f.name] || ''} onChange={(e) => set(f.name, e.target.value)} placeholder={f.placeholder} />
                      )}
                    </>
                  )}
                  {f.help ? <p className="text-xs text-muted-foreground">{f.help}</p> : null}
                </div>
              );
            })}
            {cmd.error ? <Notice tone="alert">{cmd.error}</Notice> : null}
            <DialogFooter><Pill type="submit" variant={variant === 'danger' ? 'danger' : 'primary'} size="md" disabled={cmd.pending}>{cmd.pending ? 'Working…' : submitLabel || 'Confirm'}</Pill></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
