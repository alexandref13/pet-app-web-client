import type { ReactNode } from 'react';

import { ChatIcon, GlobeIcon, InstagramIcon, PhoneIcon } from '@/shared/components/Icon/icons';

import { NEW_TAB_HINT, type StoreContactKind, type StoreContactView } from '../../../service/store-profile-formatters';

import styles from './StoreContacts.module.css';

const CONTACT_ICONS: Record<StoreContactKind, ReactNode> = {
  phone: <PhoneIcon />,
  whatsapp: <ChatIcon />,
  instagram: <InstagramIcon />,
  facebook: <GlobeIcon />,
  tiktok: <GlobeIcon />,
  website: <GlobeIcon />,
};

type StoreContactsProps = {
  // Só os contatos preenchidos, já na ordem (quem usa não renderiza a lista vazia)
  contacts: StoreContactView[];
};

// Contatos da loja: cada um é um link com título + valor no nome ("Ligar (11) 3333-4444"). Os externos abrem em nova
// aba e avisam em texto oculto; o tel: abre na mesma aba (o sistema decide o app de chamadas).
export function StoreContacts({ contacts }: StoreContactsProps) {
  return (
    <ul className={styles.list}>
      {contacts.map((contact) => (
        <li key={contact.kind} className={styles.item}>
          <a
            className={styles.link}
            href={contact.href}
            target={contact.isExternal ? '_blank' : undefined}
            rel={contact.isExternal ? 'noopener noreferrer' : undefined}
          >
            <span className={styles.icon} aria-hidden="true">
              {CONTACT_ICONS[contact.kind]}
            </span>
            <span className={styles.text}>
              <span className={styles.title}>{contact.title}</span>{' '}
              <span className={styles.value}>{contact.value}</span>
              {contact.isExternal ? (
                <>
                  {' '}
                  <span className="visually-hidden">{NEW_TAB_HINT}</span>
                </>
              ) : null}
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
