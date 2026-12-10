'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Notice, Pill, selectClass } from '@/features/platform/lib/ui';
import { getReportCsv, importDoNotBuyAction } from '../actions';

/** Saves the day's report as a CSV file on this computer. */
export function ReportDownload({ reportId, fileName }: { reportId: string; fileName: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const download = async () => {
    setBusy(true); setError(null);
    try {
      const r = await getReportCsv(reportId);
      if (!r.ok) { setError(r.error); return; }
      const url = URL.createObjectURL(new Blob([r.csv], { type: 'text/csv;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch { setError('The file could not be downloaded. Try again.'); } finally { setBusy(false); }
  };
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Pill size="sm" variant="raised" disabled={busy} onClick={download}>{busy ? 'Preparing…' : 'Download CSV'}</Pill>
      {error ? <span role="alert" className="text-xs text-destructive">{error}</span> : null}
    </span>
  );
}

/** Imports a do-not-buy list from a CSV file and says what happened row by row. */
export function DoNotBuyImport() {
  const router = useRouter();
  const file = useRef<HTMLInputElement>(null);
  const [source, setSource] = useState('state_list');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ created: number; skipped: number; errors: string[] } | null>(null);
  const run = async () => {
    const f = file.current?.files?.[0];
    setError(null); setResult(null);
    if (!f) { setError('Choose a CSV file first.'); return; }
    setBusy(true);
    try {
      const r = await importDoNotBuyAction(await f.text(), source);
      if (!r.ok) { setError(r.error); return; }
      setResult(r.data as { created: number; skipped: number; errors: string[] });
      if (file.current) file.current.value = '';
      router.refresh();
    } catch { setError('The import could not be confirmed. Refresh and check the list before trying again.'); } finally { setBusy(false); }
  };
  return (
    <div className="flex flex-col gap-3 rounded-[6px] border p-3">
      <p className="text-sm font-medium">Import a list</p>
      <p className="text-xs text-muted-foreground">A CSV file with a header row. Columns: first_name, last_name, date_of_birth (YYYY-MM-DD), id_number, plate, source, reason, expires_on. Each row needs a name with a date of birth, an ID number or a plate. Rows already on the list are skipped.</p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1"><label htmlFor="dnb-file" className="text-xs text-muted-foreground">CSV file</label><input id="dnb-file" ref={file} type="file" accept=".csv,text/csv" className="text-sm" /></div>
        <div className="grid gap-1"><label htmlFor="dnb-source" className="text-xs text-muted-foreground">Where the list comes from</label>
          <select id="dnb-source" className={selectClass} value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="state_list">State list</option><option value="law_enforcement">Law enforcement</option><option value="court">Court</option><option value="yard">This yard</option>
          </select>
        </div>
        <Pill variant="primary" size="sm" disabled={busy} onClick={run}>{busy ? 'Importing…' : 'Import'}</Pill>
      </div>
      {error ? <Notice tone="alert">{error}</Notice> : null}
      {result ? (
        <Notice>
          {result.created} added, {result.skipped} already on the list{result.errors.length ? `, ${result.errors.length} not imported:` : '.'}
          {result.errors.length ? <ul className="mt-1 list-disc pl-5 text-xs">{result.errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
        </Notice>
      ) : null}
    </div>
  );
}
