import { SplashScreen } from '@/app/SplashScreen/SplashScreen';
import { useSessionStore } from '@/store/use-session-store';

import { PrivateRoutes } from './PrivateRoutes';
import { PublicRoutes } from './PublicRoutes';

// Escolhe o conjunto de rotas pelo status da sessão (sem porteiro: qualquer conta é cliente)
export function RootRouter() {
  const status = useSessionStore((state) => state.status);
  if (status === 'unknown') return <SplashScreen />;
  if (status === 'unauthenticated') return <PublicRoutes />;
  return <PrivateRoutes />;
}
