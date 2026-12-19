import { Navigate, Route, Routes } from 'react-router';

import { ForgotPasswordPage } from '@/modules/auth/presentation/pages/ForgotPasswordPage/ForgotPasswordPage';
import { LoginPage } from '@/modules/auth/presentation/pages/LoginPage/LoginPage';
import { NewPasswordPage } from '@/modules/auth/presentation/pages/NewPasswordPage/NewPasswordPage';
import { PasswordResetFlow } from '@/modules/auth/presentation/pages/PasswordResetFlow/PasswordResetFlow';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage/RegisterPage';
import { ResetCodePage } from '@/modules/auth/presentation/pages/ResetCodePage/ResetCodePage';

import { paths } from './paths';

// Rotas sem sessão: entrar, criar conta e recuperar senha; qualquer outro caminho vai para entrar.
// (Explorar e perfil da loja abertos sem login é decisão pendente: ver tasks/BACKLOG.md.)
export function PublicRoutes() {
  return (
    <Routes>
      <Route path={paths.login} element={<LoginPage />} />
      <Route path={paths.register} element={<RegisterPage />} />
      {/* Recuperar senha: a rota-mãe guarda o reset_token em memória enquanto o usuário está no fluxo */}
      <Route path={paths.forgotPassword} element={<PasswordResetFlow />}>
        <Route index element={<ForgotPasswordPage />} />
        <Route path={paths.resetCode} element={<ResetCodePage />} />
        <Route path={paths.newPassword} element={<NewPasswordPage />} />
      </Route>
      <Route path="*" element={<Navigate to={paths.login} replace />} />
    </Routes>
  );
}
