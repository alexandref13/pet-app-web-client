import type { StoreProfile } from '@/data/models/store';
import { addressFullLine } from '@/shared/helpers/address-lines';
import { formatPhone } from '@/shared/utils/phone';
import { ADDRESS_NOT_INFORMED } from '@/shared/utils/store-card-view';

export const STORE_PAGE_LOADING_TITLE = 'Loja';
export const STORE_NOT_FOUND_TITLE = 'Loja indisponível';
export const NOT_FOUND_MESSAGE = 'Esta loja não está mais disponível.';
export const BACK_TO_EXPLORE_LABEL = 'Voltar para Explorar';
export const LOADING_STORE_LABEL = 'Carregando loja';
export const STORE_INFO_TITLE = 'Endereço e contatos';
// Texto oculto dos links que abrem em nova aba
export const NEW_TAB_HINT = '(abre em nova aba)';

const COUNTRY_CODE = '55';
const URL_SCHEME_PATTERN = /^https?:\/\//i;
const WWW_PATTERN = /^www\./i;
const TRAILING_SLASH_PATTERN = /\/$/;

export type StoreContactKind = 'phone' | 'whatsapp' | 'instagram' | 'facebook' | 'tiktok' | 'website';

export type StoreContactView = {
  kind: StoreContactKind;
  // "Ligar", "WhatsApp", "Instagram"…
  title: string;
  // Texto exibido: telefone formatado, "@handle" ou a URL sem esquema
  value: string;
  // Sempre a URL da API (ou tel:/wa.me montados aqui), nunca o texto exibido
  href: string;
  // Abre em nova aba (todos menos o tel:)
  isExternal: boolean;
};

export type StoreProfileView = {
  name: string;
  imageUrl: string | null;
  // "Rua, nº, compl. — Bairro, Cidade/UF" ou "Endereço não informado"
  addressLabel: string;
  // Só os preenchidos, na ordem: Ligar · WhatsApp · Instagram · Facebook · TikTok · Site
  contacts: StoreContactView[];
};

// Texto exibido de um link: sem esquema, sem "www." e sem "/" final
export function displayUrl(url: string): string {
  return url.replace(URL_SCHEME_PATTERN, '').replace(WWW_PATTERN, '').replace(TRAILING_SLASH_PATTERN, '');
}

function external(kind: StoreContactKind, title: string, value: string, href: string): StoreContactView {
  return { kind, title, value, href, isExternal: true };
}

// Porta do buildContacts do mobile (MOB-017): os contatos já chegam validados pelo mapper (inválido = null)
function buildContacts({ phone, whatsapp, social }: StoreProfile): StoreContactView[] {
  const contacts: StoreContactView[] = [];
  if (phone) {
    contacts.push({
      kind: 'phone',
      title: 'Ligar',
      value: formatPhone(phone),
      href: `tel:+${COUNTRY_CODE}${phone}`,
      isExternal: false,
    });
  }
  if (whatsapp) {
    contacts.push(external('whatsapp', 'WhatsApp', formatPhone(whatsapp), `https://wa.me/${COUNTRY_CODE}${whatsapp}`));
  }
  if (social.instagram) {
    contacts.push(external('instagram', 'Instagram', `@${social.instagram.handle}`, social.instagram.url));
  }
  if (social.facebook) {
    contacts.push(external('facebook', 'Facebook', displayUrl(social.facebook.url), social.facebook.url));
  }
  if (social.tiktok) {
    contacts.push(external('tiktok', 'TikTok', `@${social.tiktok.handle}`, social.tiktok.url));
  }
  if (social.website) {
    contacts.push(external('website', 'Site', displayUrl(social.website.url), social.website.url));
  }
  return contacts;
}

export function toStoreProfileView(profile: StoreProfile): StoreProfileView {
  return {
    name: profile.name,
    imageUrl: profile.imageUrl,
    addressLabel: profile.address ? addressFullLine(profile.address) : ADDRESS_NOT_INFORMED,
    contacts: buildContacts(profile),
  };
}
