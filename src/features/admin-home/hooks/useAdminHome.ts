import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../lib/api';
import { sameSnapshot, validate } from '../types';
import type { Content, Profile, Version } from '../types';
import type { AdminHomeService } from '../services/adminHomeService';
import { assertCurrentDraft, DraftConflict } from '../services/adminHomeService';

const empty: Version = { id: null, conteudo: {} };
const unauthorized = (error: unknown) => error instanceof ApiError && error.status === 401;

export function useAdminHome(service: AdminHomeService, demo: boolean) {
  const [phase, setPhase] = useState<'load' | 'login' | 'ready' | 'error'>('load');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [content, setContent] = useState<Content>({});
  const [draft, setDraft] = useState<Version>(empty);
  const [published, setPublished] = useState<Version>(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const pending = useRef(false);
  const generation = useRef(0);
  const objectUrls = useRef<string[]>([]);
  const dirty = !sameSnapshot(content, draft.conteudo);

  const load = useCallback(async () => {
    const attempt = ++generation.current;
    setPhase('load');
    setError('');
    setFeedback('');
    try {
      const user = await service.profile();
      if (generation.current !== attempt) return;
      const [nextDraft, nextPublished] = await Promise.all([service.draft(), service.published()]);
      if (generation.current !== attempt) return;
      setProfile(user);
      setDraft(nextDraft);
      setPublished(nextPublished);
      setContent(nextDraft.conteudo);
      setPhase('ready');
    } catch (cause) {
      if (generation.current !== attempt) return;
      setPhase(unauthorized(cause) ? 'login' : 'error');
      setError(unauthorized(cause) ? '' : 'Não foi possível carregar a Admin Home. Tente novamente.');
    }
  }, [service]);

  useEffect(() => {
    void load();
    const urls = objectUrls.current;
    return () => {
      generation.current++;
      urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    };
  }, [load]);

  useEffect(() => {
    if (!dirty) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ''; }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  async function run(action: () => Promise<void>, failure: string, recoverSession = false) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await action();
    } catch (cause) {
      if (unauthorized(cause) && recoverSession) {
        setPhase('login');
        setError('Sessão expirada. Entre novamente para continuar.');
      } else if (cause instanceof DraftConflict || (cause instanceof ApiError && cause.status === 409)) {
        setError('O rascunho no servidor mudou. Revise suas alterações antes de recarregar a versão atual.');
      } else if (cause instanceof ApiError && cause.status === 413) {
        setError('Os dados excedem o limite aceito pela API.');
      } else if (cause instanceof ApiError && cause.status === 415) {
        setError('O servidor rejeitou o formato do arquivo. Selecione um JPEG, PNG ou WebP válido.');
      } else {
        setError(failure);
      }
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function update(change: (current: Content) => Content) {
    setFeedback('');
    setError('');
    setContent(change);
  }

  function save() {
    const invalid = validate(content);
    if (invalid) { setError(invalid); return; }
    void run(async () => {
      await assertCurrentDraft(service, draft);
      const { id } = await service.save(content);
      setDraft({ id, conteudo: content });
      setFeedback(demo ? 'Rascunho demonstrativo salvo nesta sessão.' : 'Rascunho salvo.');
    }, 'Não foi possível salvar o rascunho.', true);
  }

  function publish() {
    const invalid = validate(draft.conteudo);
    if (invalid) { setError(invalid); return; }
    if (!draft.id || dirty) return;
    void run(async () => {
      await assertCurrentDraft(service, draft);
      const { id } = await service.publish();
      await refreshPublished(id);
    }, 'A publicação não foi confirmada. Confira o estado atual antes de tentar novamente.', true);
  }

  async function refreshPublished(id: string) {
    try {
      const [live, nextDraft] = await Promise.all([service.published(), service.draft()]);
      setPublished(live);
      setDraft(nextDraft);
      setContent(nextDraft.conteudo);
      setFeedback(demo ? 'Simulação concluída. Nenhum site foi alterado.' :
        live.id === id ? 'Versão publicada.' : 'Publicação confirmada. A versão publicada no servidor já mudou.');
    } catch (cause) {
      setDraft({ id: null, conteudo: draft.conteudo });
      if (unauthorized(cause)) setPhase('login');
      setError('A API confirmou a publicação, mas a leitura da versão atual falhou. Atualize os dados para conferir.');
    }
  }

  function upload(file: File, apply: (media: { id: string; url: string }) => void) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size === 0 || file.size > 5 * 1024 * 1024) {
      setError('Escolha uma imagem JPEG, PNG ou WebP de até 5 MiB.');
      return;
    }
    void run(async () => {
      const media = await service.upload(file);
      if (demo) objectUrls.current.push(media.url);
      apply(media);
      setFeedback('Imagem inserida. Salve o rascunho para registrar a alteração.');
    }, 'Não foi possível enviar a imagem.', true);
  }

  function login(email: string, password: string) {
    void run(async () => {
      await service.login(email, password);
      const user = await service.profile();
      if (dirty && profile?.id === user.id) {
        setProfile(user);
        setPhase('ready');
      } else {
        await load();
      }
    }, 'Não foi possível entrar. Confira as credenciais e a conexão com a API.');
  }

  function logout() {
    void run(async () => {
      await service.logout();
      setProfile(null);
      setContent({});
      setDraft(empty);
      setPublished(empty);
      setPhase('login');
    }, 'Não foi possível encerrar a sessão.', true);
  }

  return { phase, content, draft, published, busy, error, feedback, dirty, load, update, save, publish, upload, login, logout };
}
