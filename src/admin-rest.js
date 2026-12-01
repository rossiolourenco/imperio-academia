import {api, list} from '../public/app-api.js';
export {api};
export async function loadAdmin() {
  const [students,catalog,contracts,charges,payments,exercises,models,sheets,enrollments,requests,notifications] =
    await Promise.all(['alunos','planos','contratos','cobrancas','pagamentos','exercicios','modelos','treinos','matriculas','solicitacoes','notificacoes'].map(x=>list('/admin/'+x)));
  const details = await Promise.all(models.filter(m=>m.status!=='ARQUIVADO').map(m=>api('/admin/modelos/'+m.id)));
  return {catalog,contracts,charges,enrollments,requests,sheets,
    students:students.map(s=>{
      const contract=contracts.find(c=>c.alunoId===s.id && ['ATIVO','AGUARDANDO','SUSPENSO'].includes(c.status));
      const due=charges.filter(c=>c.alunoId===s.id && c.status==='ABERTA').sort((a,b)=>a.vencimento.localeCompare(b.vencimento))[0];
      return {...s,plano:contract?.planoNome||'Sem contrato',situacao:due?.situacao==='VENCIDA'?'VENCIDO':contract?.status||'AGUARDANDO',
        facial:s.statusBiometria,contract,vencimento:due?.vencimento||'',modeloId:sheets.find(t=>t.alunoId===s.id)?.modeloId||''};
    }),
    exercises:exercises.map(e=>({...e,grupo:e.grupoMuscular})),
    models:details.map(m=>({...m,exercicios:m.exercicios.map(e=>({...e,exerciseId:e.exercicioId,dia:e.diaTreino,reps:e.repeticoes}))})),
    payments:payments.map(p=>({...p,alunoId:charges.find(c=>c.id===p.cobrancaId)?.alunoId,data:p.pagoEm?.slice(0,10),vencimento:charges.find(c=>c.id===p.cobrancaId)?.vencimento})),
    notifications:notifications.map(n=>({...n,data:n.criadaEm,ids:[]}))};
}
