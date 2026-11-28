import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ApiError } from '../../../lib/api';
import { HomePreview } from '../components/HomePreview';
import { assertCurrentDraft, DraftConflict, fastify, createDemoService } from './adminHomeService';
import { imageUrl, sameSnapshot, validate } from '../types';

afterEach(() => vi.unstubAllGlobals());

describe('contrato da Admin Home', () => {
  it('ignora a ordem das chaves e detecta mudanças de valor ou ordem das listas', () => {
    const initial = { banner: { titulo: 'A', extra: { x: 1, y: 2 } }, planos: [{ id: 1 }, { id: 2 }] };
    expect(sameSnapshot(initial, { planos: [{ id: 1 }, { id: 2 }], banner: { extra: { y: 2, x: 1 }, titulo: 'A' } })).toBe(true);
    expect(sameSnapshot(initial, { ...initial, planos: [...initial.planos].reverse() })).toBe(false);
    expect(sameSnapshot(initial, { ...initial, banner: { titulo: 'B', extra: { x: 1, y: 2 } } })).toBe(false);
  });

  it('detecta rascunho modificado por outro editor mesmo quando o ID permanece igual', async () => {
    const expected = { id: 'draft', conteudo: { banner: { titulo: 'Original' } } };
    await expect(assertCurrentDraft({ draft: async () => structuredClone(expected) }, expected)).resolves.toBeUndefined();
    await expect(assertCurrentDraft({ draft: async () => ({ ...expected, conteudo: { banner: { titulo: 'Alterado' } } }) }, expected))
      .rejects.toBeInstanceOf(DraftConflict);
  });

  it('preserva campos extras no corpo enviado à API e identifica a sessão expirada por status', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response('detalhe privado', { status: 401 }));
    vi.stubGlobal('fetch', fetch);
    const content = { extra: { chave: 'valor' }, planos: [{ nome: 'Teste', desconhecido: true }] };
    await expect(fastify.save(content)).rejects.toBeInstanceOf(ApiError);
    await expect(fastify.profile()).rejects.toMatchObject({ status: 401, message: 'API 401' });
    expect(JSON.parse(String(fetch.mock.calls[0][1]?.body))).toEqual({ conteudo: content });
  });

  it('renderiza texto como texto e descarta esquemas perigosos na prévia', () => {
    const html = renderToStaticMarkup(createElement(HomePreview, { content: {
      banner: { ativo: true, titulo: '<script>exemplo</script>', imagem: 'data:image/svg+xml,exemplo' },
      contato: { link_instagram: 'javascript:void(0)', instagram: '@teste' },
    } }));
    expect(html).toContain('&lt;script&gt;exemplo&lt;/script&gt;');
    expect(html).not.toMatch(/<script>|href=|<img/);
    expect(imageUrl('/uploads/../api/teste.png')).toBe('');
    expect(imageUrl('/uploads/imagem.webp')).toBe('/uploads/imagem.webp');
    expect(validate({ contato: { link_whatsapp: 'https://wa.me/invalid' } })).toMatch(/Contato/);
  });

  it('envia publicação sem tipo JSON e mantém a sessão', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id: 'versao' })));
    vi.stubGlobal('fetch', fetch);
    await expect(fastify.publish()).resolves.toEqual({ id: 'versao' });
    const [url, options] = fetch.mock.calls[0];
    expect(String(url)).toMatch(/\/admin\/publish$/);
    expect(options?.method).toBe('POST');
    expect(options?.credentials).toBe('include');
    expect(new Headers(options?.headers).has('Content-Type')).toBe(false);
  });

  it('envia imagem no campo multipart file com boundary a cargo do navegador', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ id: 'foto', url: '/uploads/foto.png' })));
    vi.stubGlobal('fetch', fetch);
    const file = new File(['foto'], 'foto.png', { type: 'image/png' });
    await fastify.upload(file);
    const [url, options] = fetch.mock.calls[0];
    expect(String(url)).toMatch(/\/admin\/media$/);
    expect((options?.body as FormData).get('file')).toEqual(file);
    expect(new Headers(options?.headers).has('Content-Type')).toBe(false);
  });

  it('preserva campos desconhecidos e separa rascunho de publicação na demo', async () => {
    const demo = createDemoService();
    const content = { extensao: { valor: 1 }, banner: { titulo: 'Título', campo_extra: 'preservado' } };
    await expect(demo.publish()).rejects.toThrow();
    const { id } = await demo.save(content);
    expect(await demo.draft()).toEqual({ id, conteudo: content });
    expect((await demo.published()).id).toBeNull();
    await expect(demo.publish()).resolves.toEqual({ id });
    expect(await demo.published()).toEqual({ id, conteudo: content });
    expect((await demo.draft()).id).toBeNull();
    expect((await createDemoService().published()).id).toBeNull();
  });

  it('rejeita destinos inválidos e valida o contrato dos planos', () => {
    expect(validate({ banner: { ativo: true, titulo: 'Teste', destino: 'javascript:void(0)' } })).toMatch(/Banner/);
    expect(validate({ contato: { link_whatsapp: 'https://exemplo.com' } })).toMatch(/Contato/);
    expect(validate({ planos: [{ nome: 'Mensal', valor: '89,90', botao_ativo: true }] })).toMatch(/Planos/);
    expect(validate({ planos: [{ nome: 'Mensal', valor: '89,90', botao_ativo: true, link_nextfit: 'https://exemplo.com' }] })).toBeNull();
  });
});
