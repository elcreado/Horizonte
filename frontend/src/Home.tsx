import { useState, type ReactNode } from 'react';

const cop = new Intl.NumberFormat('es-CO', {
  style: 'currency', currency: 'COP', maximumFractionDigits: 0,
});

const steps = [
  ['Registra tus movimientos', 'Agrega ingresos y egresos manualmente o importa un archivo CSV o XLSX. Puedes registrar varias operaciones del mismo día.'],
  ['Organiza tus cobros y pagos', 'Agrega vencimientos y programa compromisos mensuales como la nómina o el arriendo.'],
  ['Consulta tu proyección', 'Revisa el saldo estimado a 30, 60 o 90 días y detecta cuándo podría faltar dinero.'],
];

const questions = [
  ['¿Necesito conectar un banco?', 'Puedes llevar tu caja manualmente o importar movimientos en CSV o XLSX.'],
  ['¿Qué fecha puedo poner en un movimiento?', 'El formulario propone la fecha de hoy en Colombia. Puedes elegir una fecha anterior y registrar varias operaciones el mismo día. Para un pago futuro, usa Cobros y pagos.'],
  ['¿Cómo se calcula la proyección?', 'El Resumen parte del saldo declarado al corte, incorpora los movimientos posteriores y combina los compromisos pendientes con un promedio de los movimientos registrados. La estimación depende de la calidad y la cobertura de tus datos.'],
  ['¿Horizonte paga la nómina o el arriendo?', 'La programación mensual registra los vencimientos y los incorpora al escenario de caja. Realiza el pago en tu banco y registra el egreso en Horizonte.'],
  ['¿Quién puede consultar los datos de mi empresa?', 'Los integrantes autorizados acceden a los datos de su empresa según el rol asignado. Puedes revisar los accesos en Empresa y equipo.'],
];

type HomeProps = { authenticated: boolean; themeControl: ReactNode };

export function Home({ authenticated, themeControl }: HomeProps) {
  const [includeRent, setIncludeRent] = useState(false);
  const opening = 1_200_000;
  const collection = 450_000;
  const suppliers = 500_000;
  const rent = 300_000;
  const projection = opening + collection - suppliers - (includeRent ? rent : 0);

  return <>
    <header className="public-header">
      <a className="brand" href="#/" translate="no"><span aria-hidden="true">◈</span> HORIZONTE</a>
      <nav aria-label="Navegación principal">
        <a href="#/como-funciona">Cómo funciona</a>
        <a href="#/preguntas">Preguntas frecuentes</a>
      </nav>
      <div className="public-controls">
        {themeControl}
        <a className="button-link" href={authenticated ? '#/dashboard' : '#/login'}>
          {authenticated ? 'Abrir mi tablero' : 'Iniciar sesión'}
        </a>
      </div>
    </header>
    <main className="home">
      <section className="home-hero" aria-labelledby="home-title">
        <div>
          <p className="eyebrow">GESTIÓN DE CAJA PARA MICROEMPRESAS</p>
          <h1 id="home-title">Planifica tus pagos con <em>claridad.</em></h1>
          <p className="hero-copy">Registra lo que entra y sale, organiza tus compromisos y descubre cómo podría cambiar el saldo de tu negocio.</p>
          <div className="home-actions">
            <a className="button-link" href={authenticated ? '#/dashboard' : '#/register'}>
              {authenticated ? 'Ver mi panorama' : 'Crear mi cuenta'} <span aria-hidden="true">→</span>
            </a>
            <a href="#/como-funciona">Conocer el recorrido</a>
          </div>
        </div>
        <section className="home-preview" aria-labelledby="example-title">
          <p className="eyebrow">EJEMPLO INTERACTIVO · COP</p>
          <h2 id="example-title">Tu caja en los próximos 30 días</h2>
          <dl className="example-ledger">
            <div><dt>Saldo de partida</dt><dd>{cop.format(opening)}</dd></div>
            <div><dt>Cobro a un cliente</dt><dd className="positive">+{cop.format(collection)}</dd></div>
            <div><dt>Pago a proveedores</dt><dd>{cop.format(-suppliers)}</dd></div>
          </dl>
          <label className="example-option">
            <input type="checkbox" checked={includeRent} onChange={event => setIncludeRent(event.target.checked)} />
            Incluir arriendo mensual de {cop.format(rent)}
          </label>
          <div className="preview-note" role="status">
            <span>Saldo proyectado del ejemplo</span>
            <strong>{cop.format(projection)}</strong>
          </div>
          <p className="home-caption">Cifras ilustrativas. Este ejemplo suma cobros y resta pagos. Tu tablero también considera el historial registrado.</p>
        </section>
      </section>

      <section className="home-section" aria-labelledby="como-funciona">
        <p className="eyebrow">TU RUTINA DE CAJA</p>
        <h2 id="como-funciona" tabIndex={-1}>Cómo funciona Horizonte</h2>
        <ol className="home-grid">
          {steps.map(([title, description], index) => <li key={title}>
            <span className="home-step" aria-hidden="true">0{index + 1}</span>
            <h3>{title}</h3><p>{description}</p>
          </li>)}
        </ol>
      </section>

      <section className="home-section home-faq" aria-labelledby="preguntas">
        <h2 id="preguntas" tabIndex={-1}>Preguntas frecuentes</h2>
        {questions.map(([question, answer]) => <details key={question}>
          <summary>{question}</summary><p>{answer}</p>
        </details>)}
      </section>
      <footer><span translate="no">Horizonte</span> · Gestión de liquidez para microempresas</footer>
    </main>
  </>;
}
