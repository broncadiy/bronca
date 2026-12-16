import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api/client';
import { useAuth } from '../auth-context';

/** Account security: two-factor authentication with an authenticator app, and recovery codes. */
export default function AccountPage() {
  const { user, reloadUser } = useAuth();
  // Recovery codes are shown once, right after they are created.
  const [codes, setCodes] = useState<string[] | null>(null);

  const showCodes = async (created: string[]) => {
    setCodes(created);
    await reloadUser();
  };

  return (
    <div className="stack account">
      <div className="row">
        <Link to="/" className="ghost button">←</Link>
        <h2>El meu compte</h2>
      </div>
      <p className="muted">{user!.username} · {user!.email}</p>

      {codes && <RecoveryCodes codes={codes} onDone={() => setCodes(null)} />}

      <section className="card stack">
        <div className="row between wrap">
          <h3>Verificació en dos passos</h3>
          <span className={user!.two_factor_enabled ? 'badge-on' : 'muted'}>{user!.two_factor_enabled ? 'Activada' : 'Desactivada'}</span>
        </div>
        <p className="muted small">
          En entrar, també et demanarem un codi de 6 xifres d'una app d'autenticació del mòbil, com Google
          Authenticator, Microsoft Authenticator o Authy. Així, amb només la contrasenya ningú pot entrar al teu compte.
        </p>
        {user!.two_factor_enabled
          ? <TurnOff onDone={reloadUser} />
          : <SetUp onEnabled={showCodes} />}
      </section>

      <section className="card stack">
        <h3>Codis de recuperació</h3>
        <p className="muted small">
          Codis d&apos;un sol ús per recuperar la contrasenya si l&apos;oblides, o per entrar sense el mòbil. Guarda&apos;ls en un
          lloc segur: no enviem correus, així que sense aquests codis una contrasenya oblidada no es pot recuperar.
        </p>
        <p><strong>{user!.recovery_codes_left}</strong> codis sense fer servir.</p>
        <PasswordAction
          label={user!.recovery_codes_left > 0 ? 'Genera codis nous' : 'Genera codis'}
          note={user!.recovery_codes_left > 0 ? 'Els codis actuals deixaran de funcionar.' : ''}
          run={async (password) => showCodes((await api.generateRecoveryCodes(password)).recovery_codes)}
        />
      </section>
    </div>
  );
}

/** Asks for the password before a sensitive change, then runs it. */
function PasswordAction({ label, note, run }: { label: string; note: string; run: (password: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  if (!open) return <button className="ghost" onClick={() => setOpen(true)}>{label}</button>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await run(password);
      setOpen(false);
      setPassword('');
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <form className="stack tight" onSubmit={submit}>
      <label>Confirma-ho amb la teva contrasenya{note && ` · ${note}`}
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
      </label>
      {error && <p className="error small">{error}</p>}
      <div className="row">
        <button type="submit">{label}</button>
        <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel·la</button>
      </div>
    </form>
  );
}

function SetUp({ onEnabled }: { onEnabled: (codes: string[]) => Promise<void> }) {
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);

  if (!setup) return <PasswordAction label="Configura-la" note="" run={async (password) => setSetup(await api.setupTwoFactor(password))} />;

  return (
    <div className="stack">
      <ol className="setup-steps">
        <li>Obre l&apos;app d&apos;autenticació i escaneja aquest codi QR.</li>
        <li>Després escriu el codi de 6 xifres que et mostri.</li>
      </ol>
      <div className="row wrap qr-row">
        <div className="qr"><QRCodeSVG value={setup.uri} size={168} marginSize={2} title="Codi QR de verificació en dos passos" /></div>
        <div className="stack tight">
          <span className="muted small">No el pots escanejar? Escriu aquesta clau a l&apos;app:</span>
          <code className="secret">{setup.secret.match(/.{1,4}/g)!.join(' ')}</code>
        </div>
      </div>
      <CodeForm
        label="Activa-la"
        run={async (code) => onEnabled((await api.enableTwoFactor(code)).recovery_codes)}
      />
    </div>
  );
}

function TurnOff({ onDone }: { onDone: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  if (!open) return <button className="ghost" onClick={() => setOpen(true)}>Desactiva-la</button>;
  return <CodeForm label="Desactiva-la" run={async (code) => { await api.disableTwoFactor(code); await onDone(); }} />;
}

function CodeForm({ label, run }: { label: string; run: (code: string) => Promise<void> }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await run(code);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  return (
    <form className="stack tight" onSubmit={submit}>
      <label>Codi de l&apos;app
        <input value={code} onChange={(e) => setCode(e.target.value)} required autoFocus autoComplete="one-time-code" inputMode="numeric" />
      </label>
      {error && <p className="error small">{error}</p>}
      <div className="row"><button type="submit">{label}</button></div>
    </form>
  );
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = codes.join('\n');
  const download = `data:text/plain;charset=utf-8,${encodeURIComponent(`Codis de recuperació de Bronca\n\n${text}\n`)}`;
  return (
    <section className="card stack codes-card" role="status">
      <h3>Guarda els codis de recuperació</h3>
      <p className="small">Només es mostren aquesta vegada, i cada un funciona una sola vegada.</p>
      <ul className="recovery-codes">{codes.map((c) => <li key={c}><code>{c}</code></li>)}</ul>
      <div className="row wrap">
        <button className="ghost" onClick={async () => { await navigator.clipboard.writeText(text); setCopied(true); }}>
          {copied ? 'Copiats' : 'Copia'}
        </button>
        <a className="ghost button" href={download} download="bronca-codis-recuperacio.txt">Descarrega</a>
        <button onClick={onDone}>Ja els he guardat</button>
      </div>
    </section>
  );
}
