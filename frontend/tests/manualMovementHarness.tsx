import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ManualMovement, type ManualMovementAttempt } from '../src/ManualMovement';

const requests: string[] = [];
const saved = new Map<string, number>();
let refreshes = 0;

window.fetch = async (input, init) => {
  const url = String(input);
  if (url.endsWith('/accounts/')) {
    return Response.json({ accounts: [{ id: 7, name: 'Caja', connection_id: null, balance_date: '2020-01-01' }], can_import: true });
  }
  if (url.endsWith('/csrf/')) return Response.json({ csrfToken: 'test-token' });
  if (!url.endsWith('/movements/') || init?.method !== 'POST') throw new Error(`Unexpected URL: ${url}`);

  const body = String(init.body);
  requests.push(body);
  const { request_id: id } = JSON.parse(body);
  if (requests.length === 1) {
    saved.set(id, 41);
    throw new TypeError('Simulated connection loss after save');
  }
  if (requests.length === 2) return Response.json({ detail: 'Sesión rechazada' }, { status: 403 });
  const existing = saved.get(id);
  if (!existing) throw new Error('The retry used a new identifier');
  return Response.json({ id: existing, created: false });
};

async function waitFor<T>(read: () => T | null | undefined | false): Promise<T> {
  for (let count = 0; count < 150; count++) {
    const value = read();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  throw new Error('Expected browser state did not appear');
}

async function exercise() {
  const input = (name: string) => document.querySelector<HTMLInputElement>(`input[name="${name}"]`);
  const button = (label: string) => [...document.querySelectorAll('button')]
    .find(element => element.textContent === label && !element.disabled);

  (await waitFor(() => input('amount'))).value = '100.25';
  (await waitFor(() => input('description'))).value = 'Venta de prueba';
  (await waitFor(() => button('Guardar movimiento'))).click();
  await waitFor(() => button('Reintentar guardado'));
  (await waitFor(() => button('Cambiar empresa'))).click();
  await waitFor(() => button('Guardar movimiento'));
  (await waitFor(() => button('Cambiar empresa'))).click();
  (await waitFor(() => button('Reintentar guardado'))).click();
  await waitFor(() => document.querySelector('[role="alert"]')?.textContent === 'Sesión rechazada');
  if (!input('amount')?.matches(':disabled')) throw new Error('The pending movement was editable');
  (await waitFor(() => button('Reintentar guardado'))).click();
  await waitFor(() => button('Guardar movimiento'));
  if (requests.length !== 3 || new Set(requests).size !== 1 || saved.size !== 1 || refreshes !== 1) {
    throw new Error('Expected one stored movement and one refresh from three identical requests');
  }
}

function Harness() {
  const [company, setCompany] = useState('1');
  const [attempts] = useState(() => new Map<string, ManualMovementAttempt>());
  const [, refresh] = useState(0);
  return <>
    <button onClick={() => setCompany(value => value === '1' ? '2' : '1')}>Cambiar empresa</button>
    <ManualMovement key={company} company={company} revision={0} attempts={attempts}
      onAttemptChanged={() => refresh(value => value + 1)} onChanged={() => { refreshes++; }} />
  </>;
}

createRoot(document.getElementById('root')!).render(<Harness />);
const output = document.getElementById('result')!;
void exercise().then(() => { output.textContent = 'PASS'; }, error => { output.textContent = `FAIL: ${error.message}`; });
