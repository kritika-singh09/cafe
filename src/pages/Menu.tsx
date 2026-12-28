import { useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { words } from '../lib/format';
import { useLoad } from '../lib/hooks';
import type { Category, FoodType } from '../lib/types';
import { ProductCard } from '../components/ProductCard';
import { Empty, ErrorBox, Loading } from '../components/ui';

export default function Menu() {
  const menu = useLoad(() => api<Category[]>('/menu'), 'menu', 30_000);
  const [params, setParams] = useSearchParams();
  const category = params.get('category') ?? '';
  const type = params.get('type') ?? '';
  const search = (params.get('search') ?? '').toLowerCase();
  const sort = params.get('sort') ?? '';

  const set = (key: string, value: string) =>
    setParams((p) => {
      if (value) p.set(key, value);
      else p.delete(key);
      return p;
    }, { replace: true });

  if (menu.loading) return <Loading />;
  if (!menu.data) return <div className="container section"><ErrorBox message={menu.error!} retry={menu.reload} /></div>;

  const price = (p: Category['products'][number]) => Math.min(...p.variants.map((v) => v.pricePaise));
  const shown = menu.data
    .filter((c) => !category || c.id === category)
    .map((c) => ({
      ...c,
      products: c.products
        .filter(
          (p) =>
            (!type || p.foodType === (type as FoodType)) &&
            (!search || [p.name, p.description ?? '', ...p.tags].some((s) => s.toLowerCase().includes(search))),
        )
        .sort((a, b) =>
          sort === 'low' ? price(a) - price(b) : sort === 'high' ? price(b) - price(a) : sort === 'rating' ? (b.rating.average ?? 0) - (a.rating.average ?? 0) : 0,
        ),
    }))
    .filter((c) => c.products.length);

  return (
    <div className="container section side-layout">
      <aside className="side">
        <button className={!category ? 'active' : ''} onClick={() => set('category', '')}>All dishes</button>
        {menu.data.filter((c) => c.products.length).map((c) => (
          <button key={c.id} className={category === c.id ? 'active' : ''} onClick={() => set('category', c.id)}>{c.name}</button>
        ))}
      </aside>
      <div>
        <div className="row wrap between filters">
          <div className="row wrap">
            {['', 'VEG', 'NON_VEG', 'EGG'].map((t) => (
              <button key={t} className={type === t ? 'chip active' : 'chip'} onClick={() => set('type', t)}>{t ? words(t) : 'All'}</button>
            ))}
            {search && <button className="chip active" onClick={() => set('search', '')}>“{params.get('search')}” ✕</button>}
          </div>
          <select value={sort} onChange={(e) => set('sort', e.target.value)} aria-label="Sort by">
            <option value="">Recommended</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="rating">Top rated</option>
          </select>
        </div>
        {!shown.length && <Empty title="Nothing matches">Try a different search or filter.</Empty>}
        {shown.map((c) => (
          <section key={c.id}>
            <h2>{c.name}</h2>
            {c.description && <p className="muted">{c.description}</p>}
            <div className="grid">{c.products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
          </section>
        ))}
      </div>
    </div>
  );
}
