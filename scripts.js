const API = 'http://127.0.0.1:5000';

let materias = [];
let tarefas = [];
let editando = null; // id da tarefa que está sendo editada
let editandoMateria = null; // id da matéria que está sendo editada

/* Faz a chamada para a API e devolve o JSON */
async function chamar(metodo, rota, corpo) {
  const opcoes = { method: metodo };
  if (corpo) {
    opcoes.headers = { 'Content-Type': 'application/json' };
    opcoes.body = JSON.stringify(corpo);
  }

  let resposta;
  try {
    resposta = await fetch(API + rota, opcoes);
  } catch (erro) {
    throw new Error('Não consegui falar com a API. Ela está rodando em ' + API + '?');
  }

  const dados = await resposta.json();
  if (!resposta.ok) {
    throw new Error(dados.mensagem || 'Confira os dados e tente de novo.');
  }
  return dados;
}

function avisar(texto, erro) {
  const p = document.getElementById('mensagem');
  p.textContent = texto;
  p.className = erro ? 'mensagem erro' : 'mensagem';
  p.hidden = false;
  if (!erro) setTimeout(() => { p.hidden = true; }, 3000);
}

/* Busca tudo de novo na API e redesenha a página */
async function carregar() {
  try {
    const filtro = document.getElementById('filtro-materia').value;
    const rota = filtro ? '/tarefas?materia_id=' + filtro : '/tarefas';

    materias = (await chamar('GET', '/materias')).materias;
    tarefas = (await chamar('GET', rota)).tarefas;

    mostrarResumo();
    mostrarSelects(filtro);
    mostrarTarefas();
    mostrarMaterias();
  } catch (erro) {
    avisar(erro.message, true);
  }
}

function mostrarResumo() {
  const pendentes = tarefas.filter(t => !t.concluida);
  document.getElementById('n-atrasadas').textContent = pendentes.filter(t => t.dias_restantes < 0).length;
  document.getElementById('n-hoje').textContent = pendentes.filter(t => t.dias_restantes === 0).length;
  document.getElementById('n-semana').textContent = pendentes.filter(t => t.dias_restantes > 0 && t.dias_restantes <= 7).length;
  document.getElementById('n-concluidas').textContent = tarefas.filter(t => t.concluida).length;
}

function mostrarSelects(filtroAtual) {
  const doForm = document.getElementById('tarefa-materia');
  const doFiltro = document.getElementById('filtro-materia');
  const escolhida = doForm.value;

  doForm.innerHTML = '';
  doFiltro.innerHTML = '';
  doFiltro.add(new Option('Todas as matérias', ''));

  if (materias.length === 0) {
    doForm.add(new Option('Cadastre uma matéria primeiro', ''));
  }
  materias.forEach(m => {
    doForm.add(new Option(m.nome, m.id));
    doFiltro.add(new Option(m.nome, m.id));
  });

  if (escolhida) doForm.value = escolhida;
  doFiltro.value = filtroAtual;
}

function textoPrazo(t) {
  if (t.concluida) return 'Concluída';
  if (t.dias_restantes < -1) return 'Atrasada há ' + (-t.dias_restantes) + ' dias';
  if (t.dias_restantes === -1) return 'Atrasada desde ontem';
  if (t.dias_restantes === 0) return 'Vence hoje';
  if (t.dias_restantes === 1) return 'Vence amanhã';
  return 'Vence em ' + t.dias_restantes + ' dias';
}

function dataBonita(iso) {
  const [ano, mes, dia] = iso.split('-');
  return dia + '/' + mes + '/' + ano;
}

function mostrarTarefas() {
  const lista = document.getElementById('lista-tarefas');
  lista.innerHTML = '';

  if (tarefas.length === 0) {
    lista.innerHTML = '<p class="vazio">Nenhuma tarefa por aqui. Adicione a primeira no formulário acima.</p>';
    return;
  }

  tarefas.forEach(t => {
    const card = document.createElement('article');
    card.className = 'card ' + t.situacao;
    card.innerHTML = `
      <div class="card-topo">
        <span class="materia"><i style="background:${t.materia_cor}"></i></span>
        <span class="tipo"></span>
      </div>
      <h3></h3>
      <p class="descricao"></p>
      <p class="prazo"><b>${textoPrazo(t)}</b> · ${dataBonita(t.data_entrega)}</p>
      <div class="card-acoes">
        <button class="concluir">${t.concluida ? 'Reabrir' : 'Concluir'}</button>
        <button class="editar">Editar</button>
        <button class="remover">Remover</button>
      </div>`;

    // textContent evita que algo digitado pelo usuário vire HTML
    card.querySelector('.materia').append(t.materia_nome);
    card.querySelector('.tipo').textContent = t.tipo;
    card.querySelector('h3').textContent = t.titulo;
    card.querySelector('.descricao').textContent = t.descricao || '';

    card.querySelector('.concluir').onclick = () => concluirTarefa(t);
    card.querySelector('.editar').onclick = () => editarTarefa(t);
    card.querySelector('.remover').onclick = () => removerTarefa(t);
    lista.appendChild(card);
  });
}

function mostrarMaterias() {
  const lista = document.getElementById('lista-materias');
  lista.innerHTML = '';

  if (materias.length === 0) {
    lista.innerHTML = '<p class="vazio">Nenhuma matéria cadastrada ainda.</p>';
    return;
  }

  materias.forEach(m => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-topo">
        <span class="materia"><i style="background:${m.cor}"></i></span>
      </div>
      <p class="descricao"></p>
      <p class="prazo"><b>${m.pendentes}</b> pendentes de ${m.total_tarefas} tarefas</p>
      <div class="card-acoes">
        <button class="ver">Ver tarefas</button>
        <button class="editar">Editar</button>
        <button class="remover">Remover</button>
      </div>`;

    card.querySelector('.materia').append(m.nome);
    card.querySelector('.descricao').textContent = m.professor || 'Sem professor informado';

    card.querySelector('.ver').onclick = () => {
      document.getElementById('filtro-materia').value = m.id;
      trocarTela('tarefas');
      carregar();
    };
    card.querySelector('.editar').onclick = () => editarMateria(m);
    card.querySelector('.remover').onclick = () => removerMateria(m);
    lista.appendChild(card);
  });
}

/* ---------- tarefas ---------- */

async function salvarTarefa(evento) {
  evento.preventDefault();

  const tarefa = {
    titulo: document.getElementById('tarefa-titulo').value,
    descricao: document.getElementById('tarefa-descricao').value,
    tipo: document.getElementById('tarefa-tipo').value,
    data_entrega: document.getElementById('tarefa-data').value,
    materia_id: Number(document.getElementById('tarefa-materia').value)
  };

  if (!tarefa.materia_id) {
    avisar('Cadastre uma matéria antes de criar tarefas.', true);
    return;
  }

  try {
    if (editando) {
      tarefa.id = editando;
      await chamar('PUT', '/tarefa', tarefa);
      avisar('Tarefa atualizada.');
    } else {
      await chamar('POST', '/tarefa', tarefa);
      avisar('Tarefa adicionada.');
    }
    limparFormTarefa();
    carregar();
  } catch (erro) {
    avisar(erro.message, true);
  }
}

function editarTarefa(t) {
  editando = t.id;
  document.getElementById('tarefa-titulo').value = t.titulo;
  document.getElementById('tarefa-descricao').value = t.descricao || '';
  document.getElementById('tarefa-tipo').value = t.tipo;
  document.getElementById('tarefa-data').value = t.data_entrega;
  document.getElementById('tarefa-materia').value = t.materia_id;

  document.getElementById('titulo-form').textContent = 'Editando tarefa';
  document.getElementById('botao-salvar').textContent = 'Salvar alterações';
  document.getElementById('botao-cancelar').hidden = false;
  document.getElementById('form-tarefa').scrollIntoView({ behavior: 'smooth' });
}

function limparFormTarefa() {
  editando = null;
  document.getElementById('form-tarefa').reset();
  document.getElementById('titulo-form').textContent = 'Nova tarefa';
  document.getElementById('botao-salvar').textContent = 'Adicionar tarefa';
  document.getElementById('botao-cancelar').hidden = true;
}

async function concluirTarefa(t) {
  try {
    await chamar('PUT', '/tarefa', { id: t.id, concluida: !t.concluida });
    carregar();
  } catch (erro) {
    avisar(erro.message, true);
  }
}

async function removerTarefa(t) {
  if (!confirm('Remover a tarefa "' + t.titulo + '"?')) return;
  try {
    await chamar('DELETE', '/tarefa?id=' + t.id);
    avisar('Tarefa removida.');
    carregar();
  } catch (erro) {
    avisar(erro.message, true);
  }
}

/* ---------- matérias ---------- */

async function salvarMateria(evento) {
  evento.preventDefault();

  const materia = {
    nome: document.getElementById('materia-nome').value,
    professor: document.getElementById('materia-professor').value,
    cor: document.getElementById('materia-cor').value
  };

  try {
    if (editandoMateria) {
      materia.id = editandoMateria;
      await chamar('PUT', '/materia', materia);
      avisar('Matéria atualizada.');
    } else {
      await chamar('POST', '/materia', materia);
      avisar('Matéria adicionada.');
    }
    limparFormMateria();
    carregar();
  } catch (erro) {
    avisar(erro.message, true);
  }
}

function editarMateria(m) {
  editandoMateria = m.id;
  document.getElementById('materia-nome').value = m.nome;
  document.getElementById('materia-professor').value = m.professor || '';
  document.getElementById('materia-cor').value = m.cor;

  document.getElementById('titulo-form-materia').textContent = 'Editando matéria';
  document.getElementById('botao-salvar-materia').textContent = 'Salvar alterações';
  document.getElementById('botao-cancelar-materia').hidden = false;
  document.getElementById('form-materia').scrollIntoView({ behavior: 'smooth' });
}

function limparFormMateria() {
  editandoMateria = null;
  document.getElementById('form-materia').reset();
  document.getElementById('titulo-form-materia').textContent = 'Nova matéria';
  document.getElementById('botao-salvar-materia').textContent = 'Adicionar matéria';
  document.getElementById('botao-cancelar-materia').hidden = true;
}

async function removerMateria(m) {
  if (!confirm('Remover "' + m.nome + '" e as ' + m.total_tarefas + ' tarefas dela?')) return;
  try {
    await chamar('DELETE', '/materia?id=' + m.id);
    if (editandoMateria === m.id) limparFormMateria();
    document.getElementById('filtro-materia').value = '';
    avisar('Matéria removida.');
    carregar();
  } catch (erro) {
    avisar(erro.message, true);
  }
}

/* ---------- navegação ---------- */

function trocarTela(nome) {
  document.getElementById('tela-tarefas').hidden = nome !== 'tarefas';
  document.getElementById('tela-materias').hidden = nome !== 'materias';
  document.querySelectorAll('.aba').forEach(aba => {
    aba.classList.toggle('ativa', aba.dataset.tela === nome);
  });
}

document.querySelectorAll('.aba').forEach(aba => {
  aba.onclick = () => trocarTela(aba.dataset.tela);
});
document.getElementById('form-tarefa').onsubmit = salvarTarefa;
document.getElementById('form-materia').onsubmit = salvarMateria;
document.getElementById('botao-cancelar').onclick = limparFormTarefa;
document.getElementById('botao-cancelar-materia').onclick = limparFormMateria;
document.getElementById('filtro-materia').onchange = carregar;

document.getElementById('link-docs').href = API + '/';
document.getElementById('hoje').textContent = new Date().toLocaleDateString('pt-BR', {
  weekday: 'long', day: 'numeric', month: 'long'
});

carregar();
