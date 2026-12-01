# BancaTCC

Sistema de agendamento de banca de TCC e envio do PDF. Projeto da N2 de Tecnologia e Construção de Software I, feito com React, TypeScript, Bootstrap 5 e JSON Server.

Integrante: Igor Santos Chediack Pimenta Bueno

Professor: Daniel Correa da Silva

## Como executar

Use dois terminais na pasta do projeto.

```
npm install
npm run api
npm run dev
```

A API sobe em http://localhost:3001 e a aplicação em http://localhost:5173.

## Usuários de teste

Todos usam a senha 123.

| Perfil | E-mail |
| --- | --- |
| Aluno | ana@univ.edu.br, bruno@univ.edu.br, clara@univ.edu.br |
| Professor | carlos@univ.edu.br, marina@univ.edu.br, roberto@univ.edu.br, paula@univ.edu.br |
| Professor externo | fernando@externa.edu.br |
| Coordenador | helena@univ.edu.br |

## Requisitos implementados

- RF01 Login: valida e-mail e senha em /usuarios e redireciona conforme o perfil.
- RF02 Salas: CRUD completo.
- RF03 Períodos letivos: CRUD com a janela de agendamento e os prazos de envio.
- RF04 Professores: CRUD com titulação e marcação de membro externo.
- RF05 Cadastrar TCC: título, resumo, palavras-chave, orientador e coorientador opcional.
- RF06 Enviar PDF: formulário que registra uma nova versão em /arquivos.
- RF07 Validar arquivo: aceita só PDF de até 20 MB e mostra a mensagem de erro.
- RF08 Histórico de versões: tabela com o status de cada versão.
- RF09 Aprovar ou rejeitar PDF: o orientador decide, e aprovar a pré-banca muda o TCC para APTO_BANCA.
- RF10 Solicitar banca: membros, data e hora, modalidade e sala ou link, só para TCC APTO_BANCA.
- RF11 Verificar conflito de sala: impede duas bancas na mesma sala em horários sobrepostos.
- RF12 Agenda de bancas: filtro por status e ações de confirmar, reagendar e cancelar.
- RF13 Registrar avaliação: nota de 0 a 10 e parecer de cada membro.
- RF14 Calcular resultado: média dos titulares, REPROVADO abaixo de 6,0, APROVADO_COM_RESSALVAS quando algum membro exige correções e APROVADO nos demais casos.

Os bônus RF15 a RF18 (disponibilidade do professor, ata, notificações e painel inicial) não foram feitos.
