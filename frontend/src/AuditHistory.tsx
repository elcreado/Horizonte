import { FormEvent, useEffect, useState } from 'react';
type Entry = { id: number; created_at: string; username: string; action: string; entity: string; entity_id: string; before: Record<string, unknown>; after: Record<string, unknown> };
type Page = { count: number; next: string | null; previous: string | null; results: Entry[] };
const labels: Record<string, string> = {
  'company.renamed': 'Empresa renombrada', 'membership.added': 'Integrante añadido',
  'membership.removed': 'Acceso retirado', 'membership.role_changed': 'Rol actualizado',
  'transaction.manual_created': 'Movimiento registrado', 'forecast.run_saved': 'Pronóstico guardado',
  'monthly.created': 'Programación creada', 'monthly.cancelled': 'Programación cancelada',
  'merchant.renamed': 'Comercio renombrado', 'merchant.alias_assigned': 'Etiqueta asignada',
  'invoice.confirmed': 'Factura confirmada', 'invoice.obligation_linked': 'Factura vinculada',
  'invoice.duplicate': 'Factura duplicada', 'account.coverage_updated': 'Cobertura actualizada',
  'obligation.reconciled': 'Obligación conciliada', 'obligation.reconciliation_reversed': 'Conciliación revertida',
 'account.balance_updated': 'Saldo actualizado', 'liquidity.threshold_updated': 'Umbral actualizado', 'liquidity.evaluated': 'Evaluación guardada', 'obligation.created': 'Obligación creada', 'obligation.updated': 'Obligación actualizada', 'company.created': 'Empresa creada', 'account.updated': 'Cuenta de usuario actualizada', 'classification.rule_deleted': 'Regla eliminada', 'recurrence.review': 'Recurrencia revisada', 'recurrence.create': 'Obligación recurrente creada', 'recurrence.link': 'Recurrencia vinculada', 'recurrence.unlinked': 'Recurrencia desvinculada' };
const changeFields: Record<string, string> = {
  name: 'Nombre', username: 'Usuario', role: 'Rol', balance: 'Saldo', balance_date: 'Corte',
  amount: 'Valor', due_date: 'Vencimiento', description: 'Descripción', category: 'Categoría',
  display_name: 'Nombre visible', threshold: 'Umbral', email: 'Correo', counterparty: 'Contraparte',
};

function ChangeValues({ values }: { values: Record<string, unknown> }) {
  const roles: Record<string, string> = { owner: 'Propietario', accountant: 'Contador', viewer: 'Consulta' };
  return <dl>{Object.entries(changeFields).map(([key, label]) => {
    const value = values?.[key];
    if (typeof value !== 'string' && typeof value !== 'number') return null;
    return <div key={key}><dt>{label}</dt><dd>{key === 'role' ? roles[value] || 'Integrante' : value}</dd></div>;
  })}</dl>;
}

export function AuditHistory({ company }: { company: string }) {
  const [data, setData] = useState<Page | null>(null); const [page, setPage] = useState(1); const [action, setAction] = useState(''); const [revision, setRevision] = useState(0); const [error, setError] = useState('');
  useEffect(() => {
    const controller = new AbortController(); setData(null); setError('');
    fetch(`/api/companies/${company}/audit/?page=${page}&action=${encodeURIComponent(action)}`, { signal: controller.signal }).then(async response => { const result = await response.json(); if (!response.ok) throw new Error(result.detail || 'No se pudo consultar la auditoría.'); setData(result); }).catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [company, page, action, revision]);
  function filter(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setAction(String(new FormData(event.currentTarget).get('action') || '').trim()); setPage(1); setRevision(n => n + 1); }
  return <section className="panel"><h2>Auditoría de la empresa</h2><p>Registro de los cambios auditados. Disponible para propietario y contador; no incluye todavía todos los accesos ni todas las operaciones de la aplicación.</p><form className="toolbar" onSubmit={filter}><label>Tipo de cambio<select name="action"><option value="">Todos los cambios</option>{Object.entries(labels).map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></label><button>Consultar</button></form>{error && <p className="error" role="alert">{error}</p>}{!data && !error && <p role="status">Cargando auditoría…</p>}{data && <>{!data.count ? <p>No hay registros para este filtro.</p> : <div className="table-wrap"><table><thead><tr><th>Fecha</th><th>Usuario</th><th>Acción</th><th>Detalle</th></tr></thead><tbody>{data.results.map(row => <tr key={row.id}><td>{new Date(row.created_at).toLocaleString('es-CO')}</td><td>{row.username}</td><td>{labels[row.action] || 'Cambio registrado'}</td><td>{Object.keys(changeFields).some(key => row.before?.[key] != null || row.after?.[key] != null) ? <details><summary>Ver cambio</summary><p>Antes</p><ChangeValues values={row.before} /><p>Después</p><ChangeValues values={row.after} /></details> : '—'}</td></tr>)}</tbody></table></div>}<div className="toolbar"><button disabled={!data.previous} onClick={() => setPage(n => n - 1)}>Anterior</button><span>Página {page} · {data.count} cambios</span><button disabled={!data.next} onClick={() => setPage(n => n + 1)}>Siguiente</button></div></>}</section>;
}
