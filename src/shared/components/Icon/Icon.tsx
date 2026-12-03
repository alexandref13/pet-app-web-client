import styles from './Icon.module.css';

// Base dos ícones locais: um <path> só (subtraçados juntos no mesmo `d`), decorativo (aria-hidden), cor do texto,
// traço e tamanho pelo CSS (--icon-size). Dados em vez de um componente por traçado: menos bytes no JS inicial.
export function Icon({ d }: { d: string }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={d} />
    </svg>
  );
}
