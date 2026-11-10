import { createRoot } from 'react-dom/client';
import { ImportPanel } from '../src/ImportPanel';
import { getCsrf } from '../src/csrf';

async function waitFor<T>(read: () => T | null | undefined | false): Promise<T> {
  for (let count = 0; count < 200; count++) {
    const value = read();
    if (value) return value;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error(document.getElementById('root')?.textContent || 'El panel no respondió');
}

async function exercise() {
  const suffix = crypto.randomUUID();
  const password = `Violin!Cloud?Maple${crypto.randomUUID().slice(0, 8)}`;
  const { csrfToken } = await getCsrf();
  const registration = await fetch('/api/auth/register/', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrfToken },
    body: JSON.stringify({
      username: `qa-${suffix}`, email: `${suffix}@example.com`, password, password_confirm: password,
      company_name: 'QA importaciones', nit: suffix.slice(0, 25), account_name: 'Caja',
      opening_balance: '500000.00', balance_date: '2026-09-03',
    }),
  });
  if (registration.status !== 201) throw new Error(`Registro HTTP ${registration.status}: ${await registration.text()}`);
  const { company_id: company } = await registration.json();
  let refreshes = 0;
  const container = document.getElementById('root')!;
  createRoot(container).render(<ImportPanel company={String(company)} revision={0} onChanged={() => { refreshes++; }} />);
  const example = await fetch('/movimientos-ejemplo.csv');
  if (!example.ok) throw new Error('No se pudo descargar la plantilla CSV');
  const file = new File([await example.blob()], 'movimientos-ejemplo.csv', { type: 'text/csv' });

  async function submit(expected: string) {
    const input = await waitFor(() => container.querySelector<HTMLInputElement>('input[type="file"]:enabled'));
    const files = new DataTransfer();
    files.items.add(file);
    input.files = files.files;
    const button = await waitFor(() => container.querySelector<HTMLButtonElement>('form button:enabled'));
    button.click();
    await waitFor(() => container.textContent?.includes(expected));
  }

  await submit('2 movimientos nuevos y 0 duplicados omitidos.');
  await submit('0 movimientos nuevos y 2 duplicados omitidos.');
  const movements = await fetch(`/api/companies/${company}/movements/`);
  if (!movements.ok || (await movements.json()).count !== 2 || refreshes !== 2) {
    throw new Error('Se esperaban dos movimientos y dos actualizaciones del tablero');
  }
}

const output = document.getElementById('result')!;
void exercise().then(() => { output.textContent = 'PASS'; }, error => { output.textContent = `FAIL: ${error.message}`; });
