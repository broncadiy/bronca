import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../auth-context';

/** After this long without an answer, explain that the free-tier API is waking up. */
const SLOW_REQUEST_MS = 3000;

export default function LoginPage() {
  const { user, login, completeLogin } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  // Set once the password was right but the account also needs a two-factor code.
  const [ticket, setTicket] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [slow, setSlow] = useState(false);

  // The API sleeps when idle on the free tier. Waking it now means it is usually
  // ready by the time the form is filled in. The result itself is not needed.
  useEffect(() => {
    void api.health().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!pending) return;
    const timer = setTimeout(() => setSlow(true), SLOW_REQUEST_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [pending]);

  if (user) return <Navigate to="/" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      if (ticket) {
        await completeLogin(ticket, code);
      } else {
        if (mode === 'register') await api.register(username, email, password);
        const challenge = await login(username, password);
        if (challenge) setTicket(challenge.ticket);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  };

  const idleLabel = mode === 'login' ? 'Entra' : 'Crea el compte';
  const pendingLabel = mode === 'login' ? 'Entrant…' : 'Creant el compte…';

  if (ticket) {
    return (
      <form className="card auth" onSubmit={submit} aria-busy={pending}>
        <h1>Verificació en dos passos</h1>
        <p className="muted small">Escriu el codi de 6 xifres de l'app d'autenticació, o un dels teus codis de recuperació.</p>
        <label>
          Codi
          <input value={code} onChange={(e) => setCode(e.target.value)} required autoFocus autoComplete="one-time-code" />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={pending}>
          {pending && <span className="spinner" aria-hidden="true" />}
          {pending ? 'Comprovant…' : 'Verifica'}
        </button>
        <button type="button" className="ghost" onClick={() => { setTicket(null); setCode(''); setError(''); }}>Enrere</button>
      </form>
    );
  }

  return (
    <form className="card auth" onSubmit={submit} aria-busy={pending}>
      <h1>{mode === 'login' ? 'Entra' : 'Crea un compte'}</h1>
      <label>
        {mode === 'login' ? "Nom d'usuari o correu" : "Nom d'usuari"}
        <input value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus />
      </label>
      {mode === 'register' && (
        <label>
          Correu electrònic
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
      )}
      <label>
        Contrasenya
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : undefined} />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? pendingLabel : idleLabel}
      </button>
      {slow && (
        <p className="muted small" role="status">
          Despertant el servidor. Amb l'allotjament gratuït, la primera vegada pot trigar fins a un minut.
        </p>
      )}
      <button type="button" className="ghost" disabled={pending} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'No tens compte? Crea-ne un' : 'Ja tens compte? Entra'}
      </button>
      {mode === 'login' && <Link to="/recuperar" className="muted small center">Has oblidat la contrasenya?</Link>}
    </form>
  );
}
