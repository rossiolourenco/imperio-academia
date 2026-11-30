
import './styles.css';

const sections = ['visao', 'cadastrar', 'treinos', 'planos', 'notificacoes'];

const demoMessage =
  'Demonstração: formulário preenchido. No sistema real, essa ação será processada pelo Spring Boot.';

// Navegação entre as seções
function showSection(id) {
  const sectionId = sections.includes(id) ? id : 'visao';

  document.querySelectorAll('section.section').forEach((section) => {
    section.classList.toggle('active', section.id === sectionId);
  });

  document.querySelectorAll('[data-portal]').forEach((link) => {
    link.classList.toggle(
      'uitem-active',
      link.dataset.portal === sectionId
    );
  });

  history.replaceState(null, '', `#${sectionId}`);
  window.scrollTo({ top: 0, behavior: 'auto' });
}

window.showSection = showSection;

// Abrir detalhes do aluno
function openAluno(button) {
  const data = button.dataset;

  const fields = [
    ['Nome completo', data.nome],
    ['E-mail', data.email],
    ['Celular', data.celular],
    ['Data de nascimento', data.nascimento],
    ['Plano', data.plano],
    ['Situação do plano', data.situacao],
    ['Cadastro facial', data.facial],
    ['Vencimento', data.vencimento],
  ];

  const root = document.getElementById('alunoDetalhes');

  if (!root) return;

  root.replaceChildren();

  fields.forEach(([label, value]) => {
    const paragraph = document.createElement('p');
    const strong = document.createElement('strong');

    strong.textContent = `${label}: `;

    paragraph.append(
      strong,
      document.createTextNode(value || 'Não informado')
    );

    root.append(paragraph);
  });

  const nome = document.getElementById('editAlunoNome');
  const celular = document.getElementById('editAlunoCelular');
  const nascimento = document.getElementById('editAlunoNascimento');
  const facial = document.getElementById('editAlunoFacial');
  const modal = document.getElementById('alunoModal');

  if (nome) nome.value = data.nome || '';
  if (celular) celular.value = data.celular || '';
  if (nascimento) nascimento.value = data.nascimento || '';
  if (facial) facial.value = data.facial || 'PENDENTE';

  modal?.showModal();
}

window.openAluno = openAluno;

// Abrir gerenciamento de plano
function openPlano(button) {
  const data = button.dataset;

  const nome = document.getElementById('planoAlunoNome');
  const plano = document.getElementById('planoNome');
  const situacao = document.getElementById('planoSituacao');
  const vencimento = document.getElementById('planoVencimento');
  const modal = document.getElementById('planoModal');

  if (nome) nome.textContent = `Plano de ${data.nome}`;
  if (plano) plano.value = data.plano || '3 acessos por semana';
  if (situacao) situacao.value = data.situacao || 'AGUARDANDO';
  if (vencimento) vencimento.value = data.vencimento || '';

  modal?.showModal();
}

window.openPlano = openPlano;

// Editar modelo de treino
function editModelo(button) {
  const data = button.dataset;

  const id = document.getElementById('modeloId');
  const nome = document.getElementById('modeloNome');
  const divisao = document.getElementById('modeloDivisao');
  const exercicios = document.getElementById('modeloExercicios');
  const submit = document.getElementById('modeloSubmit');
  const form = document.getElementById('modeloForm');

  if (id) {
    id.disabled = false;
    id.value = data.id || '';
  }

  if (nome) nome.value = data.nome || '';
  if (divisao) divisao.value = data.divisao || 'ABC';
  if (exercicios) exercicios.value = data.exercicios || '';
  if (submit) submit.textContent = 'Salvar alterações';

  form?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}

window.editModelo = editModelo;

// Limpar formulário de modelo de treino
function resetModelo() {
  const form = document.getElementById('modeloForm');
  const id = document.getElementById('modeloId');
  const submit = document.getElementById('modeloSubmit');

  form?.reset();

  if (id) id.disabled = true;
  if (submit) submit.textContent = '+ Salvar modelo';
}

window.resetModelo = resetModelo;

// Configurar interações do protótipo
function bindPrototypeInteractions() {
  // Navegação
  document.querySelectorAll('[data-portal]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      showSection(link.dataset.portal);
    });
  });

  // Formulários demonstrativos
  document.querySelectorAll('form[data-demo]').forEach((form) => {
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      window.alert(demoMessage);
    });
  });

  // Seleção de destinatário das notificações
  const recipients = document.getElementById('destinatarios');
  const specificStudent = document.getElementById('alunoDestino');

  if (recipients && specificStudent) {
    recipients.addEventListener('change', () => {
      specificStudent.classList.toggle(
        'hidden',
        recipients.value !== 'ALUNO'
      );
    });
  }

  // Fechar modal ao clicar fora do conteúdo
  document.querySelectorAll('dialog.modal').forEach((dialog) => {
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        dialog.close();
      }
    });
  });
}

// Inicialização
bindPrototypeInteractions();

window.addEventListener('hashchange', () => {
  showSection(location.hash.slice(1));
});

showSection(location.hash.slice(1) || 'visao');
