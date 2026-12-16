import { useEffect, useState } from 'react';
import { api, type Member, type Role } from '../api/client';
import { useAuth } from '../auth-context';

const ROLE_NAMES: Record<Role, string> = { admin: 'Administració', member: 'Membre' };

/** Admins only: every account, and who can edit the site. */
export default function MembersPage() {
  const { user } = useAuth();
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.listUsers().then(setMembers).catch((e: Error) => setError(e.message));
  }, []);

  const changeRole = async (member: Member, role: Role) => {
    setError('');
    try {
      const updated = await api.changeRole(member.id, role);
      setMembers((all) => all!.map((m) => (m.id === updated.id ? updated : m)));
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <div className="stack">
      <h1>Membres</h1>
      <p className="muted small">
        Els membres poden comentar i fer comandes. L&apos;administració també publica contingut i gestiona la botiga.
      </p>
      {error && <p className="error" role="alert">{error}</p>}
      {!members && !error && <p className="muted">Carregant…</p>}
      {members && (
        <div className="card table-scroll">
          <table>
            <thead>
              <tr><th>Usuari</th><th>Correu</th><th>Alta</th><th>Rol</th></tr>
            </thead>
            <tbody>
              {members.map((m) => (
                <tr key={m.id}>
                  <td>{m.username}</td>
                  <td>{m.email}</td>
                  <td>{new Date(m.created_at).toLocaleDateString('ca')}</td>
                  <td>
                    <select
                      aria-label={`Rol de ${m.username}`}
                      value={m.role}
                      disabled={m.id === user!.id}
                      title={m.id === user!.id ? 'No pots canviar el teu propi rol' : undefined}
                      onChange={(e) => changeRole(m, e.target.value as Role)}
                    >
                      {(Object.keys(ROLE_NAMES) as Role[]).map((r) => <option key={r} value={r}>{ROLE_NAMES[r]}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
