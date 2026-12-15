import { RootRouter } from '@/navigation/RootRouter';

import { AppProviders } from './AppProviders';
import { setupSessionBridge } from './setup-session-bridge';
import { setupSessionSync } from './setup-session-sync';

setupSessionBridge();
setupSessionSync();

export default function App() {
  return (
    <AppProviders>
      <RootRouter />
    </AppProviders>
  );
}
