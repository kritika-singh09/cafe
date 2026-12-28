import { useEffect, useRef, type ReactNode } from 'react';
import type { FoodType, OrderStatus } from '../lib/types';
import { statusLabel, words } from '../lib/format';
import { Icon } from './Art';

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? 'modal wide' : 'modal'}
      onCancel={(e) => (e.preventDefault(), onClose())}
      onMouseDown={(e) => e.target === ref.current && onClose()}
    >
      <div className="modal-body">
        <header className="row between">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export const Loading = () => <div className="state"><span className="spinner" aria-label="Loading" /></div>;
export const Empty = ({ title, children }: { title: string; children?: ReactNode }) => (
  <div className="state">
    <h3>{title}</h3>
    {children}
  </div>
);
export const ErrorBox = ({ message, retry }: { message: string; retry?: () => void }) => (
  <div className="alert error" role="alert">
    {message} {retry && <button className="link" onClick={retry}>Retry</button>}
  </div>
);

export const FoodMark = ({ type }: { type: FoodType }) => <span className={`mark ${type}`} title={words(type)} aria-label={words(type)} />;
export const Status = ({ status }: { status: OrderStatus }) => <span className={`badge s-${status}`}>{statusLabel[status]}</span>;

export function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="row center pager">
      <button className="btn ghost sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span className="muted">Page {page} of {totalPages}</span>
      <button className="btn ghost sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}
