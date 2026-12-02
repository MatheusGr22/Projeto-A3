
import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAuth } from './auth/RequireAuth';
import { Historico } from './pages/Historico/Historico';
import { Investimentos } from './pages/Investimentos/Investimentos';
import { Login } from './pages/Login/Login';
import { Transacoes } from './pages/Transacoes/Transacoes';

const Home = lazy(() => import('./pages/Home/Home'));

function RouteScrollReset() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);

  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <RouteScrollReset />
      <AuthProvider>
        <Suspense fallback={<div className="auth-loading" role="status">Carregando…</div>}>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
            <Route path="/historico" element={<RequireAuth><Historico /></RequireAuth>} />
            <Route path="/investimentos" element={<RequireAuth><Investimentos /></RequireAuth>} />
            <Route path="/transacoes" element={<RequireAuth><Transacoes /></RequireAuth>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
