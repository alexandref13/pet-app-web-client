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
  logOut: 'm16 17 5-5-5-5M21 12H9M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4',
  paw: 'M9 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 16a2 2 0 1 0 4 0 2 2 0 1 0-4 0M9 10a5 5 0 0 1 5 5v3.5a3.5 3.5 0 0 1-6.8 1Q6.5 17.5 4.5 16.8A3.5 3.5 0 0 1 5.5 10z',
  checkCircle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M9 12l2 2 4-4',
  alertTriangle: 'm21.7 18-8-14a2 2 0 0 0-3.5 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3M12 9v4M12 17h.01',
  xCircle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M15 9l-6 6M9 9l6 6',
  info: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 16v-4M12 8h.01',
  circle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
  // Campos e avisos do design v1 (../design/mobile-v1/build.py ICONS: mail, lock, eye, alert); eyeOff no mesmo traço
  mail: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 7l-10 6L2 7',
  lock: 'M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zM7 11V7a5 5 0 0 1 10 0v4',
  eye: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7zM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  eyeOff:
    'M10.7 5.1A10 10 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.7 2.7M14.1 14.2a3 3 0 0 1-4.2-4.2M17.5 17.5A10 10 0 0 1 12 19c-7 0-10-7-10-7a13 13 0 0 1 4.5-5.5M2 2l20 20',
  alertCircle: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 8v4M12 16h.01',
  // Meus pets (design v1 frame 11: plus) e opção escolhida do SegmentedField
  plus: 'M12 5v14M5 12h14',
  check: 'M20 6 9 17l-5-5',
  // Conta (design v1 frame 13: pin, chevR, edit)
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0zM9 10a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  chevronRight: 'm9 18 6-6-6-6',
  edit: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z',
  // Explorar (design v1 frame 03: store, capa sem foto do cartão de loja)
  store:
    'm2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4M2 7h20M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7',
  // Perfil da loja (design v1 frame 04: contatos): telefone, WhatsApp (balão), Instagram e globo (Facebook/TikTok/site)
  phone:
    'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z',
  chat: 'M7.9 20A9 9 0 1 0 4 16.1L2 22z',
  instagram:
    'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zM16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37zM17.5 6.5h.01',
  globe: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20',
  // Agendamento (design v1 frames 05–06: chevL, arrowR, clock, sparkle)
  chevronLeft: 'm15 18-6-6 6-6',
  arrowRight: 'M5 12h14M12 5l7 7-7 7',
  clock: 'M2 12a10 10 0 1 0 20 0 10 10 0 1 0-20 0M12 6v6l4 2',
  sparkle: 'M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 16v4M17 18h4',
  // Detalhe do agendamento (design v1 frame 10: cash, a nota do valor)
  cash: 'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2zM10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 12h.01M18 12h.01',
} as const;

export const HomeIcon = /* @__PURE__ */ makeIcon(PATHS.home);
export const SearchIcon = /* @__PURE__ */ makeIcon(PATHS.search);
export const UserIcon = /* @__PURE__ */ makeIcon(PATHS.user);
export const CalendarIcon = /* @__PURE__ */ makeIcon(PATHS.calendar);
export const CloseIcon = /* @__PURE__ */ makeIcon(PATHS.close);
export const LogOutIcon = /* @__PURE__ */ makeIcon(PATHS.logOut);
export const PawIcon = /* @__PURE__ */ makeIcon(PATHS.paw);
export const CheckCircleIcon = /* @__PURE__ */ makeIcon(PATHS.checkCircle);
export const AlertTriangleIcon = /* @__PURE__ */ makeIcon(PATHS.alertTriangle);
export const XCircleIcon = /* @__PURE__ */ makeIcon(PATHS.xCircle);
export const InfoIcon = /* @__PURE__ */ makeIcon(PATHS.info);
export const CircleIcon = /* @__PURE__ */ makeIcon(PATHS.circle);
export const MailIcon = /* @__PURE__ */ makeIcon(PATHS.mail);
export const LockIcon = /* @__PURE__ */ makeIcon(PATHS.lock);
export const EyeIcon = /* @__PURE__ */ makeIcon(PATHS.eye);
export const EyeOffIcon = /* @__PURE__ */ makeIcon(PATHS.eyeOff);
export const AlertCircleIcon = /* @__PURE__ */ makeIcon(PATHS.alertCircle);
export const PlusIcon = /* @__PURE__ */ makeIcon(PATHS.plus);
export const CheckIcon = /* @__PURE__ */ makeIcon(PATHS.check);
export const MapPinIcon = /* @__PURE__ */ makeIcon(PATHS.pin);
export const ChevronRightIcon = /* @__PURE__ */ makeIcon(PATHS.chevronRight);
export const EditIcon = /* @__PURE__ */ makeIcon(PATHS.edit);
export const StoreIcon = /* @__PURE__ */ makeIcon(PATHS.store);
export const PhoneIcon = /* @__PURE__ */ makeIcon(PATHS.phone);
export const ChatIcon = /* @__PURE__ */ makeIcon(PATHS.chat);
export const InstagramIcon = /* @__PURE__ */ makeIcon(PATHS.instagram);
export const GlobeIcon = /* @__PURE__ */ makeIcon(PATHS.globe);
export const ChevronLeftIcon = /* @__PURE__ */ makeIcon(PATHS.chevronLeft);
export const ArrowRightIcon = /* @__PURE__ */ makeIcon(PATHS.arrowRight);
export const ClockIcon = /* @__PURE__ */ makeIcon(PATHS.clock);
export const SparkleIcon = /* @__PURE__ */ makeIcon(PATHS.sparkle);
export const CashIcon = /* @__PURE__ */ makeIcon(PATHS.cash);
