import {api,list,requireRole,logout,esc,money} from './app-api.js';
const $=id=>document.getElementById(id);
const sections={inicio:'Visão geral',treinos:'Meus treinos',biblioteca:'Biblioteca',evolucao:'Evolução de cargas',frequencia:'Frequência',plano:'Meu plano',notificacoes:'Notificações',perfil:'Meu perfil',suporte:'Suporte'};
const days=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const field=(label,name,value='',type='text',extra='required')=>`<div class="field"><label>${esc(label)}<input name="${name}" value="${esc(value)}" type="${type}" ${extra}></label></div>`;
const opts=(items,value)=>items.map(([id,name])=>`<option value="${esc(id)}" ${String(id)===String(value)?'selected':''}>${esc(name)}</option>`).join('');
const select=(label,name,items,value)=>`<div class="field"><label>${label}<select name="${name}">${opts(items,value)}</select></label></div>`;
const btn=(text,action,id='')=>`<button class="btn outline sm" type="button" data-action="${action}" data-id="${esc(id)}">${text}</button>`;
const form=(name,body,label='Salvar')=>`<form data-form="${name}">${body}<div class="actions"><button type="submit" class="btn">${label}</button></div></form>`;
const card=(title,body)=>`<div class="card"><h2>${esc(title)}</h2>${body}</div>`;
const empty='<p class="muted">Nenhum registro encontrado.</p>';
const table=(heads,rows)=>rows.length?`<div style="overflow:auto"><table style="width:100%"><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(v=>`<td style="padding:12px">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty;
let state, current=location.hash.slice(1)||'inicio', draft=null;
let toastTimer;
function toast(text){$('toast').textContent=text;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),6000);}
function modal(title,body){$('modalTitle').textContent=title;$('modalDesc').textContent='';$('modalBody').innerHTML=body+btn('Fechar','close');$('modalBg').classList.add('show');}
function navigate(id){if(!sections[id])id='inicio';current=id;document.querySelectorAll('.section').forEach(x=>x.classList.toggle('active',x.id===id));document.querySelectorAll('#nav [data-id]').forEach(x=>x.classList.toggle('active',x.dataset.id===id));$('crumb').textContent=sections[id];$('sidebar').classList.remove('open');$('shade').classList.remove('show');history.replaceState(null,'','#'+id);}
window.addEventListener('hashchange',()=>{if(state)navigate(location.hash.slice(1));});
async function load(){
 const [profile,dashboard,contracts,charges,payments,enrollments,requests,sheets,models,exercises,loads,routine,frequency,notifications,preferences,plans,home]=await Promise.all([
 api('/me'),api('/me/dashboard'),list('/me/contratos'),list('/me/cobrancas'),list('/me/pagamentos'),list('/me/matriculas'),list('/me/solicitacoes'),
 list('/me/treinos'),list('/me/modelos'),list('/me/exercicios'),list('/me/cargas'),api('/me/rotina'),api('/me/frequencia?size=100'),list('/me/notificacoes'),api('/me/preferencias'),list('/public/planos'),api('/public/home')]);
 const detailed=await Promise.all(sheets.map(s=>api('/me/treinos/'+s.id)));
 state={profile,dashboard,contracts,charges,payments,enrollments,requests,sheets:detailed,models,exercises,loads,routine,frequency,notifications,preferences,plans,home};
 render();
}
function render(){
 const s=state,p=s.profile,c=s.contracts.find(c=>['ATIVO','AGUARDANDO','SUSPENSO'].includes(c.status)),d=s.dashboard;
 $('sideName').textContent=p.nome;$('topGreeting').textContent='Olá, '+p.nome.split(' ')[0];$('topAvatar').textContent=p.nome.slice(0,1);
 $('inicio').innerHTML=card('Olá, '+p.nome,`<p>Acompanhe sua jornada na Império Fitness.</p><div class="stats"><div class="stat">Plano <strong>${esc(c?.planoNome||'Aguardando matrícula')}</strong></div><div class="stat">Presenças no mês <strong>${d.presencasNoMes}</strong></div><div class="stat">Próximo vencimento <strong>${esc(d.proximoVencimento?.vencimento||'—')}</strong></div></div>`)+card('Próximo treino',`<p>${esc(d.proximoTreino?.dataProgramada||'Configure sua rotina semanal.')}</p>${btn('Meus treinos','go','treinos')}`)+card('Avisos',d.avisos.map(n=>`<p><strong>${esc(n.titulo)}</strong> ${esc(n.mensagem)}</p>`).join('')||empty);
 $('treinos').innerHTML=card('Minhas fichas',s.sheets.map(t=>`<div class="card"><h3>${esc(t.nome)}</h3><p>${esc(t.status)} · ${esc(t.origem)}</p>${t.exercicios.map(e=>`<div class="exercise"><div class="info"><strong>${esc(e.nome)}</strong><small>Dia ${esc(e.diaTreino)} · ${e.series} × ${esc(e.repeticoes)}</small></div>${btn('Ver execução','exercise',e.exercicioId)}${t.status==='APROVADO'?btn('Registrar carga','load',e.id):''}</div>`).join('')}<div class="actions">${btn('Renomear','rename',t.id)}${['RASCUNHO','REJEITADO'].includes(t.status)?btn('Editar ficha','edit-sheet',t.id)+btn('Solicitar avaliação','submit-sheet',t.id):''}</div></div>`).join('')||empty)+
 card('Criar meu treino',form('from-model',field('Nome da ficha','nome')+select('Modelo oficial','modeloId',[['','Selecione'],...s.models.map(m=>[m.id,m.nome])]),'Criar a partir do modelo')+btn('Montar do zero','new-sheet'))+
 card('Rotina semanal',`<p>Selecione ${c?.limiteAcessosSemana||3} dias. As presenças são registros separados da programação.</p>`+form('routine',days.map((name,i)=>`<label style="display:inline-block;padding:12px"><input name="dias" type="checkbox" value="${i}" ${s.routine.diasEfetivos.includes(i)?'checked':''}> ${name}</label>`).join('')+select('Aplicar','modo',[['fixa','Rotina fixa'],['semana','Somente nesta semana']]),'Salvar rotina'));
 $('biblioteca').innerHTML=card('Biblioteca de exercícios',`<div class="field"><label>Buscar<input id="exercise-search" placeholder="Nome ou grupo muscular"></label></div><div id="exercise-results">${exerciseCards(s.exercises)}</div>`);
 $('evolucao').innerHTML=card('Histórico de cargas',table(['Exercício','Carga','Data'],s.loads.map(l=>[esc(l.nome||s.sheets.flatMap(x=>x.exercicios).find(e=>e.id===l.fichaExercicioId)?.nome||'Exercício'),`${l.cargaKg} kg`,esc(l.registradoEm?.slice(0,10))])))+
 card('Meta mensal',`<p>${d.presencasNoMes} presenças / ${p.metaMensal} previstas. Ajuste a meta em Meu perfil.</p>`);
 $('frequencia').innerHTML=card('Minha frequência',`<p>Catraca não integrada. Registros acadêmicos feitos pelo administrador.</p><p>${s.frequency.estatisticas.diasPresentes} dias presentes no período.</p>`+table(['Data','Resultado','Origem'],s.frequency.registros.items.map(r=>[esc(r.ocorridoEm),esc(r.resultado),esc(r.origem)])));
 $('plano').innerHTML=card('Meu contrato',c?`<h3>${esc(c.planoNome)}</h3><p>${esc(c.status)} · ${money(c.precoContratado)}</p>`+form('request',select('Solicitação','tipo',[['TROCA','Troca de plano'],['CANCELAMENTO','Cancelamento']])+select('Novo plano (somente troca)','planoDestinoId',s.plans.map(p=>[p.id,p.nome+' · '+money(p.precoAtual)]))+field('Motivo','motivo'),'Enviar solicitação'):
 form('enroll',select('Plano desejado','planoId',s.plans.map(p=>[p.id,p.nome+' · '+money(p.precoAtual)])),'Solicitar matrícula'))+
 card('Matrículas',table(['Plano','Situação'],s.enrollments.map(e=>[esc(s.plans.find(p=>p.id===e.planoId)?.nome||e.planoId),esc(e.status)])))+
 card('Mensalidades',table(['Competência','Vencimento','Valor','Saldo','Situação'],s.charges.map(b=>[esc(b.competencia),esc(b.vencimento),money(b.valor),money(b.saldo),esc(b.situacao||b.status)])))+
 card('Pagamentos simulados',table(['Data','Valor','Forma'],s.payments.map(p=>[esc(p.pagoEm?.slice(0,10)),money(p.valor),esc(p.forma)])))+
 card('Solicitações',table(['Tipo','Situação','Motivo'],s.requests.map(r=>[esc(r.tipo),esc(r.status),esc(r.motivo)])));
 $('notificacoes').innerHTML=card('Minhas notificações',s.notifications.map(n=>`<div class="notification"><div><strong>${esc(n.titulo)}</strong><p>${esc(n.mensagem)}</p>${n.lidaEm?'Lida':btn('Marcar como lida','read',n.id)}</div></div>`).join('')||empty)+
 card('Preferências',form('preferences',['GERAL','TREINO','COBRANCA','PROMOCOES','FREQUENCIA','ANIVERSARIO'].map(cat=>`<label class="mini-row">${cat}<input type="checkbox" name="${cat}" ${s.preferences.some(p=>p.categoria===cat&&p.canal==='PORTAL'&&p.habilitada)?'checked':''}></label>`).join('')));
 $('perfil').innerHTML=card('Meu perfil',form('profile',field('Nome completo','nome',p.nome)+field('E-mail','email',p.email,'email','readonly')+field('Nascimento','nascimento',p.dataNascimento,'date','readonly')+field('Celular','celular',p.celular)+field('Objetivo','objetivo',p.objetivo,'text','maxlength="120"')+field('Meta mensal de presenças','metaMensal',p.metaMensal,'number','required min="0" max="62"')))+
 card('Trocar senha',form('password',field('Senha atual','senhaAtual','','password')+field('Nova senha','senha','','password','required minlength="12" maxlength="64"')+field('Confirme a nova senha','confirmacaoSenha','','password'),'Alterar senha e sair'))+
 card('Biometria','<p>Não integrada nesta apresentação; nenhum dado biométrico é coletado.</p>');
 const contact=s.home.conteudo?.contato;
 $('suporte').innerHTML=card('Fale com a academia',`<p>${esc(contact?.endereco||'Procure a recepção da academia.')}</p><p>${esc(contact?.horarios||'')}</p>${contact?.waLink&&/^https:\/\/wa.me\//.test(contact.waLink)?`<a class="btn" href="${esc(contact.waLink)}" target="_blank" rel="noopener">WhatsApp</a>`:'<p>Contato externo ainda não configurado.</p>'}`);
 navigate(current);
}
function exerciseCards(items){return items.map(e=>`<div class="exercise"><div class="info"><strong>${esc(e.nome)}</strong><small>${esc(e.grupoMuscular)}</small></div>${btn('Ver exercício','exercise',e.id)}</div>`).join('')||empty;}
function drawEditor(){
 modal(draft.id?'Editar ficha':'Criar ficha',form('sheet',field('Nome','nome',draft.nome)+`<div id="sheet-rows">${draft.exercicios.map((e,i)=>`<div class="card" data-row>${select('Exercício','exercicioId',state.exercises.map(x=>[x.id,x.nome]),e.exercicioId)}${field('Dia/grupo','diaTreino',e.diaTreino||'A','text','required pattern="[A-Z0-9]{1,10}"')}${field('Séries','series',e.series||3,'number','required min="1" max="30"')}${field('Repetições','repeticoes',e.repeticoes||'12')}${btn('Remover','remove-row',i)}</div>`).join('')}</div>${btn('Adicionar exercício','add-row')}`));
}
document.addEventListener('click',async event=>{
 const b=event.target.closest('[data-action]');if(!b||!state)return;const {action:a,id}=b.dataset;
 try{
 if(a==='go')navigate(id);if(a==='close')$('modalBg').classList.remove('show');if(a==='logout')await logout();
 if(a==='exercise'){const e=state.exercises.find(e=>e.id===id);if(e)modal(e.nome,`<p>${esc(e.instrucoes)}</p>${e.midiaId?`<img style="max-width:100%" src="/api/me/midias/${e.midiaId}" alt="${esc(e.nome)}">`:'<p>Consulte um instrutor para orientação de execução.</p>'}`);}
 if(a==='load')modal('Registrar carga',form('load',field('ID','fichaExercicioId',id,'hidden')+field('Carga (kg)','cargaKg',0,'number','required min="0" max="99999" step="0.01"')+field('Observação','observacao','','text','maxlength="300"')));
 if(a==='rename'){const t=state.sheets.find(t=>t.id===id);modal('Renomear ficha',form('rename',field('ID','id',id,'hidden')+field('Nome','nome',t.nome)));}
 if(a==='new-sheet'||a==='edit-sheet'){draft=a==='new-sheet'?{nome:'',exercicios:[{}]}:structuredClone(state.sheets.find(t=>t.id===id));drawEditor();}
 if(a==='add-row'||a==='remove-row'){readDraft();if(a==='add-row')draft.exercicios.push({});else draft.exercicios.splice(Number(id),1);drawEditor();}
 if(a==='submit-sheet'){await api('/me/treinos/'+id+'/aprovacao','POST');await load();toast('Ficha enviada para avaliação.');}
 if(a==='read'){await api('/me/notificacoes/'+id+'/leitura','POST');await load();}
 }catch(error){toast(error.message);}
});
function readDraft(){draft.nome=document.querySelector('[data-form=sheet] [name=nome]').value;draft.exercicios=[...document.querySelectorAll('[data-row]')].map((row,i)=>{const d=Object.fromEntries([...row.querySelectorAll('input,select')].map(x=>[x.name,x.value]));return {...d,series:Number(d.series),ordem:i};});}
document.addEventListener('submit',async event=>{
 const f=event.target;if(!f.dataset.form)return;event.preventDefault();const b=f.querySelector('[type=submit]');b.disabled=true;
 const d=Object.fromEntries(new FormData(f));const a=f.dataset.form;
 try{
 if(a==='profile')await api('/me','PATCH',{nome:d.nome,celular:d.celular.replace(/[^0-9+]/g,''),objetivo:d.objetivo,metaMensal:Number(d.metaMensal),revisao:state.profile.revisao});
 if(a==='password'){await api('/auth/password','POST',d);location.href='/cadastro.html#login';return;}
 if(a==='routine'){const dias=new FormData(f).getAll('dias').map(Number);await api(d.modo==='fixa'?'/me/rotina':'/me/rotina/excecoes',d.modo==='fixa'?'PUT':'POST',d.modo==='fixa'?{dias}:{dias,semanaInicio:state.routine.semanaInicio,motivo:'Ajuste semanal pelo aluno'});}
 if(a==='load')await api('/me/cargas','POST',{...d,cargaKg:Number(d.cargaKg)});
 if(a==='rename'){const t=state.sheets.find(t=>t.id===d.id);await api('/me/treinos/'+d.id,'PATCH',{nome:d.nome,revisao:t.revisao});}
 if(a==='from-model')await api('/me/treinos','POST',{nome:d.nome,modeloId:d.modeloId,exercicios:[]});
 if(a==='sheet'){readDraft();await api('/me/treinos'+(draft.id?'/'+draft.id:''),draft.id?'PUT':'POST',{nome:draft.nome,exercicios:draft.exercicios,...(draft.id?{revisao:draft.revisao}:{modeloId:null})});}
 if(a==='preferences')await api('/me/preferencias','PUT',{preferencias:['GERAL','TREINO','COBRANCA','PROMOCOES','FREQUENCIA','ANIVERSARIO'].map(categoria=>({categoria,canal:'PORTAL',habilitada:d[categoria]==='on'}))});
 if(a==='request'){const c=state.contracts.find(c=>['ATIVO','AGUARDANDO','SUSPENSO'].includes(c.status));await api('/me/solicitacoes','POST',{...d,contratoId:c.id,planoDestinoId:d.tipo==='TROCA'?d.planoDestinoId:null});}
 if(a==='enroll')await api('/me/matriculas','POST',d);
 $('modalBg').classList.remove('show');await load();toast('Dados salvos no PostgreSQL.');
 }catch(error){toast(error.message);}finally{b.disabled=false;}
});
document.addEventListener('input',e=>{if(e.target.id==='exercise-search')$('exercise-results').innerHTML=exerciseCards(state.exercises.filter(x=>(x.nome+' '+x.grupoMuscular).toLowerCase().includes(e.target.value.toLowerCase())));});
async function init(){
 document.querySelector('.content').style.visibility='hidden';
 // As interações originais inline eram de protótipo; os eventos abaixo usam a API.
 document.querySelectorAll('*').forEach(el=>[...el.attributes].filter(a=>/^on/.test(a.name)).forEach(a=>el.removeAttribute(a.name)));
 await requireRole('ALUNO');
 const section=document.createElement('section');section.id='frequencia';section.className='section';document.querySelector('.content').append(section);
 $('nav').innerHTML=Object.entries(sections).map(([id,label])=>`<button class="nav" data-action="go" data-id="${id}">${label}</button>`).join('');
 $('mobileBottom').innerHTML=Object.entries(sections).slice(0,5).map(([id,label])=>btn(label,'go',id)).join('');
 const exit=document.querySelector('form[action="/logout"]');exit.outerHTML=btn('Sair da conta','logout');
 const menu=document.querySelector('.top button');if(menu)menu.addEventListener('click',()=>{const open=$('sidebar').classList.toggle('open');$('shade').classList.toggle('show',open);});
 $('shade').addEventListener('click',()=>{$('sidebar').classList.remove('open');$('shade').classList.remove('show');});
 $('modalBg').addEventListener('click',e=>{if(e.target===$('modalBg'))$('modalBg').classList.remove('show');});
 await load();document.querySelector('.content').style.visibility='visible';
}
init().catch(error=>{document.querySelector('.content').textContent=error.message;document.querySelector('.content').style.visibility='visible';});
