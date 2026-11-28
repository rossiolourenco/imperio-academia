import type { SiteContent } from '../../lib/api';

export type Fields = Record<string, unknown>;
export type Content = SiteContent & Fields;
export type Version = { id: string | null; conteudo: Content };
export type Profile = { id: string; email: string };

export const sections = {
  inicio: 'Início',
  banner: 'Banner',
  apresentacao: 'Apresentação',
  planos: 'Planos',
  galeria: 'Galeria de fotos',
  contato: 'Contato e redes sociais',
  identidade: 'Identidade visual',
  publicacao: 'Prévia e publicação',
} as const;

export type Section = keyof typeof sections;
export const sectionIds = Object.keys(sections) as Section[];

export const palette = {
  bg: ['Fundo principal', '#08090b'],
  panel: ['Fundo dos cartões', '#151517'],
  panel2: ['Fundo secundário', '#1d1d20'],
  gold: ['Destaque e botões', '#ffc21a'],
  gold2: ['Destaque secundário', '#f5d26b'],
  text: ['Texto principal', '#f7f5ef'],
  muted: ['Texto secundário', '#a5a5aa'],
  border: ['Bordas', '#333337'],
} as const;

export function field(value: unknown): string {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
}

export function records(value: unknown): Fields[] {
  return Array.isArray(value)
    ? value.filter((item): item is Fields => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
    : [];
}

export function sameSnapshot(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
      left.every((item, index) => sameSnapshot(item, right[index]));
  }
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  const a = left as Fields;
  const b = right as Fields;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length &&
    keys.every(key => Object.hasOwn(b, key) && sameSnapshot(a[key], b[key]));
}

export function orderedRecords(value: unknown): Fields[] {
  const order = (item: Fields) => field(item.ordem).trim() && Number.isFinite(Number(item.ordem))
    ? Number(item.ordem) : Infinity;
  return records(value).sort((a, b) => order(a) - order(b));
}

export function webUrl(value: unknown): URL | null {
  try {
    const url = new URL(field(value));
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

export function imageUrl(value: unknown): string {
  const url = field(value).trim();
  const local = /^\/uploads\/[\w.-]+\.(?:jpe?g|png|webp)$/i.test(url);
  const demo = import.meta.env.DEV && typeof window !== 'undefined' &&
    url.startsWith('blob:' + window.location.origin + '/');
  return local || demo ? url : webUrl(url)?.href ?? '';
}

export function bannerTarget(value: unknown): string {
  const target = field(value).trim();
  return /^#[a-z][\w-]*$/i.test(target) || webUrl(target) ? target : '';
}

export function validate(content: Content): string | null {
  const banner = content.banner ?? {};
  const contact = content.contato ?? {};
  if (banner.ativo && !field(banner.titulo).trim()) return 'Banner: informe o título do banner ativo.';
  if ((banner.destino || banner.texto_botao) && !bannerTarget(banner.destino)) {
    return 'Banner: informe uma âncora como #planos ou uma URL HTTP(S) para o botão.';
  }
  const phone = field(contact.whatsapp).trim();
  if (contact.whatsapp && (!/^\+?[\d\s().-]{10,24}$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, '')))) {
    return 'Contato: informe um número de WhatsApp com 10 a 15 dígitos.';
  }
  const whatsapp = webUrl(contact.link_whatsapp);
  if (contact.link_whatsapp && (whatsapp?.origin !== 'https://wa.me' || !/^\/\d{10,15}\/?$/.test(whatsapp.pathname))) {
    return 'Contato: use um link HTTPS de wa.me com o número de telefone.';
  }
  const instagram = webUrl(contact.link_instagram);
  if (contact.link_instagram && !['https://instagram.com', 'https://www.instagram.com'].includes(instagram?.origin ?? '')) {
    return 'Contato: informe um link HTTPS do Instagram.';
  }
  for (const plan of records(content.planos)) {
    if (!field(plan.nome).trim() || !/^\d+(?:[,.]\d{1,2})?$/.test(field(plan.valor).trim())) {
      return 'Planos: informe nome e valor válido em todos os planos.';
    }
    if ((plan.link_nextfit || plan.botao_ativo) && !webUrl(plan.link_nextfit)) {
      return 'Planos: confira os links HTTP(S) dos botões de matrícula.';
    }
  }
  return null;
}
