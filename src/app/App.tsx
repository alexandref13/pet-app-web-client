import { RootRouter } from '@/navigation/RootRouter';

import { AppProviders } from './AppProviders';
import { setupSessionBridge } from './setup-session-bridge';
import { setupSessionSync } from './setup-session-sync';
import { useThemeSync } from './ui-preferences/use-theme-sync';

setupSessionBridge();
setupSessionSync();

export default function App() {
  useThemeSync();
  return (
    <AppProviders>
      <RootRouter />
    </AppProviders>
  );
}
