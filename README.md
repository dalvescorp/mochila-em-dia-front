# Mochila em Dia - Front-end

Front-end do MVP da sprint **Desenvolvimento Full Stack Básico** (Pós-Graduação em Engenharia de Software, PUC-Rio).

O Mochila em Dia ajuda a família a não perder os prazos da escola. Na página você cadastra as matérias e as tarefas, provas e trabalhos de cada uma. Os cards mostram quanto falta para a entrega e mudam de cor quando a tarefa vence hoje ou está atrasada.

Feito só com HTML, CSS e JavaScript, sem framework.

A API fica em outro repositório: [mochila-em-dia-api](https://github.com/dalvescorp/mochila-em-dia-api).

## Como executar

1. Deixe a API rodando em `http://127.0.0.1:5000` (o passo a passo está no README do repositório da API).
2. Faça o download deste projeto e abra o arquivo `index.html` no navegador.

Não precisa instalar nada.

Se a API estiver em outro endereço, troque a constante `API` na primeira linha do `scripts.js`.

## O que dá para fazer

- Cadastrar, editar e remover matérias, cada uma com a sua cor
- Cadastrar tarefas, provas e trabalhos com data de entrega
- Editar uma tarefa, marcar como concluída ou reabrir
- Filtrar as tarefas por matéria
- Ver no topo quantas estão atrasadas, quantas vencem hoje e quantas vencem na semana

## Arquivos

- `index.html`: a estrutura da página
- `styles.css`: o visual
- `scripts.js`: as chamadas para a API e a montagem dos cards
