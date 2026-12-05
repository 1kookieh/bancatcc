# BancaTCC

Sistema web para agendar bancas de TCC e enviar o PDF do trabalho. Foi desenvolvido como atividade N2 da disciplina de Tecnologia e Construção de Software I.

| | |
| --- | --- |
| Aluno | Igor Santos Chediack Pimenta Bueno |
| Professor | Daniel Correa da Silva |
| Disciplina | Tecnologia e Construção de Software I |

## Sobre o projeto

O sistema acompanha a etapa final do TCC. O aluno cadastra o trabalho e envia o PDF, o orientador aprova a versão que vai para a banca, o aluno solicita a defesa escolhendo os avaliadores, a data e a sala, e o coordenador confirma o agendamento. Depois da defesa, cada membro registra a nota e o parecer, e o sistema calcula a nota final e o resultado.

Os dados seguem o Modelo Entidade-Relacionamento fornecido no enunciado. Como o JSON Server não guarda arquivos, a coleção `arquivos` registra apenas os metadados do PDF (nome, tamanho, tipo, versão e data).

## Tecnologias

- React 19 com Vite
- TypeScript em modo `strict`
- React Router
- Bootstrap 5
- JSON Server 0.17.4 como API simulada

## Como executar

É preciso ter o Node.js instalado. Na pasta do projeto, instale as dependências e abra dois terminais, um para a API e outro para a aplicação.

```
npm install
npm run api
npm run dev
```

A API fica em http://localhost:3001 e a aplicação em http://localhost:5173. Para conferir se o projeto compila, use `npm run build`.

## Primeiro acesso e fluxo de uso

O `db.json` começa com um único coordenador (Helena) e um curso. Todo o resto é criado pelas telas. A senha da coordenadora é `123`.

| Perfil | E-mail |
| --- | --- |
| Coordenador | helena@univ.edu.br |

O fluxo para testar do zero:

1. A coordenadora entra e cadastra o período letivo, a turma (vinculada a um curso e a um período) e as salas. Cursos novos também são cadastrados por ela.
2. Alunos e professores criam a conta em "Criar conta de aluno ou professor", na tela de login. O aluno escolhe a turma e já pode entrar. O professor fica inativo até a coordenadora liberar o acesso no botão "Ativar" da tela Professores.
3. A coordenadora também pode cadastrar professores direto, em Professores, e ativar ou desativar alunos em Alunos. Os alunos só entram pelo cadastro da tela de login.
4. A partir daí vale o fluxo do TCC: o aluno cadastra o trabalho e envia o PDF, o orientador aprova, o aluno solicita a banca, a coordenadora confirma e os membros avaliam.

Só existe um coordenador. O cadastro pela tela de login aceita apenas aluno e professor, e a aplicação recusa a criação de um segundo coordenador. A regra fica no serviço de usuários; o JSON Server sozinho não oferece essa garantia.

O enunciado pede um `db.json` com dados de teste. Por pedido do professor, o `db.json` começa enxuto e os dados de teste ficam no `db.exemplo.json`.

Para ver o sistema já com dados (alunos, professores, TCCs e bancas), use `npm run api:exemplo` no lugar de `npm run api`. Ele sobe a API sobre o `db.exemplo.json`. Todos os usuários do exemplo têm a senha `123`.

| Perfil | E-mails do exemplo |
| --- | --- |
| Aluno | ana@univ.edu.br, bruno@univ.edu.br, clara@univ.edu.br |
| Professor | carlos@univ.edu.br, marina@univ.edu.br, roberto@univ.edu.br, paula@univ.edu.br |
| Professor externo | fernando@externa.edu.br |
| Coordenador | helena@univ.edu.br |

## Decisões

- Campos de chave estrangeira opcionais, como `salaId` de uma banca remota, não são gravados como `null`. O JSON Server 0.17 apaga documentos com chave nula a cada exclusão, então o campo simplesmente não existe. Por isso o reagendamento e a edição do TCC usam PUT, que também remove o que deixou de valer.
- O código da turma é único no sistema inteiro.

## Estrutura de pastas

```
bancatcc/
├── db.json            banco inicial: só a coordenadora e um curso
├── db.exemplo.json    banco com dados de teste (npm run api:exemplo)
├── exemplos/          PDF de exemplo para testar o envio
└── src/
    ├── components/    componentes reutilizáveis (Button, Input, Table, Modal...)
    ├── models/        interfaces, tipos de união e regras puras
    ├── pages/         telas, uma por rota
    ├── services/      acesso à API, sem fetch direto nas páginas
    ├── context/       contexto de autenticação
    ├── hooks/         useAuth e useCarregar
    ├── layouts/       layout com navbar e menu lateral
    └── utils/         datas, rótulos de status e menus por perfil
```

## Requisitos implementados

| Código | Requisito | Como foi feito |
| --- | --- | --- |
| RF01 | Login | Valida e-mail e senha em `/usuarios` e redireciona conforme o perfil. |
| RF02 | Manter salas | CRUD completo. |
| Extra | Cursos, turmas e alunos | A coordenadora mantém cursos e turmas e ativa ou desativa alunos. A coleção `turmas` não está no MER do enunciado. |
| Extra | Cadastro pelo login | Aluno e professor criam a conta em `/cadastro`. |
| RF03 | Manter períodos letivos | CRUD com a janela de agendamento e os prazos de envio. |
| RF04 | Manter professores | CRUD com titulação e marcação de membro externo. Professores que se cadastram sozinhos são liberados pela coordenadora. |
| RF05 | Cadastrar TCC | Título, resumo, palavras-chave, orientador e coorientador opcional. |
| RF06 | Enviar PDF | Formulário que registra uma nova versão em `/arquivos`. |
| RF07 | Validar arquivo | Aceita só PDF de até 20 MB e mostra a mensagem de erro. |
| RF08 | Histórico de versões | Tabela com o status de cada versão. |
| RF09 | Aprovar ou rejeitar PDF | O orientador decide. Aprovar a pré-banca muda o TCC para `APTO_BANCA`. |
| RF10 | Solicitar banca | Membros, data e hora, modalidade e sala ou link, só para TCC `APTO_BANCA`. |
| RF11 | Verificar conflito de sala | Impede duas bancas na mesma sala em horários sobrepostos. |
| RF12 | Agenda de bancas | Filtro por status e ações de confirmar, reagendar e cancelar. |
| RF13 | Registrar avaliação | Nota de 0 a 10 e parecer de cada membro. |
| RF14 | Calcular resultado | Média dos titulares: abaixo de 6,0 é `REPROVADO`; com média igual ou maior e algum membro exigindo correções é `APROVADO_COM_RESSALVAS`; nos demais casos é `APROVADO`. |

Os bônus RF15 a RF18 (disponibilidade do professor, ata, notificações e painel inicial) não foram implementados.
