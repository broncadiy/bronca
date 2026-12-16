import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';

/** Forgotten password: a recovery code sets a new one. There is no email, so the codes are the only way back in. */
export default function RecoverPage() {
  const [login, setLogin] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setPending(true);
    try {
      await api.recover(login, code, password);
      setDone(true);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  };

  if (done) {
    return (
      <div className="card auth" role="status">
        <h1>Contrasenya canviada</h1>
        <p className="muted">S'han tancat totes les sessions obertes, i aquest codi de recuperació ja no es pot tornar a fer servir.</p>
        <Link to="/login" className="button">Entra</Link>
      </div>
    );
  }

  return (
    <form className="card auth" onSubmit={submit} aria-busy={pending}>
      <h1>Recupera la contrasenya</h1>
      <p className="muted small">
        Fes servir un dels codis de recuperació que vas guardar des de la pàgina del teu compte. Sense cap codi, no es pot recuperar.
      </p>
      <label>
        Nom d'usuari o correu
        <input value={login} onChange={(e) => setLogin(e.target.value)} required autoFocus />
      </label>
      <label>
        Codi de recuperació
        <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="XXXX-XXXX" />
      </label>
      <label>
        Contrasenya nova
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
      </label>
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        {pending ? 'Canviant…' : 'Canvia la contrasenya'}
      </button>
      <Link to="/login" className="ghost button">Torna a entrar</Link>
    </form>
  );
}
