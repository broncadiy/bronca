import { Link } from 'react-router-dom';
import { useAuth } from '../auth-context';

/** The public front page. The sections fill in as the shop, news and community arrive. */
export default function HomePage() {
  const { user } = useAuth();
  return (
    <div className="stack loose">
      <section className="hero stack">
        <h1>Bronca</h1>
        <p className="muted">Associació cultural de Lleida: fanzines, marxandatge, notícies i agenda de cultura local.</p>
        {!user && (
          <p>
            <Link to="/login" className="button">Crea un compte</Link>{' '}
            <span className="muted small">per comentar i fer comandes.</span>
          </p>
        )}
      </section>
      <div className="grid">
        {[
          ['Botiga', 'Fanzines i marxandatge per encarregar i recollir.'],
          ['Notícies i blog', 'Què passa a Bronca i a la cultura de Lleida.'],
          ['Agenda', "Presentacions, fires i activitats d'art i cultura local."],
          ['Comunitat', 'Un espai per comentar i compartir.'],
        ].map(([title, text]) => (
          <section key={title} className="card stack tight coming-soon">
            <h2>{title}</h2>
            <p className="muted small">{text}</p>
            <p className="small">Aviat</p>
          </section>
        ))}
      </div>
    </div>
  );
}
