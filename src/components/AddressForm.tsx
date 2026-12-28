import { useState, type FormEvent } from 'react';
import { useApp } from '../context';
import { api } from '../lib/api';
import type { Address } from '../lib/types';
import { Modal } from './ui';

export function AddressForm({ address, onClose, onSaved }: { address?: Address; onClose: () => void; onSaved: (a: Address) => void }) {
  const { me, cafe, attempt, toast } = useApp();
  const [point, setPoint] = useState(() => {
    const at = address ?? cafe;
    return at ? { latitude: at.latitude, longitude: at.longitude } : null;
  });
  const [check, setCheck] = useState('');
  const [busy, setBusy] = useState(false);

  const verify = async (p: { latitude: number; longitude: number }) => {
    setPoint(p);
    const r = await api('/delivery/check', { method: 'POST', body: p }).catch(() => null);
    setCheck(!r ? '' : r.isDeliverable ? `We deliver here, in about ${r.etaMinutes} minutes.` : `This spot is outside our ${r.maxDeliveryKm} km delivery area.`);
  };

  const locate = () =>
    navigator.geolocation.getCurrentPosition(
      (p) => void verify({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
      () => toast('Could not read your location. Enter the coordinates instead.', 'error'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );

  const manual = (value: string) => {
    const [latitude, longitude] = value.split(',').map((s) => Number(s.trim()));
    if (value.includes(',') && Math.abs(latitude!) <= 90 && Math.abs(longitude!) <= 180 && latitude && longitude) void verify({ latitude, longitude });
    else setPoint(null);
  };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!point) return toast('Set the delivery location first', 'error');
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const optional = (v?: string) => v?.trim() || (address ? null : undefined);
    const body = {
      label: f.label?.trim() || undefined,
      contactName: f.contactName,
      contactPhone: f.contactPhone!.replace(/[\s-]/g, ''),
      line1: f.line1,
      line2: optional(f.line2),
      landmark: optional(f.landmark),
      city: f.city,
      state: f.state,
      pincode: f.pincode,
      instructions: optional(f.instructions),
      ...point,
    };
    setBusy(true);
    await attempt(async () => {
      onSaved(await api<Address>(address ? `/addresses/${address.id}` : '/addresses', { method: address ? 'PATCH' : 'POST', body }));
      onClose();
    }, 'Address saved');
    setBusy(false);
  };

  const field = (name: keyof Address, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, fallback = '') => (
    <label className="field">
      {label}
      <input name={name} defaultValue={(address?.[name] as string) ?? fallback} maxLength={200} {...props} />
    </label>
  );

  return (
    <Modal title={address ? 'Edit address' : 'Add address'} onClose={onClose}>
      <form onSubmit={submit} className="form">
        <div className="location">
          <b>Delivery location</b>
          <div className="row wrap">
            <button type="button" className="btn ghost sm" onClick={locate}>Use my current location</button>
            <input
              aria-label="Latitude, longitude"
              placeholder="or paste latitude, longitude"
              value={undefined}
              onChange={(e) => manual(e.target.value)}
            />
          </div>
          <small className="muted">{point ? `Pinned at ${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)}. ${check}` : 'We need this to work out the distance and fee.'}</small>
        </div>
        <div className="two">
          {field('contactName', 'Name', { required: true, maxLength: 100 }, me?.name)}
          {field('contactPhone', 'Phone', { required: true, type: 'tel' }, me?.phone ?? '')}
        </div>
        {field('line1', 'Flat, house no., street', { required: true })}
        {field('line2', 'Area (optional)')}
        {field('landmark', 'Landmark (optional)')}
        <div className="three">
          {field('city', 'City', { required: true, maxLength: 100 }, cafe?.city)}
          {field('state', 'State', { required: true, maxLength: 100 }, cafe?.state)}
          {field('pincode', 'PIN code', { required: true, pattern: '[1-9][0-9]{5}', inputMode: 'numeric' })}
        </div>
        <div className="two">
          {field('label', 'Label', { placeholder: 'Home, Work', maxLength: 30 })}
          {field('instructions', 'Instructions (optional)', { maxLength: 300 })}
        </div>
        <button className="btn" disabled={busy}>Save address</button>
      </form>
    </Modal>
  );
}
