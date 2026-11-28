import { useEffect, useRef, useState } from 'react';
import { Card, Modal } from './components/Controls';
import { HomePreview } from './components/HomePreview';
import { useAdminHome } from './hooks/useAdminHome';
import { About, Banner, Contact } from './sections/ContentEditors';
import { Gallery, Plans } from './sections/Lists';
import { Dashboard, Identity, Publication } from './sections/Overview';
import { createDemoService, fastify } from './services/adminHomeService';
import { sectionIds, sections } from './types';
import type { Section } from './types';
import './admin-home.css';

type Confirmation = { title: string; message: string; action: () => void };

function currentSection(): Section {
  return sectionIds.find(id => '#' + id === window.location.hash) ?? 'inicio';
}

export default function AdminHomePage({ demo = false }: { demo?: boolean }) {
  const [service] = useState(() => demo ? createDemoService() : fastify);
  const model = useAdminHome(service, demo);
  const [section, setSection] = useState(currentSection);
  const [menu, setMenu] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);

  useEffect(() => {
    function readHash() { setSection(currentSection()); }
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, []);

  useEffect(() => {
    if (moveFocus.current) {
      heading.current?.focus();
      moveFocus.current = false;
    }
  }, [section]);

  const confirm = (title: string, message: string, action: () => void) => setConfirmation({ title, message, action });
  const navigate = (id: Section) => {
    moveFocus.current = id !== section;
    window.history.pushState(null, '', '#' + id);
    setSection(id);
    setMenu(false);
    if (id === section) heading.current?.focus();
  };

  const { content, draft, published, dirty, busy } = model;
  const status = dirty ? 'Alterações não salvas' : draft.id ? 'Rascunho salvo' :
    published.id ? (demo ? 'Publicado na simulação' : 'Conteúdo publicado') : 'Nenhuma versão publicada';
  const editor = { content, update: model.update, upload: model.upload, confirm };
  const panels = {
    inicio: <Dashboard content={content} status={status} navigate={navigate} />,
    banner: <Banner {...editor} />,
    apresentacao: <About {...editor} />,
    planos: <Plans {...editor} />,
    galeria: <Gallery {...editor} />,
    contato: <Contact {...editor} />,
    identidade: <Identity {...editor} />,
    publicacao: <Publication content={content} draft={draft} published={published} status={status} demo={demo} />,
  };

  if (model.phase !== 'ready') return <div className="admin-home ah-entry">
    <main className="ah-entry-main">
      <Brand />
      <h1>Admin da Home</h1>
      {model.error && <p className="ah-alert" role="alert">{model.error}</p>}
      {model.phase === 'load' && <p role="status">Carregando a Admin Home…</p>}
      {model.phase === 'error' && <button className="ah-primary" type="button" onClick={() => void model.load()}>Tentar novamente</button>}
      {model.phase === 'login' && <form onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        model.login(String(data.get('email')), String(data.get('password')));
      }}>
        <label className="ah-field">E-mail administrativo<input required type="email" name="email" autoComplete="username" /></label>
        <label className="ah-field">Senha<input required type="password" name="password" autoComplete="current-password" /></label>
        <button className="ah-primary" disabled={busy} type="submit">{busy ? 'Entrando…' : 'Entrar'}</button>
      </form>}
      {import.meta.env.DEV && !demo && <p><a href="/admin/home/demo">Abrir demonstração local</a></p>}
    </main>
  </div>;

  return <div className="admin-home">
    {demo && <div className="ah-demo">Demonstração local · dados temporários, sem conexão com a API</div>}
    <div className="ah-layout">
      <aside className="ah-sidebar">
        <Brand />
        <button className="ah-menu-toggle" type="button" aria-expanded={menu} aria-controls="ah-navigation" onClick={() => setMenu(!menu)}>
          {menu ? 'Fechar menu' : 'Abrir menu'}
        </button>
        <div className={menu ? 'ah-menu ah-menu-open' : 'ah-menu'} id="ah-navigation">
          <nav aria-label="Admin da Home">
            {sectionIds.map(id => <a href={'#' + id} key={id} aria-current={section === id ? 'page' : undefined}
              onClick={event => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                navigate(id);
              }}>{sections[id]}</a>)}
          </nav>
          <div className="ah-sidebar-footer">
            <a href="/portal.html">Visualizar Portal do Aluno ↗</a>
            {!demo && <button type="button" disabled={busy} onClick={() => {
              if (dirty) confirm('Sair da sessão?', 'As alterações não salvas serão descartadas.', model.logout);
              else model.logout();
            }}>Sair</button>}
          </div>
        </div>
      </aside>
      <main className="ah-main" aria-busy={busy}>
        <header className="ah-header">
          <div><small>ADMIN DA HOME</small><h1 ref={heading} tabIndex={-1}>{sections[section]}</h1></div>
          <span className="ah-status" role="status">{status}</span>
        </header>
        <div className="ah-workflow ah-actions">
          <button type="button" disabled={busy || (!dirty && Boolean(draft.id))} onClick={model.save}>Salvar rascunho</button>
          <button type="button" onClick={() => setPreview(true)}>Ver prévia</button>
          <button className="ah-primary" type="button" disabled={busy || dirty || !draft.id} onClick={() => confirm(
            demo ? 'Simular publicação?' : 'Publicar na Home?',
            demo ? 'A versão ficará disponível apenas nesta demonstração.' : 'A versão salva substituirá o conteúdo da Home pública.',
            model.publish,
          )}>{demo ? 'Simular publicação' : 'Publicar alterações'}</button>
        </div>
        {busy && <p role="status" className="ah-muted">Processando…</p>}
        {model.error && <div className="ah-alert">
          <p role="alert">{model.error}</p>
          {!demo && <button type="button" disabled={busy} onClick={() => {
            if (dirty) confirm('Recarregar dados?', 'As alterações não salvas serão descartadas.', () => void model.load());
            else void model.load();
          }}>Recarregar dados</button>}
        </div>}
        {model.feedback && <p role="status" className="ah-feedback">{model.feedback}</p>}
        <fieldset className="ah-editor" disabled={busy} aria-label={sections[section]}>{panels[section]}</fieldset>
      </main>
    </div>
    {preview && <Modal title="Prévia da Home" close={() => setPreview(false)}>
      <Card title={dirty ? 'Edição atual · alterações não salvas' : 'Conteúdo atual'}>
        <HomePreview content={content} />
      </Card>
    </Modal>}
    {confirmation && <Modal title={confirmation.title} close={() => setConfirmation(null)}>
      <p>{confirmation.message}</p>
      <div className="ah-actions">
        <button type="button" onClick={() => setConfirmation(null)}>Cancelar</button>
        <button className="ah-primary" type="button" disabled={busy} onClick={() => {
          setConfirmation(null);
          confirmation.action();
        }}>Confirmar</button>
      </div>
    </Modal>}
  </div>;
}

function Brand() {
  return <div className="ah-brand">
    <img src="/logo.jpeg" alt="" width="52" height="52" />
    <div><strong>IMPÉRIO <span>ACADEMIA</span></strong><small>Painel administrativo</small></div>
  </div>;
}
