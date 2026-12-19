import { Navigate, Route, Routes } from 'react-router';

import { SplashScreen } from '@/app/SplashScreen/SplashScreen';
import { useReportSignedInUser } from '@/app/use-report-signed-in-user';
import { ForgotPasswordPage } from '@/modules/auth/presentation/pages/ForgotPasswordPage/ForgotPasswordPage';
import { LoginPage } from '@/modules/auth/presentation/pages/LoginPage/LoginPage';
import { NewPasswordPage } from '@/modules/auth/presentation/pages/NewPasswordPage/NewPasswordPage';
import { PasswordResetFlow } from '@/modules/auth/presentation/pages/PasswordResetFlow/PasswordResetFlow';
import { ResetCodePage } from '@/modules/auth/presentation/pages/ResetCodePage/ResetCodePage';
import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage/VerifyEmailPage';
import { HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';
import { useSessionStore } from '@/store/use-session-store';

import { GuestOnly } from './GuestOnly';
import { lazyPage } from './lazy-page';
import { paths } from './paths';
import { RequireAccount } from './RequireAccount';
import { SiteLayout } from './SiteLayout/SiteLayout';
import { useGoHomeOnSessionEnd } from './use-go-home-on-session-end';

// Pets (WC-008): um chunk sob demanda; o visitante nunca o baixa (o RequireAccount troca a página pelo convite)
const loadPets = () => import('@/modules/pets/pets-pages');
const PetListPage = lazyPage(loadPets, 'PetListPage');
const PetCreatePage = lazyPage(loadPets, 'PetCreatePage');
const PetDetailPage = lazyPage(loadPets, 'PetDetailPage');
const PetEditPage = lazyPage(loadPets, 'PetEditPage');

// Explorar (WC-003) e perfil da loja (WC-004): chunk próprio das páginas de lojas; mantém o JS inicial longe do teto
// de 500 kB. As páginas são públicas: o visitante baixa o chunk ao abrir uma delas.
const loadStores = () => import('@/modules/stores/stores-pages');
const ExplorePage = lazyPage(loadStores, 'ExplorePage');
const StoreProfilePage = lazyPage(loadStores, 'StoreProfilePage');

// Agendamento (WC-005) e Agenda (WC-007): chunk próprio do módulo, só com sessão
const loadAppointments = () => import('@/modules/appointments/appointments-pages');
const BookingPage = lazyPage(loadAppointments, 'BookingPage');
const BookingConfirmedPage = lazyPage(loadAppointments, 'BookingConfirmedPage');
const AgendaPage = lazyPage(loadAppointments, 'AgendaPage');
const AppointmentDetailPage = lazyPage(loadAppointments, 'AppointmentDetailPage');

// Conta (WC-009): layout + páginas num chunk só, também fora do alcance do visitante
const loadAccount = () => import('@/modules/account/account-pages');
const AccountLayout = lazyPage(loadAccount, 'AccountLayout');
const AccountPage = lazyPage(loadAccount, 'AccountPage');
const EditProfilePage = lazyPage(loadAccount, 'EditProfilePage');
const ChangePasswordPage = lazyPage(loadAccount, 'ChangePasswordPage');
const AddressesPage = lazyPage(loadAccount, 'AddressesPage');
const AddressFormPage = lazyPage(loadAccount, 'AddressFormPage');

// Criar conta (WC-011): chunk próprio; o GuestOnly tem o Suspense e o boundary
const loadRegister = () => import('@/modules/auth/register-pages');
const RegisterPage = lazyPage(loadRegister, 'RegisterPage');

// Alterar e-mail (WC-010): páginas do auth (reusam o CodeForm) num chunk próprio, montadas no layout da Conta
const loadChangeEmail = () => import('@/modules/auth/change-email-pages');
const ChangeEmailPage = lazyPage(loadChangeEmail, 'ChangeEmailPage');
const ChangeEmailCodePage = lazyPage(loadChangeEmail, 'ChangeEmailCodePage');

// Uma só árvore de rotas (WC-016): sem sessão o site abre como visitante. Guardas trocam no lugar quando a sessão
// muda (login em outra aba, saída, expiração) sem perder a URL. Módulos grandes entram com lazy() quando portados.
export function RootRouter() {
  const status = useSessionStore((state) => state.status);
  useGoHomeOnSessionEnd();
  // Sentry: só o UUID da conta, com sessão (WC-009)
  useReportSignedInUser();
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
        <Route path={paths.explore} element={<ExplorePage />} />
        <Route path={paths.storeProfile} element={<StoreProfilePage />} />
        {/* Da conta: o visitante vê o convite no lugar do conteúdo */}
        {/* Agendar um serviço (?servico=&passo=, WC-005), com o checklist de pendências antes (WC-006) */}
        <Route
          path={paths.booking}
          element={
            <RequireAccount title="Agendar" reason="booking">
              <BookingPage />
            </RequireAccount>
          }
        />
        <Route
          path={paths.agenda}
          element={
            <RequireAccount title="Agenda" reason="agenda">
              <AgendaPage />
            </RequireAccount>
          }
        />
        {/* Um agendamento (WC-007; também destino do "Ver agendamento" do conflito) */}
        <Route
          path={paths.appointmentDetail}
          element={
            <RequireAccount title="Agendamento" reason="agenda">
              <AppointmentDetailPage />
            </RequireAccount>
          }
        />
        {/* Agendamento confirmado (WC-017): lê o detalhe que o confirmar gravou no cache */}
        <Route
          path={paths.bookingConfirmed}
          element={
            <RequireAccount title="Agendamento confirmado" reason="agenda">
              <BookingConfirmedPage />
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
        {/* Conta: o visitante vê o convite em qualquer /conta* (nada da conta monta, nenhuma requisição) */}
        <Route
          path={paths.account}
          element={
            <RequireAccount title="Conta" reason="account">
              <AccountLayout />
            </RequireAccount>
          }
        >
          <Route index element={<AccountPage />} />
          <Route path={paths.accountProfile} element={<EditProfilePage />} />
          <Route path={paths.accountPassword} element={<ChangePasswordPage />} />
          <Route path={paths.accountEmail} element={<ChangeEmailPage />} />
          <Route path={paths.accountEmailCode} element={<ChangeEmailCodePage />} />
          <Route path={paths.accountAddresses} element={<AddressesPage />} />
          <Route path={paths.accountAddressNew} element={<AddressFormPage />} />
          <Route path={paths.accountAddressEdit} element={<AddressFormPage />} />
        </Route>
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
