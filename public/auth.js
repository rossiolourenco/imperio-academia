// A autenticação usa sessão HttpOnly e um token CSRF atualizado por mutação.
const byId = id => document.getElementById(id);
function switchMode(mode) {
  const login = mode === 'login';
  byId('painel-cadastro').hidden = login;
  byId('painel-login').hidden = !login;
  byId('tab-cadastro').setAttribute('aria-selected', String(!login));
  byId('tab-login').setAttribute('aria-selected', String(login));
}
function message(text) {
  let element = byId('auth-message');
  if (!element) {
    element = document.createElement('p');
    element.id = 'auth-message';
    element.setAttribute('role', 'status');
    element.className = 'mb-5 rounded-xl border px-4 py-3 text-sm';
    document.querySelector('.max-w-xl').prepend(element);
  }
  element.textContent = text;
}
async function api(path, body) {
  const headers = {};
  if (body !== undefined) {
    const csrf = await api('/auth/csrf');
    headers[csrf.headerName] = csrf.token;
    headers['Content-Type'] = 'application/json';
  }
  const response = await fetch('/api' + path, {
    method: body === undefined ? 'GET' : 'POST',
    credentials: 'include', headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw new Error(data?.detail || 'Não foi possível concluir a solicitação.');
  return data;
}
byId('tab-login').addEventListener('click', () => switchMode('login'));
byId('tab-cadastro').addEventListener('click', () => switchMode('cadastro'));
window.addEventListener('hashchange', () => switchMode(location.hash.slice(1)));
switchMode(location.hash.slice(1));
for (const id of ['senha', 'login-senha']) {
  const input = byId(id);
  input.parentElement.querySelector('button').addEventListener('click', event => {
    const visible = input.type === 'password';
    input.type = visible ? 'text' : 'password';
    event.currentTarget.textContent = visible ? 'Ocultar' : 'Mostrar';
  });
}
document.querySelector('#painel-login form').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('[type=submit]');
  button.disabled = true;
  try {
    const actor=await api(new URLSearchParams(location.search).has('admin')?'/auth/admin/login':'/auth/login', {email: byId('login-email').value.trim(), senha: byId('login-senha').value});
    location.href = actor.papel==='ADMIN'?'/admin-portal.html':'/portal.html';
  } catch (error) { message(error.message); }
  finally { button.disabled = false; }
});
byId('form-cadastro').addEventListener('submit', async event => {
  event.preventDefault();
  const button = event.currentTarget.querySelector('[type=submit]');
  button.disabled = true;
  try {
    const [config, plans] = await Promise.all([api('/public/config'), api('/public/planos')]);
    if (!plans.items.length) throw new Error('Nenhum plano disponível para cadastro.');
    await api('/auth/register', {
      nome: byId('nome').value.trim(), email: byId('email').value.trim(),
      celular: byId('celular').value, dataNascimento: byId('dataNascimento').value,
      planoId: byId('planoId').value, senha: byId('senha').value,
      confirmacaoSenha: byId('confirmacaoSenha').value, aceite: byId('aceite').checked, versaoTermos: config.versaoTermos
    });
    message(config.ativacaoObrigatoria
      ? 'Solicitação recebida. Se elegível, você receberá a ativação por e-mail.'
      : 'Solicitação recebida. Entre com seu e-mail e senha.');
    switchMode('login');
  } catch (error) { message(error.message); }
  finally { button.disabled = false; }
});
api('/public/planos?size=100').then(data=>{
  const selected=new URLSearchParams(location.search).get('plano');
  byId('planoId').replaceChildren(...data.items.map(p=>new Option(p.nome+' — R$ '+Number(p.precoAtual).toFixed(2),p.id,false,p.id===selected)));
}).catch(error=>message(error.message));
const recoveryToken=new URLSearchParams(location.hash.slice(1)).get('recuperacao');
const activationToken=new URLSearchParams(location.hash.slice(1)).get('ativacao') || new URLSearchParams(location.search).get('token') || recoveryToken;
if(activationToken){
  history.replaceState(null,'','/cadastro.html');
  switchMode('cadastro');
  byId('form-cadastro').hidden=true;
  const f=document.createElement('form');
  f.innerHTML='<h2>Ative sua conta</h2><label>Nova senha<input class="auth-field" name="senha" type="password" required minlength="12" maxlength="64"></label><label>Confirme<input class="auth-field" name="confirmacaoSenha" type="password" required minlength="12" maxlength="64"></label><button class="gold-button" type="submit">Ativar conta</button>';
  byId('painel-cadastro').append(f);
  if(recoveryToken){f.querySelector('h2').textContent='Recupere sua conta';f.querySelector('button').textContent='Salvar nova senha';}
  f.addEventListener('submit',async e=>{e.preventDefault();try{await api(recoveryToken?'/auth/reset-password':'/auth/activate',{token:activationToken,...Object.fromEntries(new FormData(f))});location.href='/cadastro.html#login';}catch(error){message(error.message);}});
}
const recoveryHelp=document.createElement('p');
recoveryHelp.className='mt-4 text-sm text-zinc-400';
recoveryHelp.textContent='Esqueceu sua senha? Solicite à recepção um link de recuperação de uso único. Nesta demonstração não há envio de e-mails.';
byId('painel-login').append(recoveryHelp);
