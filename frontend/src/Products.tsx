import { useEffect, useState, type FormEvent } from 'react';
import { exactCop } from './balanceHistory';
import { getCsrf } from './csrf';

type Product = {
  id: number; name: string; price: string; cost: string; quantity: number; revenue: string; profit: string;
};
type Catalog = {
  products: Product[]; can_edit: boolean; revenue: string; costs: string; profit: string;
};

export default function Products({ company }: { company: string }) {
  const base = `/api/companies/${company}/products/`;
  const [data, setData] = useState<Catalog | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(base, { signal: controller.signal });
        if (!response.ok) throw new Error();
        setData(await response.json());
      } catch {
        if (!controller.signal.aborted) setError('No se pudo cargar el catálogo.');
      }
    }
    void load();
    return () => controller.abort();
  }, [base, revision]);

  async function save(event: FormEvent<HTMLFormElement>, product?: Product) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setBusy(true); setError(''); setNotice('');
    try {
      const { csrfToken } = await getCsrf();
      const response = await fetch(product ? `${base}${product.id}/` : base, {
        method: product ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken },
        body: JSON.stringify(values),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || 'Revisa el nombre, los importes y las unidades.');
      setData(result);
      if (!product) form.reset();
      setNotice(product ? `Unidades actualizadas para ${product.name}.` : 'Producto agregado al catálogo.');
    } catch (err) {
      setError(err instanceof Error && !(err instanceof TypeError) ? err.message : 'No se pudo guardar. Comprueba la conexión.');
    } finally { setBusy(false); }
  }

  return <>
    {error && <p className="error" role="alert">{error} {!data && <button onClick={() => { setError(''); setRevision(n => n + 1); }}>Reintentar</button>}</p>}
    {!data && !error && <p role="status">Cargando catálogo…</p>}
    {data && <>
      <section className="cards" aria-label="Resultado de las ventas">
        <article><p>Ingresos por ventas</p><strong>{exactCop(data.revenue)}</strong><small>COP</small></article>
        <article><p>Costo de los productos vendidos</p><strong>{exactCop(data.costs)}</strong><small>COP</small></article>
        <article><p>Ganancia bruta</p><strong className={data.profit.startsWith('-') ? 'negative' : 'positive'}>{exactCop(data.profit)}</strong><small>Antes de gastos e impuestos</small></article>
      </section>
      {data.can_edit && <section className="panel"><h2>Agregar producto</h2>
        <form className="obligation-form" onSubmit={event => save(event)}>
          <label>Nombre del producto<input name="name" required maxLength={120} /></label>
          <label>Precio de venta unitario (COP)<input type="number" name="price" min="0" max="999999999999.99" step="0.01" required /></label>
          <label>Costo unitario (COP)<input type="number" name="cost" min="0" max="999999999999.99" step="0.01" required /></label>
          <label>Unidades vendidas<input type="number" name="quantity" min="0" max="2147483647" step="1" defaultValue="0" required /></label>
          <button disabled={busy}>Agregar producto</button>
        </form>
      </section>}
      {notice && <p role="status">{notice}</p>}
      <section className="panel"><h2>Catálogo de productos</h2>
        {data.can_edit && <p>Actualiza el total de unidades vendidas de cada producto. Los importes se recalculan al guardar.</p>}
        {!data.products.length ? <p>Todavía no hay productos registrados.</p> : <div className="table-wrap"><table>
          <thead><tr><th>Producto</th><th>Precio unitario</th><th>Costo unitario</th><th>Unidades vendidas</th><th>Ingresos</th><th>Ganancia bruta</th></tr></thead>
          <tbody>{data.products.map(product => <tr key={product.id}>
            <th scope="row">{product.name}</th><td>{exactCop(product.price)}</td><td>{exactCop(product.cost)}</td>
            <td>{data.can_edit ? <form className="toolbar" onSubmit={event => save(event, product)}>
              <input aria-label={`Unidades vendidas de ${product.name}`} type="number" name="quantity" min="0" max="2147483647" step="1" defaultValue={product.quantity} required />
              <button className="secondary" disabled={busy} aria-label={`Guardar cantidad de ${product.name}`}>Guardar</button>
            </form> : product.quantity}</td>
            <td>{exactCop(product.revenue)}</td><td>{exactCop(product.profit)}</td>
          </tr>)}</tbody>
        </table></div>}
      </section>
    </>}
  </>;
}
