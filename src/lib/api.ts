const API = import.meta.env.VITE_API_URL || '/api';
export class ApiError extends Error {
 constructor(readonly status: number) {
   super(`API ${status}`);
 }
}
export async function api<T>(path:string, options:RequestInit={}):Promise<T>{
 const headers = new Headers(options.headers);
 if (options.body != null && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
   headers.set('Content-Type', 'application/json');
 }
 const response=await fetch(`${API}${path}`,{...options,credentials:'include',headers});
 if(!response.ok) throw new ApiError(response.status);
 return response.json() as Promise<T>;
}
export const sitePublicado=()=>api<{id:string|null;conteudo:SiteContent}>('/site');
export const meuPerfil=()=>api<{id:string;email:string}>('/auth/me');
export const entrar=(email:string,senha:string)=>api<{ok:boolean}>('/auth/login',{method:'POST',body:JSON.stringify({email,senha})});
export const sair=()=>api<{ok:boolean}>('/auth/logout',{method:'POST'});
export const rascunho=()=>api<{id:string|null;conteudo:SiteContent}>('/admin/draft');
export const salvarRascunho=(conteudo:SiteContent)=>api<{id:string}>('/admin/draft',{method:'PUT',body:JSON.stringify({conteudo})});
export const publicar=()=>api<{id:string}>('/admin/publish',{method:'POST'});
export type SiteContent={banner?:Record<string,unknown>;apresentacao?:Record<string,unknown>;planos?:Array<Record<string,unknown>>;galeria?:Array<Record<string,unknown>>;contato?:Record<string,unknown>;config_visual?:Record<string,unknown>};
