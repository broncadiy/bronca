import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, RequireAdmin, RequireAuth } from './auth';
import { useAuth } from './auth-context';
import ServerStatus from './components/ServerStatus';
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RecoverPage from './pages/RecoverPage';

// Pages only signed-in users need load on demand, so visitors download less.
const AccountPage = lazy(() => import('./pages/AccountPage'));
const MembersPage = lazy(() => import('./pages/MembersPage'));

function Header() {
  const { user, logout } = useAuth();
  const onLoginPage = useLocation().pathname === '/login';
  return (
    <header className="header">
      <Link to="/" className="brand">Bronca</Link>
      <nav className="nav" aria-label="Principal">
        <NavLink to="/" end>Inici</NavLink>
        {user?.role === 'admin' && <NavLink to="/admin/membres">Membres</NavLink>}
      </nav>
      {user ? (
        <div className="row">
          <Link to="/compte" className="muted" title="El meu compte">{user.username}</Link>
          <button className="ghost" onClick={logout}>Surt</button>
        </div>
      ) : (
        !onLoginPage && <Link to="/login" className="ghost button">Entra</Link>
      )}
    </header>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Header />
        <main className="main">
          <ServerStatus />
          <Suspense fallback={<p className="muted center">Carregant…</p>}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/recuperar" element={<RecoverPage />} />
              <Route path="/compte" element={<RequireAuth><AccountPage /></RequireAuth>} />
              <Route path="/admin/membres" element={<RequireAdmin><MembersPage /></RequireAdmin>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
        <footer className="footer muted">Bronca · Associació cultural · Lleida</footer>
      </AuthProvider>
    </BrowserRouter>
  );
}
