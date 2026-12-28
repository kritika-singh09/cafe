import { useState } from 'react';
import { api } from '../lib/api';
import { money, words } from '../lib/format';
import { ErrorBox, FoodMark, Loading, Modal } from '../components/ui';
import { FormModal, Paged, Table, useList, type Field } from './shared';

const FOOD: [string, string][] = [['VEG', 'Veg'], ['NON_VEG', 'Non veg'], ['EGG', 'Egg']];
const categoryFields: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'description', label: 'Description', type: 'textarea', nullable: true },
  { name: 'imageUrl', label: 'Image URL (https)', type: 'url', nullable: true },
  { name: 'sortOrder', label: 'Position', type: 'number' },
  { name: 'isActive', label: 'Visible to customers', type: 'checkbox' },
];
const variantFields: Field[] = [
  { name: 'name', label: 'Size name', required: true },
  { name: 'pricePaise', label: 'Price (₹, before tax)', type: 'money', required: true },
  { name: 'isAvailable', label: 'Available', type: 'checkbox' },
];
const groupFields: Field[] = [
  { name: 'name', label: 'Group name', required: true },
  { name: 'minSelect', label: 'Minimum choices', type: 'number', required: true },
  { name: 'maxSelect', label: 'Maximum choices', type: 'number', required: true },
];
const addOnFields: Field[] = [
  { name: 'name', label: 'Name', required: true },
  { name: 'pricePaise', label: 'Price (₹)', type: 'money', required: true },
  { name: 'foodType', label: 'Type', type: 'select', options: FOOD },
  { name: 'isAvailable', label: 'Available', type: 'checkbox' },
];

type Edit = { title: string; fields: Field[]; initial?: any; save: (v: any) => Promise<unknown> };
const send = (method: 'POST' | 'PATCH' | 'PUT' | 'DELETE', path: string, body?: unknown) => api(path, { method, body });

export default function MenuAdmin() {
  const [tab, setTab] = useState('Dishes');
  return (
    <>
      <h1>Menu</h1>
      <div className="row filters">
        {['Dishes', 'Categories', 'Add-ons'].map((t) => <button key={t} className={tab === t ? 'chip active' : 'chip'} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      {tab === 'Dishes' ? <Dishes /> : tab === 'Categories' ? <Categories /> : <AddOns />}
    </>
  );
}

function Categories() {
  const list = useList<any[]>('/admin/categories');
  const [edit, setEdit] = useState<Edit>();
  if (list.loading) return <Loading />;
  return (
    <>
      {list.error && <ErrorBox message={list.error} />}
      <button className="btn sm" onClick={() => setEdit({ title: 'New category', fields: categoryFields, initial: { isActive: true }, save: (v) => send('POST', '/admin/categories', v) })}>Add category</button>
      <Table head={['Name', 'Dishes', 'Visible', '']}>
        {(list.data ?? []).map((c) => (
          <tr key={c.id}>
            <td>{c.name}</td>
            <td>{c._count.products}</td>
            <td>{c.isActive ? 'Yes' : 'No'}</td>
            <td className="actions">
              <button className="link" onClick={() => setEdit({ title: c.name, fields: categoryFields, initial: c, save: (v) => send('PATCH', `/admin/categories/${c.id}`, v) })}>Edit</button>
              <button className="link danger" onClick={() => confirm(`Delete ${c.name}?`) && list.change(() => send('DELETE', `/admin/categories/${c.id}`), 'Deleted')}>Delete</button>
            </td>
          </tr>
        ))}
      </Table>
      {edit && <FormModal {...edit} onClose={() => setEdit(undefined)} onSubmit={async (v) => { await edit.save(v); await list.reload(); }} />}
    </>
  );
}

function Dishes() {
  const categories = useList<any[]>('/admin/categories');
  const groups = useList<any[]>('/admin/add-on-groups');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<{ id: string | null; reload: () => Promise<void> }>();
  const [version, setVersion] = useState(0);
  const path = `/admin/products?limit=20&search=${encodeURIComponent(search.trim())}`;
  const names = new Map(categories.data?.map((c) => [c.id, c.name]));

  return (
    <>
      <div className="row wrap between filters">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search dishes" aria-label="Search dishes" />
        <button className="btn sm" disabled={!categories.data?.length} onClick={() => setEditing({ id: null, reload: async () => setVersion((v) => v + 1) })}>Add dish</button>
      </div>
      {categories.data && !categories.data.length && <p className="alert">Create a category first.</p>}
      <Paged
        key={version}
        path={search.trim() ? path : '/admin/products?limit=20'}
        head={['Dish', 'Category', 'Price', 'Available', '']}
        row={(p: any, reload) => (
          <tr key={p.id}>
            <td><FoodMark type={p.foodType} /> {p.name}{p.isFeatured && <span className="badge">Bestseller</span>}</td>
            <td>{names.get(p.categoryId)}</td>
            <td>{p.variants.map((v: any) => money(v.pricePaise)).join(' / ')}</td>
            <td>
              <input
                type="checkbox" checked={p.isAvailable} aria-label={`${p.name} available`}
                onChange={async (e) => { await categories.change(() => send('PATCH', `/admin/products/${p.id}`, { isAvailable: e.target.checked })); await reload(); }}
              />
            </td>
            <td className="actions"><button className="link" onClick={() => setEditing({ id: p.id, reload })}>Edit</button></td>
          </tr>
        )}
      />
      {editing && categories.data && (
        <DishEditor
          id={editing.id}
          categories={categories.data}
          groups={groups.data ?? []}
          onClose={() => (void editing.reload(), setEditing(undefined))}
        />
      )}
    </>
  );
}

function DishEditor({ id, categories, groups, onClose }: { id: string | null; categories: any[]; groups: any[]; onClose: () => void }) {
  const fields: Field[] = [
    { name: 'name', label: 'Name', required: true },
    { name: 'categoryId', label: 'Category', type: 'select', options: categories.map((c) => [c.id, c.name]) },
    { name: 'foodType', label: 'Type', type: 'select', options: FOOD },
    { name: 'description', label: 'Description', type: 'textarea', nullable: true },
    { name: 'imageUrl', label: 'Image URL (https)', type: 'url', nullable: true },
    { name: 'taxRateBps', label: 'Tax %', type: 'percent' },
    { name: 'sortOrder', label: 'Position', type: 'number' },
    { name: 'isFeatured', label: 'Show as bestseller', type: 'checkbox' },
    { name: 'isAvailable', label: 'Available', type: 'checkbox' },
  ];
  if (!id)
    return (
      <FormModal
        title="New dish"
        fields={[...fields, { name: 'price', label: 'Price (₹, before tax)', type: 'money', required: true }]}
        initial={{ isAvailable: true, taxRateBps: 500, foodType: 'VEG' }}
        onClose={onClose}
        onSubmit={({ price, ...v }) => send('POST', '/admin/products', { ...v, variants: [{ name: 'Regular', pricePaise: price }] })}
      />
    );
  return <ExistingDish id={id} fields={fields} groups={groups} onClose={onClose} />;
}

function ExistingDish({ id, fields, groups, onClose }: { id: string; fields: Field[]; groups: any[]; onClose: () => void }) {
  const product = useList(`/admin/products/${id}`);
  const [edit, setEdit] = useState<Edit>();
  const p = product.data;
  if (!p) return <Modal title="Dish" onClose={onClose}><p>{product.error ?? 'Loading…'}</p></Modal>;
  const chosen: string[] = p.addOnGroups.map((g: any) => g.groupId);

  return (
    <Modal title={p.name} onClose={onClose}>
      <button className="btn sm ghost" onClick={() => setEdit({ title: 'Details', fields, initial: p, save: (v) => send('PATCH', `/admin/products/${id}`, v) })}>Edit details</button>
      <h3>Sizes</h3>
      {p.variants.map((v: any) => (
        <div key={v.id} className="row between list-row">
          <span>{v.name}{v.isDefault && <span className="badge">Default</span>}{!v.isAvailable && ' (unavailable)'} · {money(v.pricePaise)}</span>
          <span className="row">
            {!v.isDefault && <button className="link" onClick={() => product.change(() => send('PATCH', `/admin/variants/${v.id}`, { isDefault: true }))}>Make default</button>}
            <button className="link" onClick={() => setEdit({ title: v.name, fields: variantFields, initial: v, save: (b) => send('PATCH', `/admin/variants/${v.id}`, b) })}>Edit</button>
            {p.variants.length > 1 && <button className="link danger" onClick={() => confirm(`Remove ${v.name}?`) && product.change(() => send('DELETE', `/admin/variants/${v.id}`))}>Remove</button>}
          </span>
        </div>
      ))}
      <button className="link" onClick={() => setEdit({ title: 'New size', fields: variantFields, initial: { isAvailable: true }, save: (v) => send('POST', `/admin/products/${id}/variants`, v) })}>Add size</button>
      <h3>Add-on groups</h3>
      {!groups.length && <p className="muted">Create groups under the Add-ons tab.</p>}
      {groups.map((g) => (
        <label key={g.id} className="option">
          <input
            type="checkbox"
            checked={chosen.includes(g.id)}
            onChange={(e) => product.change(() => send('PUT', `/admin/products/${id}/add-on-groups`, { groupIds: e.target.checked ? [...chosen, g.id] : chosen.filter((c) => c !== g.id) }))}
          />
          <span>{g.name}</span>
        </label>
      ))}
      <button
        className="link danger"
        onClick={async () => {
          if (confirm(`Archive ${p.name}? It will be removed from the menu.`) && (await product.change(() => send('DELETE', `/admin/products/${id}`), 'Archived'))) onClose();
        }}
      >
        Archive dish
      </button>
      {edit && <FormModal {...edit} onClose={() => setEdit(undefined)} onSubmit={async (v) => { await edit.save(v); await product.reload(); }} />}
    </Modal>
  );
}

function AddOns() {
  const list = useList<any[]>('/admin/add-on-groups');
  const [edit, setEdit] = useState<Edit>();
  if (list.loading) return <Loading />;
  return (
    <>
      {list.error && <ErrorBox message={list.error} />}
      <button
        className="btn sm"
        onClick={() => setEdit({
          title: 'New add-on group',
          fields: [...groupFields, { name: 'first', label: 'First option name', required: true }, { name: 'price', label: 'First option price (₹)', type: 'money', required: true }],
          initial: { minSelect: 0, maxSelect: 1 },
          save: ({ first, price, ...g }) => send('POST', '/admin/add-on-groups', { ...g, addOns: [{ name: first, pricePaise: price }] }),
        })}
      >
        Add group
      </button>
      {list.data?.map((g) => (
        <section key={g.id} className="card pad">
          <header className="row between wrap">
            <h3>{g.name} <small className="muted">choose {g.minSelect} to {g.maxSelect}</small></h3>
            <span className="row">
              <button className="link" onClick={() => setEdit({ title: g.name, fields: groupFields, initial: g, save: (v) => send('PATCH', `/admin/add-on-groups/${g.id}`, v) })}>Edit</button>
              <button className="link danger" onClick={() => confirm(`Delete ${g.name} and its options?`) && list.change(() => send('DELETE', `/admin/add-on-groups/${g.id}`))}>Delete</button>
            </span>
          </header>
          {g.addOns.map((a: any) => (
            <div key={a.id} className="row between list-row">
              <span><FoodMark type={a.foodType} /> {a.name} · {money(a.pricePaise)}{!a.isAvailable && ' (unavailable)'} <small className="muted">{words(a.foodType)}</small></span>
              <span className="row">
                <button className="link" onClick={() => setEdit({ title: a.name, fields: addOnFields, initial: a, save: (v) => send('PATCH', `/admin/add-ons/${a.id}`, v) })}>Edit</button>
                <button className="link danger" onClick={() => confirm(`Delete ${a.name}?`) && list.change(() => send('DELETE', `/admin/add-ons/${a.id}`))}>Delete</button>
              </span>
            </div>
          ))}
          <button className="link" onClick={() => setEdit({ title: 'New option', fields: addOnFields, initial: { isAvailable: true, foodType: 'VEG' }, save: (v) => send('POST', `/admin/add-on-groups/${g.id}/add-ons`, v) })}>Add option</button>
        </section>
      ))}
      {edit && <FormModal {...edit} onClose={() => setEdit(undefined)} onSubmit={async (v) => { await edit.save(v); await list.reload(); }} />}
    </>
  );
}
