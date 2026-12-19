import { toStoreProfile } from '@/modules/stores/data/repository/stores-repository';
import { ADDRESS_NOT_INFORMED } from '@/modules/stores/service/store-formatters';
import { displayUrl, toStoreProfileView } from '@/modules/stores/service/store-profile-formatters';
import { bareStoreProfileDto, STORE_PHOTO_SRC, storeProfileDto } from '@/test/support/stores';

describe('store-profile-formatters', () => {
  it('perfil completo: endereço numa linha e contatos na ordem, com href da API', () => {
    expect(toStoreProfileView(toStoreProfile(storeProfileDto))).toEqual({
      name: 'Loja Demo Pet App',
      imageUrl: STORE_PHOTO_SRC,
      addressLabel: 'Avenida Paulista, 1000, Loja 3 — Bela Vista, São Paulo/SP',
      contacts: [
        { kind: 'phone', title: 'Ligar', value: '(11) 3333-4444', href: 'tel:+551133334444', isExternal: false },
        {
          kind: 'whatsapp',
          title: 'WhatsApp',
          value: '(11) 99999-8888',
          href: 'https://wa.me/5511999998888',
          isExternal: true,
        },
        {
          kind: 'instagram',
          title: 'Instagram',
          value: '@lojademo',
          href: 'https://www.instagram.com/lojademo',
          isExternal: true,
        },
        {
          kind: 'facebook',
          title: 'Facebook',
          value: 'facebook.com/lojademo',
          href: 'https://www.facebook.com/lojademo',
          isExternal: true,
        },
        {
          kind: 'tiktok',
          title: 'TikTok',
          value: '@lojademo',
          href: 'https://www.tiktok.com/@lojademo',
          isExternal: true,
        },
        { kind: 'website', title: 'Site', value: 'lojademo.example', href: 'https://lojademo.example/', isExternal: true },
      ],
    });
  });

  it('sem endereço e sem contatos: "Endereço não informado" e lista vazia', () => {
    const view = toStoreProfileView(toStoreProfile(bareStoreProfileDto));

    expect(view.addressLabel).toBe(ADDRESS_NOT_INFORMED);
    expect(ADDRESS_NOT_INFORMED).toBe('Endereço não informado');
    expect(view.contacts).toEqual([]);
  });

  it('só os contatos preenchidos, mantendo a ordem', () => {
    const profile = toStoreProfile({
      ...bareStoreProfileDto,
      whatsapp: '11999998888',
      social: { ...bareStoreProfileDto.social, website: { url: 'https://x.example' } },
    });

    expect(toStoreProfileView(profile).contacts.map((contact) => contact.title)).toEqual(['WhatsApp', 'Site']);
  });

  it.each([
    ['https://www.facebook.com/lojademo', 'facebook.com/lojademo'],
    ['http://lojademo.example/', 'lojademo.example'],
    ['HTTPS://WWW.Loja.example/a/', 'Loja.example/a'],
    ['https://loja.example/www.x', 'loja.example/www.x'],
  ])('displayUrl(%s) → %s', (url, expected) => {
    expect(displayUrl(url)).toBe(expected);
  });
});
