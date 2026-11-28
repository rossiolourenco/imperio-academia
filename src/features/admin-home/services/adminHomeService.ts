import { api, entrar, meuPerfil, publicar, rascunho, sair, salvarRascunho, sitePublicado } from '../../../lib/api';
import type { Content, Profile, Version } from '../types';
import { sameSnapshot } from '../types';

export interface AdminHomeService {
  profile(): Promise<Profile>;
  login(email: string, password: string): Promise<unknown>;
  logout(): Promise<unknown>;
  draft(): Promise<Version>;
  published(): Promise<Version>;
  save(content: Content): Promise<{ id: string }>;
  publish(): Promise<{ id: string }>;
  upload(file: File): Promise<{ id: string; url: string }>;
}

export const fastify: AdminHomeService = {
  profile: meuPerfil,
  login: entrar,
  logout: sair,
  draft: rascunho,
  published: sitePublicado,
  save: salvarRascunho,
  publish: publicar,
  upload(file) {
    const form = new FormData();
    form.append('file', file);
    return api('/admin/media', { method: 'POST', body: form });
  },
};

export async function assertCurrentDraft(service: Pick<AdminHomeService, 'draft'>, expected: Version) {
  const latest = await service.draft();
  if (latest.id !== expected.id || !sameSnapshot(latest.conteudo, expected.conteudo)) {
    throw new DraftConflict();
  }
}

export class DraftConflict extends Error {}

export function createDemoService(): AdminHomeService {
  const initial: Content = {
    banner: {
      titulo: 'TREINE NO SEU RITMO. CONQUISTE SEU IMPÉRIO.',
      descricao: 'Estrutura, orientação e um ambiente feito para você evoluir todos os dias.',
      texto_botao: 'Conheça nossos planos', destino: '#planos', ativo: true,
    },
    apresentacao: {
      titulo: 'SOBRE A IMPÉRIO ACADEMIA',
      descricao: 'Um espaço para quem leva o treino a sério e para quem está começando.',
      diferenciais: [
        { id: 'equipamentos', titulo: 'Equipamentos', descricao: 'Aparelhos para todos os tipos de treino.', ativo: true },
        { id: 'equipe', titulo: 'Profissionais', descricao: 'Equipe pronta para orientar o seu treino.', ativo: true },
      ],
    },
    planos: ['Mensal', 'Trimestral', 'Anual'].map((nome, ordem) => ({
      id: nome, nome: 'Plano ' + nome.toLowerCase(), valor: [99, 89, 79][ordem], periodo: '/mês',
      beneficios: ['Acesso a toda a estrutura'], ativo: true, ordem,
    })),
    contato: { instagram: '@imperioacademia', endereco: 'Rua Exemplo, 123', horarios: 'Seg a sex · 06h às 22h' },
  };
  let draft: Version = { id: null, conteudo: initial };
  let published: Version = { id: null, conteudo: {} };
  return {
    async profile() { return { id: 'demo', email: 'Sessão demonstrativa' }; },
    async login() {},
    async logout() {},
    async draft() { return structuredClone(draft); },
    async published() { return structuredClone(published); },
    async save(content) {
      const id = draft.id ?? crypto.randomUUID();
      draft = { id, conteudo: structuredClone(content) };
      return { id };
    },
    async publish() {
      if (!draft.id) throw new Error('Salve o rascunho antes de simular a publicação.');
      published = structuredClone(draft);
      draft = { id: null, conteudo: structuredClone(published.conteudo) };
      return { id: published.id! };
    },
    async upload(file) { return { id: crypto.randomUUID(), url: URL.createObjectURL(file) }; },
  };
}
