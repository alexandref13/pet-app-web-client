import { Icon } from './Icon';

function makeIcon(d: string) {
  return function PathIcon() {
    return <Icon d={d} />;
  };
}

// Ícones locais (SVG, sem pacote nem fonte de ícones), no estilo do Lucide (ISC; aviso no README): grade de 24 px,
// traço de 2 px, pontas arredondadas. Cada um é um único `d` (círculos viram arcos) para custar poucos bytes.
// Círculo de raio r em (cx, cy): `M{cx-r} {cy}a{r} {r} 0 1 0 {2r} 0a{r} {r} 0 1 0 -{2r} 0`.
const PATHS = {
  home: 'M3 11 12 3l9 8M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5',
  search: 'M3 11a8 8 0 1 0 16 0 8 8 0 1 0-16 0M21 21l-4.3-4.3',
  user: 'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1',
  calendar: 'M8 2v4M16 2v4M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM3 10h18',
  close: 'M18 6 6 18M6 6l12 12',
  sun: 'M8 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4',
  moon: 'M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z',
  monitor: 'M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 21h8M12 17v4',
  logOut: 'm16 17 5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4',
  paw: 'M9 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.8 1Q6.5 17.5 4.5 16.8A3.5 3.5 0 0 1 5.5 10z',
  checkCircle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 12l2 2 4-4',
  alertTriangle: 'm21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3M12 9v4M12 17h.01',
  xCircle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M15 9l-6 6M9 9l6 6',
  info: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 16v-4M12 8h.01',
  circle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
} as const;

export const HomeIcon = /* @__PURE__ */ makeIcon(PATHS.home);
export const SearchIcon = /* @__PURE__ */ makeIcon(PATHS.search);
export const UserIcon = /* @__PURE__ */ makeIcon(PATHS.user);
export const CalendarIcon = /* @__PURE__ */ makeIcon(PATHS.calendar);
export const CloseIcon = /* @__PURE__ */ makeIcon(PATHS.close);
export const SunIcon = /* @__PURE__ */ makeIcon(PATHS.sun);
export const MoonIcon = /* @__PURE__ */ makeIcon(PATHS.moon);
export const MonitorIcon = /* @__PURE__ */ makeIcon(PATHS.monitor);
export const LogOutIcon = /* @__PURE__ */ makeIcon(PATHS.logOut);
export const PawIcon = /* @__PURE__ */ makeIcon(PATHS.paw);
export const CheckCircleIcon = /* @__PURE__ */ makeIcon(PATHS.checkCircle);
export const AlertTriangleIcon = /* @__PURE__ */ makeIcon(PATHS.alertTriangle);
export const XCircleIcon = /* @__PURE__ */ makeIcon(PATHS.xCircle);
export const InfoIcon = /* @__PURE__ */ makeIcon(PATHS.info);
export const CircleIcon = /* @__PURE__ */ makeIcon(PATHS.circle);
