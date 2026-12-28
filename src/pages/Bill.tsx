import { money } from '../lib/format';
import type { Amounts } from '../lib/types';

export function Bill({ amounts: a }: { amounts: Amounts }) {
  const rows: [string, number][] = [
    ['Items', a.subtotalPaise],
    ['Discount', -a.discountPaise],
    ['Packaging', a.packagingFeePaise],
    ['Delivery', a.deliveryFeePaise],
    ['Delivery discount', -a.deliveryDiscountPaise],
    ['Tax', a.taxPaise],
  ];
  return (
    <dl className="bill">
      {rows.filter(([, v]) => v !== 0).map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{v < 0 ? `−${money(-v)}` : money(v)}</dd></div>
      ))}
      <div className="total"><dt>Total</dt><dd>{money(a.totalPaise)}</dd></div>
    </dl>
  );
}
