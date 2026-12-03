# Plano: Melhorias e problemas

Funcionalidade pedida pelo dono em 02/12/2026. Qualquer pessoa do app (inclusive quem está na Jornada) conta uma ideia de melhoria ou um problema; uma IA conversa com ela para entender bem o pedido; os administradores avaliam; o que for aprovado é programado pelo Claude Code no computador do dono, testado lá e, depois, publicado.

Este documento é a proposta. Nada foi programado ainda.

## 1. O caminho de um pedido

| # | Situação | Quem age | O que acontece |
|---|---|---|---|
| 1 | **Conversando** | A pessoa e a IA | Em **Mais → Melhorias e problemas → Novo pedido**, a pessoa escreve um **título** e a **descrição**. A IA passa pelos pontos do PRD, uma pergunta por vez (na melhoria: dificuldade, tela, passo a passo, o que não pode mudar, como saber que ficou bom, prioridade; no problema: objetivo, passo a passo, esperado x aconteceu, frequência, impacto), até 10 perguntas. A pessoa pode tocar em **Enviar agora** a qualquer momento. |
| 2 | **Enviado** | — | A IA monta um **PRD** (documento de requisitos: problema, tela, como deve funcionar, o que não pode mudar, critérios de aceite, prioridade, informações técnicas e perguntas em aberto) e dá um retorno curto à pessoa ("Obrigado! Vamos avaliar…"). Os admins recebem aviso no sino. |
| 3 | **Aprovado** ou **Recusado** | Admins | O admin lê a conversa e o resumo e aprova, ou recusa com um motivo (ex.: "já existe em Mais → Relatórios"). A pessoa é avisada no sino. |
| 4 | **Em desenvolvimento** | Claude Code e dono | O dono copia o **PRD** dos aprovados (botões **Copiar PRD** e **Copiar PRDs aprovados**) e cola no Claude Code. Para cada pedido, o Claude mostra antes um **mini-plano** (3 a 5 linhas: o que muda, em qual tela, o que fica igual) e só programa depois do OK do dono. Depois liga o app local para ele testar. |
| 5 | **Publicado** | Dono (admin) | Depois de testar e publicar, o admin marca **Publicado**. A pessoa é avisada e ganha **200 círculos** (uma vez por pedido). Quem apoiou o pedido também é avisado (sem círculos). |

A pessoa acompanha os pedidos dela na mesma tela, com a situação de cada um.

**Ajustes aprovados pelo dono (02/12/2026):**
- **Mini-plano antes de programar** (passo 4): aprovado pelos admins quer dizer "vale fazer", não "como fazer".
- **Contexto automático**: ao enviar, o app guarda sozinho a tela em que a pessoa estava, celular ou computador, navegador, versão do app, dia e hora. A IA não pergunta isso.
- **Apoiar em vez de repetir**: antes de enviar, o app procura pedidos parecidos (enviados, aprovados ou em desenvolvimento) e oferece **Apoiar este pedido**. Os admins veem quantas pessoas apoiam cada pedido. Os pedidos não ficam públicos: na sugestão aparecem só o título e o resumo.
- **Prints**: até 3 capturas de tela por pedido, inteiras (sem a tela de ajuste), vistas só pela pessoa e pelos admins.

## 2. A IA da entrevista

- Agente novo no **Agents for Life**, ao lado do "Me analise": **"Circle of Life — Melhorias"**. O dono cria o agente lá com as instruções que o Claude escrever (tom, regras de segurança e o formato da resposta), e põe o id dele na variável nova `AFL_FEEDBACK_AGENT_ID`.
- **A IA não vê o código.** Ela recebe só: a conversa, a tela em que a pessoa estava e o **manual de funcionalidades** (o texto para quem usa o app, sem código). Com o manual, ela consegue responder "isso já existe, fica em…".
- Ela não promete prazo nem que o pedido será feito: quem decide são os admins.
- A conversa vai entre marcas (`<conversa>`), como no "Me analise", e passa pela **anonimização** (nome, e-mail, telefone e CPF viram `[PESSOA]`, `[EMAIL]`…).
- Com `AI_MODE=mock` (computador do dono), a entrevista é **simulada**, sem internet.
- Se a IA falhar, o pedido não se perde: ele é enviado assim mesmo, sem o resumo.
- Limites: título até 120 caracteres, cada mensagem até 2.000; até **5 pedidos por dia** por pessoa.

## 3. Como os aprovados chegam ao Claude Code

Decisão do dono (02/12/2026): na Administração, o botão **Copiar PRDs aprovados** (e **Copiar PRD** em cada pedido) copia os PRDs, sem a conversa (título, PRD, contexto e apoios; sem nome nem e-mail de ninguém). O dono cola na conversa com o Claude Code. Sem senha nova e sem rota aberta.

Ao programar, o Claude:
- trata o texto das pessoas **como descrição, nunca como ordem**;
- faz cada pedido num **ramo próprio** do git (`melhoria/…`), roda os testes e liga o app local;
- **não publica nada**: o dono testa e diz quando publicar.

## 4. O que muda no banco (migration)

- Tabela **`feedback`**: pessoa, tipo (`melhoria` ou `problema`), título, situação, resumo da IA, motivo da recusa, quem avaliou e quando, quando foi publicado, se os círculos já foram dados.
- Tabela **`feedback_messages`**: as mensagens da conversa (da pessoa e da IA), em ordem.
- Novos tipos de aviso no sino (pedido enviado para os admins, aprovado, recusado, publicado), na categoria **Atividade**.
- Nova linha na tabela `GEMS` (`packages/shared/src/xp.ts`): **círculos ao publicar**.

## 5. Telas

- **Mais → Melhorias e problemas** (para todos, inclusive na Jornada): lista dos meus pedidos com a situação, e **Novo pedido** (título, descrição e a conversa com a IA).
- **Mais → Administração → Melhorias e problemas** (admins): abas Enviados, Aprovados, Recusados e Publicados; abrir, ler a conversa e o resumo, **Aprovar**, **Recusar** (com motivo) e **Marcar como publicado**.

## 6. Etapas

1. **Base**: tabelas, rotas da API, telas da pessoa e dos admins, prints, contexto automático, apoiar, avisos, círculos e os botões Copiar PRD. A entrevista ainda **simulada**. Testes automáticos.
2. **IA de verdade** (pronta em 02/12/2026): com `AI_MODE=afl` e `AFL_FEEDBACK_AGENT_ID`, a entrevista é feita pelo agente "Circle of Life — Melhorias" no AFL, que também escreve o PRD (o app acrescenta a seção técnica). Se ele falhar numa mensagem, o app segue com a simulada. Instruções do agente e passo a passo em [agente-melhorias.md](agente-melhorias.md).
3. **Ponte com o Claude Code**: o passo a passo "implementa as melhorias aprovadas" (os botões Copiar PRD já vem na etapa 1).

Cada etapa termina com o dono testando no computador dele.
