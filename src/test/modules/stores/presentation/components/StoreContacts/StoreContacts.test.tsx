import { render, screen } from '@testing-library/react';

import { toStoreProfile } from '@/modules/stores/data/repository/stores-repository';
import { StoreContacts } from '@/modules/stores/presentation/components/StoreContacts/StoreContacts';
import { NEW_TAB_HINT, toStoreProfileView } from '@/modules/stores/service/store-profile-formatters';
import { storeProfileDto } from '@/test/support/stores';

const contacts = toStoreProfileView(toStoreProfile(storeProfileDto)).contacts;

describe('StoreContacts', () => {
  it('lista os contatos em ordem, cada um um link com título + valor no nome', () => {
    render(<StoreContacts contacts={contacts} />);

    const links = screen.getAllByRole('link');
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(6);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'tel:+551133334444',
      'https://wa.me/5511999998888',
      'https://www.instagram.com/lojademo',
      'https://www.facebook.com/lojademo',
      'https://www.tiktok.com/@lojademo',
      'https://lojademo.example/',
    ]);
    expect(screen.getByRole('link', { name: 'Ligar (11) 3333-4444' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `WhatsApp (11) 99999-8888 ${NEW_TAB_HINT}` })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Instagram @lojademo ${NEW_TAB_HINT}` })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: `Site lojademo.example ${NEW_TAB_HINT}` })).toBeInTheDocument();
    expect(NEW_TAB_HINT).toBe('(abre em nova aba)');
  });

  it('externos abrem em nova aba com noopener; o tel: na mesma aba e sem aviso', () => {
    render(<StoreContacts contacts={contacts} />);
    const [phone, ...external] = screen.getAllByRole('link');

    expect(phone).not.toHaveAttribute('target');
    expect(phone).not.toHaveAttribute('rel');
    expect(phone).not.toHaveTextContent(NEW_TAB_HINT);
    for (const link of external) {
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link.querySelector('.visually-hidden')).toHaveTextContent(NEW_TAB_HINT);
    }
  });

  it('ícones decorativos', () => {
    const { container } = render(<StoreContacts contacts={contacts} />);

    for (const svg of container.querySelectorAll('svg')) {
      expect(svg.closest('[aria-hidden="true"]')).not.toBeNull();
    }
  });
});
