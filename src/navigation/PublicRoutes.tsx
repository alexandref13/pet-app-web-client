import { Navigate, Route, Routes } from 'react-router';

import { LoginPage } from '@/modules/auth/presentation/pages/LoginPage/LoginPage';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage/RegisterPage';

import { paths } from './paths';

// Rotas sem sessão: entrar e criar conta; qualquer outro caminho vai para entrar.
// (Explorar e perfil da loja abertos sem login é decisão pendente: ver tasks/BACKLOG.md.)
export function PublicRoutes() {
  return (
    <Routes>
      <Route path={paths.login} element={<LoginPage />} />
      <Route path={paths.register} element={<RegisterPage />} />
      <Route path="*" element={<Navigate to={paths.login} replace />} />
    </Routes>
  );
}
