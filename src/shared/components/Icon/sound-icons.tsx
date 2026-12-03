import { Icon } from './Icon';

// Ícones do controle de som: arquivo folha próprio, para o chunk lazy dos avisos não puxar icons.tsx da entrada.
// Traçados no estilo do Lucide (ISC; aviso no README).
const SPEAKER = 'M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6A1.4 1.4 0 0 1 5.4 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5z';

export const SpeakerIcon = () => <Icon d={`${SPEAKER}M16 9a5 5 0 0 1 0 6M19.4 18.4a9 9 0 0 0 0-12.8`} />;
export const SpeakerOffIcon = () => <Icon d={`${SPEAKER}M22 9l-6 6M16 9l6 6`} />;
