import { Navigate, Route, Routes } from 'react-router';

import { SplashScreen } from '@/app/SplashScreen/SplashScreen';
import { ForgotPasswordPage } from '@/modules/auth/presentation/pages/ForgotPasswordPage/ForgotPasswordPage';
import { LoginPage } from '@/modules/auth/presentation/pages/LoginPage/LoginPage';
import { NewPasswordPage } from '@/modules/auth/presentation/pages/NewPasswordPage/NewPasswordPage';
import { PasswordResetFlow } from '@/modules/auth/presentation/pages/PasswordResetFlow/PasswordResetFlow';
import { RegisterPage } from '@/modules/auth/presentation/pages/RegisterPage/RegisterPage';
import { ResetCodePage } from '@/modules/auth/presentation/pages/ResetCodePage/ResetCodePage';
import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage/VerifyEmailPage';
import { HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import { useSessionStore } from '@/store/use-session-store';

import { GuestOnly } from './GuestOnly';
import { lazyPage } from './lazy-page';
import { paths } from './paths';
import { PlaceholderPage } from './PlaceholderPage/PlaceholderPage';
import { RequireAccount } from './RequireAccount';
import { SiteLayout } from './SiteLayout/SiteLayout';
import { useGoHomeOnSessionEnd } from './use-go-home-on-session-end';

// Pets (WC-008): um chunk sob demanda; o visitante nunca o baixa (o RequireAccount troca a página pelo convite)
const loadPets = () => import('@/modules/pets/pets-pages');
const PetListPage = lazyPage(loadPets, 'PetListPage');
const PetCreatePage = lazyPage(loadPets, 'PetCreatePage');
const PetDetailPage = lazyPage(loadPets, 'PetDetailPage');
const PetEditPage = lazyPage(loadPets, 'PetEditPage');

// Uma só árvore de rotas (WC-016): sem sessão o site abre como visitante. Guardas trocam no lugar quando a sessão
// muda (login em outra aba, saída, expiração) sem perder a URL. Módulos grandes entram com lazy() quando portados.
export function RootRouter() {
  const status = useSessionStore((state) => state.status);
  useGoHomeOnSessionEnd();
  if (status === 'unknown') return <SplashScreen />;

  return (
    <Routes>
      {/* Só visitante: com sessão, o GuestOnly decide o destino (origem, Confirmar e-mail ou Início) */}
      <Route element={<GuestOnly />}>
        <Route path={paths.login} element={<LoginPage />} />
        <Route path={paths.register} element={<RegisterPage />} />
        {/* Recuperar senha: a rota-mãe guarda o reset_token em memória enquanto o usuário está no fluxo */}
        <Route path={paths.forgotPassword} element={<PasswordResetFlow />}>
          <Route index element={<ForgotPasswordPage />} />
          <Route path={paths.resetCode} element={<ResetCodePage />} />
          <Route path={paths.newPassword} element={<NewPasswordPage />} />
        </Route>
      </Route>
      <Route element={<SiteLayout />}>
        {/* Públicas */}
        <Route path={paths.home} element={<HomePage />} />
        <Route path={paths.explore} element={<PlaceholderPage title="Explorar" icon="search" />} />
        {/* Da conta: o visitante vê o convite no lugar do conteúdo */}
        <Route
          path={paths.agenda}
          element={
            <RequireAccount title="Agenda" reason="agenda">
              <PlaceholderPage title="Agenda" icon="calendar" />
            </RequireAccount>
          }
        />
        <Route
          path={paths.pets}
          element={
            <RequireAccount title="Meus pets" reason="pets">
              <PetListPage />
            </RequireAccount>
          }
        />
        <Route
          path={paths.petNew}
          element={
            <RequireAccount title="Cadastrar pet" reason="petForm">
              <PetCreatePage />
            </RequireAccount>
          }
        />
        <Route
          path={paths.petDetail}
          element={
            <RequireAccount title="Meus pets" reason="pets">
              <PetDetailPage />
            </RequireAccount>
          }
        />
        <Route
          path={paths.petEdit}
          element={
            <RequireAccount title="Editar pet" reason="pets">
              <PetEditPage />
            </RequireAccount>
          }
        />
        <Route
          path={paths.account}
          element={
            <RequireAccount title="Conta" reason="account">
              <PlaceholderPage title="Conta" icon="user" />
            </RequireAccount>
          }
        />
        <Route
          path={paths.verifyEmail}
          element={
            <RequireAccount title="Confirmar e-mail" reason="verifyEmail">
              <VerifyEmailPage />
            </RequireAccount>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={paths.home} replace />} />
    </Routes>
  );
}
