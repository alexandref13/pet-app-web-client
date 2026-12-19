import { Outlet } from 'react-router';

import { selectIsAuthenticated, useSessionStore } from '@/store/use-session-store';

import { AfterSignInRedirect } from './AfterSignInRedirect';

// Páginas só de visitante (Entrar, Criar conta, Esqueci a senha): com sessão, decide o destino no lugar da página
export function GuestOnly() {
  const isAuthenticated = useSessionStore(selectIsAuthenticated);
  return isAuthenticated ? <AfterSignInRedirect /> : <Outlet />;
}
