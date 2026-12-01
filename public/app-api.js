export async function api(path, method = 'GET', body) {
  const headers = {};
  if (!['GET','HEAD'].includes(method)) {
    const csrf = await api('/auth/csrf');
    headers[csrf.headerName] = csrf.token;
  }
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const response = await fetch('/api' + path, {method, credentials:'include', headers,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body)});
  const data = response.status === 204 ? null : await response.json();
  if (!response.ok) throw Object.assign(new Error(data?.detail || 'Falha na operação.'), {status:response.status});
  return data;
}
export async function list(path) {
  const items = [];
  for (let page=0;;page++) {
    const data = await api(path+(path.includes('?')?'&':'?')+'size=100&page='+page);
    items.push(...data.items);
    if (!data.items.length || items.length >= data.total) return items;
  }
}
export async function requireRole(role) {
  try {
    const user = await api('/auth/me');
    if (user.papel !== role) {
      location.href = user.papel === 'ADMIN' ? '/admin-portal.html' : '/portal.html';
      throw new Error('Redirecionando para sua área.');
    }
    return user;
  } catch (error) {
    if (error.status === 401) location.href = '/cadastro.html'+(role==='ADMIN'?'?admin=1':'')+'#login';
    throw error;
  }
}
export async function logout() { await api('/auth/logout','POST'); location.href='/cadastro.html#login'; }
export const esc = value => String(value??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const money = value => Number(value||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
