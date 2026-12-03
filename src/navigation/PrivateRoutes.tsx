import { Route, Routes } from 'react-router';

import { VerifyEmailPage } from '@/modules/auth/presentation/pages/VerifyEmailPage/VerifyEmailPage';
import { HomePage } from '@/modules/home/presentation/pages/HomePage/HomePage';

import { AfterSignInRedirect } from './AfterSignInRedirect';
import { paths } from './paths';
import { PlaceholderPage } from './PlaceholderPage/PlaceholderPage';
import { SiteLayout } from './SiteLayout/SiteLayout';

// Rotas autenticadas, todas dentro do layout do site (cabeçalho + abas). Módulos grandes entram com lazy()
// (como no dashboard) quando forem portados.
export function PrivateRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path={paths.home} element={<HomePage />} />
        <Route path={paths.verifyEmail} element={<VerifyEmailPage />} />
        <Route path={paths.explore} element={<PlaceholderPage title="Explorar" />} />
        <Route path={paths.agenda} element={<PlaceholderPage title="Agenda" />} />
        <Route path={paths.pets} element={<PlaceholderPage title="Meus pets" />} />
        <Route path={paths.account} element={<PlaceholderPage title="Conta" />} />
      </Route>
      <Route path="*" element={<AfterSignInRedirect />} />
    </Routes>
  );
}
