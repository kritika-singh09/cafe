import { useState, type FormEvent, type ReactNode } from 'react';
import { useApp } from '../context';
import { apiPage, api } from '../lib/api';
import { toPaise } from '../lib/format';
import { useLoad } from '../lib/hooks';
import { ErrorBox, Loading, Modal, Pager } from '../components/ui';

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'textarea' | 'number' | 'money' | 'percent' | 'checkbox' | 'select' | 'datetime' | 'email' | 'url' | 'color';
  options?: [value: string, label: string][];
  required?: boolean;
  /** Clearing the field sends null. Otherwise an empty field is left out. */
  nullable?: boolean;
  hint?: string;
}

/** Converts between API values (paise, basis points, ISO times) and what a person types. */
function toInput(type: Field['type'], v: any): string {
  if (v === undefined || v === null) return '';
  if (type === 'money' || type === 'percent') return String(v / 100);
  if (type === 'datetime') {
    const d = new Date(v);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
  }
  return String(v);
}

function fromInput(type: Field['type'], raw: string): unknown {
  if (type === 'money' || type === 'percent') return toPaise(raw);
  if (type === 'number') return Number(raw);
  if (type === 'datetime') return new Date(raw).toISOString();
  return raw.trim();
}

export function FormModal({ title, fields, initial = {}, onClose, onSubmit, children }: {
  title: string;
  fields: Field[];
  initial?: Record<string, any>;
  onClose: () => void;
  onSubmit: (values: Record<string, any>) => Promise<unknown>;
  children?: ReactNode;
}) {
  const { attempt } = useApp();
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const values: Record<string, any> = {};
    for (const f of fields) {
      if (f.type === 'checkbox') values[f.name] = form.has(f.name);
      else {
        const raw = String(form.get(f.name) ?? '');
        if (raw.trim()) values[f.name] = fromInput(f.type, raw);
        else if (f.nullable) values[f.name] = null;
      }
    }
    setBusy(true);
    const ok = await attempt(() => onSubmit(values), 'Saved');
    setBusy(false);
    if (ok) onClose();
  };
  return (
    <Modal title={title} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        {fields.map((f) => {
          const value = initial[f.name];
          if (f.type === 'checkbox')
            return (
              <label key={f.name} className="option">
                <input type="checkbox" name={f.name} defaultChecked={!!value} />
                <span>{f.label}</span>
              </label>
            );
          const common = { name: f.name, required: f.required, defaultValue: toInput(f.type, value) };
          return (
            <label key={f.name} className="field">
              {f.label}
              {f.type === 'select' ? (
                <select {...common}>
                  {f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              ) : f.type === 'textarea' ? (
                <textarea {...common} />
              ) : (
                <input
                  {...common}
                  type={f.type === 'money' || f.type === 'percent' || f.type === 'number' ? 'number' : f.type === 'datetime' ? 'datetime-local' : (f.type ?? 'text')}
                  step={f.type === 'money' || f.type === 'percent' ? '0.01' : f.type === 'number' ? 'any' : undefined}
                />
              )}
              {f.hint && <small className="muted">{f.hint}</small>}
            </label>
          );
        })}
        {children}
        <button className="btn" disabled={busy}>Save</button>
      </form>
    </Modal>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode[]; empty?: string }) {
  return (
    <div className="table-wrap card">
      <table>
        <thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead>
        <tbody>
          {children.length ? children : <tr><td colSpan={head.length} className="muted">{empty ?? 'Nothing here yet.'}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

/** A paginated list from the API. `path` may already carry a query string. */
export function Paged<T = any>({ path, every, head, row, empty }: {
  path: string;
  every?: number;
  head: string[];
  row: (item: T, reload: () => Promise<void>) => ReactNode;
  empty?: string;
}) {
  const [at, setAt] = useState({ path, page: 1 });
  const page = at.path === path ? at.page : 1;
  const url = `${path}${path.includes('?') ? '&' : '?'}page=${page}`;
  const list = useLoad(() => apiPage<T>(url), url, every);
  if (list.loading) return <Loading />;
  return (
    <>
      {list.error && <ErrorBox message={list.error} retry={list.reload} />}
      {list.data && <Table head={head} empty={empty}>{list.data.data.map((item) => row(item, list.reload))}</Table>}
      {list.data && <Pager {...list.data.meta} onChange={(p) => setAt({ path, page: p })} />}
    </>
  );
}

/** A plain (unpaginated) list, plus a helper that runs a change and reloads. */
export function useList<T = any>(path: string, every?: number) {
  const { attempt } = useApp();
  const list = useLoad(() => api<T>(path), path, every);
  const change = async (action: () => Promise<unknown>, done?: string) => {
    const ok = await attempt(action, done);
    await list.reload();
    return ok;
  };
  return { ...list, change };
}
