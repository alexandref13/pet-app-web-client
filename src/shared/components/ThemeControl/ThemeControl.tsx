import { lazy, Suspense, useRef, useState } from 'react';

import type { ThemePreference } from '@/data/models/ui-preferences';
import { Button } from '@/shared/components/Button/Button';
import { MonitorIcon, MoonIcon, SunIcon } from '@/shared/components/Icon/icons';

import { THEME_BUTTON_LABELS } from './theme-button-labels';

// O diálogo vem em chunk próprio (como em NotificationsControl): só quem abre o controle paga os kB.
// Fora do RouteErrorBoundary (cabeçalho): se o chunk falhar, o diálogo só não abre; sem este catch o erro
// do lazy derrubaria a raiz inteira do React.
function NoDialog() {
  return <></>;
}
const ThemeDialog = lazy(() =>
  import('./ThemeDialog')
    .then((module) => ({ default: module.ThemeDialog }))
    .catch(() => ({ default: NoDialog })),
);

const THEME_ICONS = { system: <MonitorIcon />, light: <SunIcon />, dark: <MoonIcon /> } as const;

type ThemeControlProps = {
  preference: ThemePreference;
  onChange: (preference: ThemePreference) => void;
  // Classe do texto do botão (ex.: 'visually-hidden' no celular: fica só o ícone, o nome continua acessível)
  labelClassName?: string;
};

// Botão do cabeçalho (o nome carrega a preferência) + diálogo com Sistema / Claro / Escuro
export function ThemeControl({ preference, onChange, labelClassName }: ThemeControlProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <Button
        ref={buttonRef}
        label={THEME_BUTTON_LABELS[preference]}
        variant="quiet"
        icon={THEME_ICONS[preference]}
        labelClassName={labelClassName}
        aria-haspopup="dialog"
        onClick={() => {
          setHasOpened(true);
          setIsOpen(true);
        }}
      />
      {hasOpened ? (
        <Suspense fallback={null}>
          <ThemeDialog
            isOpen={isOpen}
            preference={preference}
            onChange={onChange}
            onClose={() => setIsOpen(false)}
            openerRef={buttonRef}
          />
        </Suspense>
      ) : null}
    </>
  );
}
