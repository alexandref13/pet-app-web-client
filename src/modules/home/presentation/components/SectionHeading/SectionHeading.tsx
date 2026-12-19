import { Link } from 'react-router';

import styles from './SectionHeading.module.css';

export type SectionHeadingLink = {
  to: string;
  label: string;
  // Complemento só para o leitor de tela ("Gerenciar" + "pets"): o nome do link faz sentido fora do contexto
  suffix: string;
};

type SectionHeadingProps = {
  // id do h2: a <section> da seção é nomeada por ele (aria-labelledby)
  id: string;
  title: string;
  link?: SectionHeadingLink;
};

// Título de seção do Início (design v1 .sec-h): h2 à esquerda e, se houver, o link "Ver todos"/"Gerenciar" à direita
export function SectionHeading({ id, title, link }: SectionHeadingProps) {
  return (
    <div className={styles.heading}>
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {link ? (
        <Link to={link.to} className={styles.link}>
          {link.label} <span className="visually-hidden">{link.suffix}</span>
        </Link>
      ) : null}
    </div>
  );
}
