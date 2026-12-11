# Regras de negócio do Circle of Life

Versão de 06/11/2026. Conferida no código da API (`apps/api/src`) e nos testes automáticos (`apps/api/test`).

## Como ler

- Cada regra tem um código (ex.: **RN-XP-03**) para facilitar conversas e pedidos de mudança. O prefixo diz o assunto.
- Cada regra é uma frase curta e, quando precisa, os detalhes: valores, condições, exceções e quem pode fazer.
- A fonte da verdade é o código da API. Quando o `CLAUDE.md` diz uma coisa e o código faz outra, vale o código, e a diferença está listada no fim, em **Divergências encontradas**.
- Regras marcadas com **(provisória)** podem mudar. Todas as regras de **XP** e de **Círculos** são provisórias: o dono ainda vai definir a regra definitiva da pontuação.
- "Dono do item" é a pessoa que criou aquilo (a tarefa, o post, o sonho). "Admin do app" é um administrador do Circle of Life. "Gestor" é quem administra um grupo. São papéis diferentes.
- Quando uma regra diz "é recusado", a pessoa vê uma mensagem em português explicando o motivo e nada é gravado.

## Glossário

| Termo | O que é |
|---|---|
| **Área da vida** | Uma das 10 áreas da Roda da Vida: Lazer, Relacionamento amoroso, Financeira, Família e amigos, Intelectual, Espiritual, Sociedade, Física, Emocional, Profissional e carreira. Não existe área "Outros". |
| **Iniciativa** | Objetivo de alto nível (ex.: "Vida longa e próspera"). Guarda épicos. Pode ser marcada como **Objetivo Master**. |
| **Épico** | Conjunto de entregas dentro de uma iniciativa (ex.: "Comprar uma casa"). Guarda tarefas. A primeira das suas áreas é a **área principal**. |
| **Tarefa** | Ação concreta dentro de um épico (ex.: "Visitar imóveis"). Tem status, prioridade, prazo, checklist, anexos e histórico. |
| **Backlog** | A lista de tudo que a pessoa planejou e ainda não está no quadro. Também é o primeiro status de uma tarefa. |
| **Quadro (Board)** | O Kanban da sprint, com as colunas A Fazer, Fazendo e Pronto. |
| **Sprint** | Período de trabalho numerado (Sprint 1, 2, 3…), com nome, objetivo e duração. Nasce "em planejamento" e só começa quando a pessoa aperta "Iniciar sprint". |
| **Trilha** | Um épico pronto, com as tarefas, que outras pessoas importam para o próprio backlog. Pode ser **da loja** (todos veem) ou **do grupo** (só membros veem). |
| **Jornada** | O caminho guiado de primeiro acesso, em 7 fases. Enquanto a pessoa está nele, parte do app fica trancada. |
| **Minha vida** | As 4 primeiras fases da Jornada (Roda da Vida, Maslow, Quadro de visualização e Necrológio). |
| **XP** | Experiência. Mostra o quanto a pessoa já fez no app. Só cresce com ações e só diminui com estornos (ex.: reabrir uma tarefa pronta). **XP nunca é gasto.** |
| **Círculos** | A moeda do app. Ganha-se na Jornada, na sprint 100% concluída e na ofensiva; gasta-se comprando trilhas pagas e liberando a rede social antes da hora. |
| **Ofensiva** | Sequência de dias seguidos em que a pessoa abre o app. Rende Círculos. |
| **Gestor** | Administrador de um grupo. Quem cria o grupo é gestor e escolhe outros gestores. |
| **Admin do app** | Administrador do Circle of Life: convida pessoas, aprova trilhas da loja e não tem limite de análises. |
| **Extrato** | A lista de todos os ganhos e estornos de XP e, separadamente, de todos os ganhos e gastos de Círculos. |
| **Fuso da pessoa** | O fuso horário guardado na conta. O padrão é `America/Sao_Paulo` e, nesta versão, não há tela para mudá-lo. |

---

## 1. Tempo, datas e fuso (RN-TEMPO)

- **RN-TEMPO-01** — "Dia" é sempre o dia no fuso da pessoa (padrão `America/Sao_Paulo`). Vale para "primeiro post/story/comentário do dia", para o XP diário da Roda da Vida, para a ofensiva e para os avisos de atraso.
- **RN-TEMPO-02** — A semana vai de **segunda a domingo** (usada na ofensiva).
- **RN-TEMPO-03** — Uma tarefa está **atrasada** quando tem prazo, o dia do prazo já terminou (23:59:59) e ela ainda não está Pronta.
- **RN-TEMPO-04** — Datas nas planilhas de importação usam o formato **dd/mm/aaaa**.

## 2. Acesso, login e convites (RN-ACESSO)

### Quem entra

- **RN-ACESSO-01** — Nesta versão o acesso é **só por convite**: só cria conta quem tem um convite válido para aquele e-mail.
  - Exceção 1: e-mails listados na variável `ADMIN_EMAILS` criam conta sem convite e já entram como **admin do app**. Se a conta já existia, ela vira admin no próximo login.
  - Exceção 2: com a variável `SIGNUP_MODE=open`, qualquer pessoa pode criar conta (o padrão é `invite`, só por convite).
  - Sem convite, a pessoa vê: "O Circle of Life está em fase de testes e o acesso é só por convite."
- **RN-ACESSO-02** — Há duas formas de entrar: **conta Google** e **conta Microsoft** (decisão do dono de 09/12/2026). O **login com e-mail e senha acabou** em 10/12/2026 (decisão do dono): quem entrava com senha usa o Google ou a Microsoft do **mesmo e-mail** e cai na mesma conta. O resumo das senhas antigas continua guardado no banco, sem uso. O login foi feito para aceitar outras formas no futuro.
- **RN-ACESSO-03** — Toda rota da API exige login, exceto: login (Google e Microsoft), consulta de convite, health check, a tarefa diária agendada e (só em desenvolvimento) o login de teste.
- **RN-ACESSO-04** — A sessão fica num cookie que o JavaScript da página não consegue ler e dura **30 dias** por padrão (`SESSION_DAYS`).
- **RN-ACESSO-05** — O **login de teste** (entrar com um clique como usuário de exemplo) só existe com `NODE_ENV=development`. Em qualquer outro ambiente a rota não existe. Ele só aceita usuários marcados como de teste.

### Login com Google

- **RN-ACESSO-06** — Conta Google com e-mail **não verificado** é recusada.
- **RN-ACESSO-07** — Se já existe conta com aquele e-mail (ex.: criada com senha ou pela Microsoft), o Google é ligado a essa mesma conta.
- **RN-ACESSO-08** — Se a pessoa abriu o link de um convite e entrou com uma conta Google de **outro e-mail**, ela recebe um aviso específico ("convite de outro e-mail") e não entra.

### Login com Microsoft

- **RN-ACESSO-08a** — Decisão do dono de 09/12/2026. **Entrar com Microsoft** aceita contas pessoais (Outlook, Hotmail, Live) e contas de empresa ou escola, com as **mesmas regras do Google**: convite, `ADMIN_EMAILS`, conta nova começa pela Jornada, conta existente com o mesmo e-mail é ligada, aviso de convite de outro e-mail. Sem `MICROSOFT_CLIENT_ID` e `MICROSOFT_CLIENT_SECRET`, o botão fica desativado com um aviso. Código em `apps/api/src/auth/microsoft.ts`.
- **RN-ACESSO-08b** — **Segurança do e-mail**: conta pessoal da Microsoft vale como e-mail confirmado. Conta de empresa só vale se a Microsoft garantir que o domínio do e-mail é daquela empresa (declaração `xms_edov`); sem isso, o login é recusado com o aviso "A Microsoft não confirmou que esse e-mail é mesmo seu" e nenhuma conta é criada ou ligada (senão alguém poderia escrever o e-mail de outra pessoa no perfil da empresa e entrar na conta dela).
- **RN-ACESSO-08c** — A conta guarda **por onde a pessoa entrou da última vez** (Google ou Microsoft; contas antigas podem ter "senha"). Isso decide a agenda das tarefas (RN-BKL-22).

### Login com e-mail e senha (desligado)

- **RN-ACESSO-09** — Desde 10/12/2026 (decisão do dono) não há cadastro com senha, login com senha nem "Esqueci minha senha": as rotas não existem mais na API e a tela de login mostra só Google e Microsoft, com um aviso para quem entrava com senha. As regras antigas (RN-ACESSO-09 a 14 e os códigos por e-mail) estão no histórico do git.

### Registro de erros de login

- **RN-ACESSO-14a** — Decisão do dono de 10/12/2026 ("é importante saber"). Toda tentativa de entrar que dá errado (Google ou Microsoft) fica guardada na tabela `login_failures`: forma de login, **motivo** (o mesmo código do aviso da tela, ex.: `sem-convite`, `microsoft-falhou`, `estado-invalido`), um **detalhe técnico** (ex.: o código de erro da Microsoft, `AADSTS…`) e o e-mail, quando se sabe. Aparece também nos registros da Vercel. Nunca guarda senha, código ou chave. As linhas são **apagadas depois de 90 dias** (limpeza de hora em hora e na diária da Vercel). Código: `LoginLogService` em `apps/api/src/auth/login-log.service.ts`.

### Convites

- **RN-ACESSO-15** — **Só admins do app** listam, criam, reenviam e cancelam convites. Participantes comuns não convidam (o pedido de amizade não é convite de acesso).
- **RN-ACESSO-16** — O convite vale por **7 dias** (`INVITE_DAYS`). Situações possíveis: pendente, aceito ou expirado.
- **RN-ACESSO-17** — Não dá para convidar quem **já tem conta**, nem criar um segundo convite pendente para o mesmo e-mail (use "Reenviar").
- **RN-ACESSO-18** — "Reenviar" gera um link novo (o anterior deixa de valer) e renova a validade. Convite já aceito não pode ser reenviado nem cancelado.
- **RN-ACESSO-19** — Se o e-mail do convite não puder ser enviado, o convite é desfeito e o admin vê o erro. Sem e-mail configurado, o convite vale mesmo assim: a pessoa entra com o Google daquele e-mail.
- **RN-ACESSO-20** — Ao criar a conta, todos os convites pendentes daquele e-mail ficam marcados como aceitos.
- **RN-ACESSO-21** — Toda conta nova, **inclusive de admin**, começa pela **Jornada**. Quem já usava o app antes da Jornada existir fica fora dela (tudo liberado).
- **RN-ACESSO-22** — **Aceite dos termos em qualquer login** (LGPD; decisão do dono de 03/12/2026): a conta guarda a **data e a versão** aceitas (`TERMS_VERSION` em `packages/shared/src/legal.ts`). Quem ainda não aceitou a versão atual (conta do Google, conta antiga ou termos que mudaram) vê a tela **"Antes de continuar"** com os links de `/termos` e `/privacidade` e a caixa "Li e aceito… e tenho 18 anos ou mais"; só usa o app depois de aceitar (ou sai). A API recusa aceite de uma versão que não é a atual.
- **RN-ACESSO-22a** — **Para quem vale** (decisão do dono de 08/12/2026): a tela "Antes de continuar" (RN-ACESSO-22), o consentimento da IA (RN-IA-10, que vale também para Melhorias e problemas, RN-MEL-02b) e os links e o botão de Privacidade no Perfil valem para **todos** (variável `LGPD_PARA=todos`, o padrão). Com `LGPD_PARA=admins`, valem só para administradores (para testar mudanças). O `/me` diz em `features.lgpd` se vale para a pessoa.

## 3. Perfil, preferências e conta (RN-CONTA)

- **RN-CONTA-01** — O **ID** (@) é criado sozinho a partir do nome (sem acento, minúsculo, só letras e números; se repetir, ganha um número: "maria", "maria2"…).
- **RN-CONTA-02** — A pessoa pode trocar o ID: de **3 a 30** caracteres, só letras minúsculas, números, ponto ou sublinhado, e **único** no app (repetido é recusado).
- **RN-CONTA-03** — Nome: 1 a 80 caracteres. Bio: até 300 caracteres. Trocar ou tirar a foto apaga a foto antiga do storage.
- **RN-CONTA-04** — Preferências: paleta (Natureza, Serenity, Soft, Dourado, Mindfulness, Premium), modo aleatório, aparência (automática, clara, escura) e **visibilidade padrão** dos posts e stories (Todo mundo, Somente amigos, Privado; o padrão é **Somente amigos**). Escolher **Todo mundo** (no perfil, no post ou no story) sempre pede confirmação: avisa que qualquer pessoa do aplicativo vai ver. Na mudança, quem estava em Todo mundo passou para Somente amigos; os posts já publicados não mudaram (decisão do dono de 27/11/2026).
- **RN-CONTA-05** — **Excluir minha conta** exige digitar **DELETAR** (a API confere; maiúsculas e minúsculas não importam). É definitivo e:
  - apaga todos os dados da pessoa e todos os arquivos dela no storage;
  - nos grupos de que ela é **dona**, a coroa passa ao membro mais antigo (RN-GRP-02a); grupo sem mais ninguém é apagado;
  - apaga os **convites e códigos** daquele e-mail, para que um admin possa convidar de novo e a pessoa recomece do zero;
  - encerra a sessão.
- **RN-CONTA-06** — **Baixar meus dados** (LGPD; decisão do dono de 08/12/2026): no Perfil → Privacidade, qualquer pessoa baixa uma planilha Excel com uma aba "Sobre este arquivo" e uma aba por assunto: conta, necrológio, Roda da Vida, Pirâmide e reflexões, sonhos, iniciativas, épicos, tarefas (com checklist e nomes dos anexos), sprints, análises, posts, comentários, amigos, grupos, fórum, trilhas publicadas, melhorias, extratos de XP e de círculos, acessos e fotos e arquivos. De outras pessoas entram só nome e @ID. Os links das fotos e arquivos valem **7 dias**. A API monta os dados (`GET /me/export`, no máximo **5 vezes por hora**) e o site monta a planilha.
- **RN-CONTA-08** — **Sobre** (decisão do dono de 10/12/2026): no fim das Configurações (Perfil), o item "Sobre o Circle of Life" abre `/sobre`, com o que é o app, o método (refletir, planejar, executar, acompanhar e compartilhar) e "Desenvolvido por Tiago Moron e Henrico Ibanez". **Por enquanto só administradores veem** o item e a página (decisão do dono de 11/12/2026; quem não é admin e abre `/sobre` volta para o Perfil).
- **RN-CONTA-07** — **Arquivos que ficam para trás** (LGPD; decisão do dono de 08/12/2026): se o storage recusa apagar um arquivo (ao excluir a conta, um post, uma foto…), quem pediu não fica travado; o arquivo entra na lista `storage_orphans` e o app tenta de novo **toda noite**. Depois de **3 tentativas**, os admins recebem um aviso no sino (uma vez por arquivo). Quando apaga, a linha some da lista.

## 4. Jornada de primeiro acesso (RN-JOR)

A Jornada é o centro do app: guia a pessoa pelos exercícios até a primeira sprint.

- **RN-JOR-01** — São **7 fases, em ordem**. Uma fase só conta como feita se todas as anteriores também estiverem feitas.

| # | Fase | Fica feita quando |
|---|---|---|
| 1 | Roda da Vida | as **10 áreas** têm nota |
| 2 | Pirâmide de Maslow | pelo menos **1 item** marcado |
| 3 | Quadro de visualização | pelo menos **1 sonho** cadastrado |
| 4 | Necrológio | pelo menos **100 caracteres** de texto (sem contar a formatação; espaços repetidos contam como um) |
| 5 | Backlog | existe ao menos 1 iniciativa, 1 épico e 1 tarefa, e pelo menos 1 tarefa saiu do backlog (está no quadro ou numa sprint) |
| 6 | 1ª sprint | alguma sprint foi iniciada |
| 7 | Concluir minha jornada | a pessoa apertou "Concluir minha jornada" |

- **RN-JOR-02** — As fases 1 a 4 formam **Minha vida**. Enquanto Minha vida não estiver completa, ficam **trancados** (erro 403 com a mensagem "Complete Minha vida…"):
  - mover tarefa para A Fazer, Fazendo ou Pronto (voltar para o backlog é sempre permitido);
  - criar tarefa direto na sprint;
  - iniciar sprint;
  - as ações em massa "Para a sprint" e "Concluir".
  - Na importação por planilha, tarefas marcadas como A Fazer ou Fazendo entram no backlog.
  - O backlog em si (criar iniciativa, épico e tarefa) fica livre.
- **RN-JOR-03** — Depois que Minha vida fica completa **uma vez**, o quadro **não tranca mais**, mesmo que a pessoa apague algo depois.
- **RN-JOR-04** — **Durante a Jornada nada rende XP nem Círculos** (tarefa, checklist, roda, sonho, sprint, posts, ofensiva…). O acesso diário é contado, mas não rende Círculos. **(provisória)**
- **RN-JOR-05** — "Concluir minha jornada" só funciona depois da fase 6. Rende, **uma vez só**, **+1.000 XP e +1.000 Círculos**. A partir desse momento, XP e Círculos voltam a valer normalmente. **(provisória)**
- **RN-JOR-06** — Concluir a Jornada **não libera** a rede social sozinho. A pessoa escolhe:
  - **liberar agora pagando 500 Círculos** (sem saldo, é recusado); ou
  - **esperar 7 dias** contados de "Concluir minha jornada"; depois disso, liberar é de graça.
  - Liberar antes de concluir a Jornada é recusado; liberar de novo também.
- **RN-JOR-07** — Até liberar, ficam trancados (erro 403 com a mensagem "Isso abre quando você concluir a sua Jornada…"): **feed e posts, stories, amigos, grupos, fórum e mini-perfis/bloqueio** de pessoas.
- **RN-JOR-08** — Na **loja**, durante a Jornada a lista de trilhas aparece, mas só a trilha oficial **"Primeiros passos"** pode ser aberta, favoritada e importada. As outras ficam trancadas até liberar.
- **RN-JOR-09** — "Primeiros passos" é uma trilha oficial e grátis, com **uma tarefa em cada área da vida** (10 tarefas), cada uma com descrição e área próprias.
- **RN-JOR-10** — Ao liberar, a Jornada está **concluída de vez**: vira a conquista **"Jornada concluída"**, que conta em **todas as 10 áreas** em Minhas conquistas (só para quem fez a Jornada). O troféu de comemoração aparece **uma vez** e só depois da liberação.
- **RN-JOR-09a** — Na etapa 5 (Backlog), o botão principal é **"Baixar minha 1ª trilha"** (abre a "Primeiros passos"); "Ir para o backlog" fica em segundo (decisão do dono de 10/12/2026).
- **RN-JOR-12** — **Refazer a jornada** (Perfil; decisão do dono de 10/12/2026): quem já saiu da Jornada abre a tela da Jornada (`/jornada?rever=1`) com **todas as etapas concluídas**, cada uma com o botão para rever a tela dela. **Não apaga nada, não dá nem cobra XP ou círculos** e não muda abas nem travas; é só para reviver o caminho.
- **RN-JOR-11** — O app guarda até qual fase o pop-up de parabéns já apareceu e se a pessoa já viu as boas-vindas, para não repetir.

## 5. XP e Círculos (RN-XP e RN-CIR)

Todas as regras desta seção são **provisórias**. Os valores ficam num único lugar (`packages/shared/src/xp.ts`) e as regras num único serviço da API.

### XP

- **RN-XP-01** — XP é experiência: **só se ganha**, nunca se gasta. Diminui apenas por estorno (quando a ação que rendeu XP é desfeita).
- **RN-XP-02** — Cada coisa (uma tarefa, um item de checklist, um épico…) rende XP **uma vez enquanto estiver valendo**. Concluir, reabrir e concluir de novo não acumula.
- **RN-XP-03** — Todo ganho e todo estorno ficam no **extrato de XP**.
- **RN-XP-04** — Durante a Jornada nada rende XP (ver RN-JOR-04).
- **RN-XP-05** — **Pedidos ao mesmo tempo não pagam em dobro** (varredura de 03/12/2026): cada ganho ou estorno de XP e de círculos "trava" a conta da pessoa até terminar (`XpService.lockUser`); "Concluir minha jornada" e "Liberar" também. O segundo pedido já vê o primeiro.

| Ação | XP | Condições e estornos |
|---|---|---|
| Concluir tarefa | +10 | Só com a **sprint iniciada**. Sem sprint iniciada, conclui com 0. Reabrir (sair de Pronto) ou excluir a tarefa tira os 10. |
| Marcar item de checklist | +2 | Desmarcar ou excluir o item tira os 2; excluir a tarefa, o épico ou a iniciativa também tira. |
| Encerrar épico | +50 | Reabrir o épico, reabrir uma tarefa dele ou excluí-lo tira os 50. |
| Concluir iniciativa | +100 | Só se tiver **6 ou mais** tarefas concluídas (mais de 5). Com menos, conclui sem XP. Reabrir ou excluir tira os 100. |
| Encerrar sprint com todas as tarefas prontas | +100 | A sprint precisa ter pelo menos 1 tarefa. |
| Registrar avaliação da Roda da Vida | +20 | **Uma vez por dia**: registrar de novo no mesmo dia não rende. |
| Realizar um sonho | +30 | Excluir o sonho tira os 30. |
| Primeiro post do dia | +10 | Os outros posts do dia não rendem. Excluir o post não tira nem devolve a chance. |
| Primeiro story do dia | +10 | Idem. |
| Primeiro comentário do dia | +5 | Em qualquer post. |
| Alguém importar sua trilha **da loja** | +10 | Uma vez por pessoa que importou (qualquer versão da trilha). Trilhas de grupo não dão XP. O autor importando a própria não ganha. O aviso "Baixaram sua trilha" só fala em XP quando o autor ganhou. |
| Concluir minha jornada | +1.000 | Uma vez só. É o único XP que nasce durante a Jornada. |

### Círculos

- **RN-CIR-01** — Círculos são a moeda do app, com **saldo e extrato próprios**, separados do XP.
- **RN-CIR-02** — O saldo **nunca fica negativo**: gastar exige saldo suficiente; sem saldo, a compra é recusada com "Círculos insuficientes para essa compra." A conferência é feita na hora de descontar (duas compras ao mesmo tempo não furam o saldo).
- **RN-CIR-03** — Cada ganho acontece uma vez só por motivo (a mesma sprint, o mesmo dia de ofensiva).
- **RN-CIR-04** — Durante a Jornada não se ganha Círculos, exceto o prêmio da própria Jornada.

| Movimento | Círculos |
|---|---|
| Concluir minha jornada | **+1.000** (uma vez) |
| Encerrar sprint com todas as tarefas prontas (e pelo menos 1) | **+50** |
| Ofensiva: abrir o app num dia | **+10 a +40** (tabela abaixo) |
| Responder uma pesquisa rápida | **+50** (uma vez por pesquisa; mudar a nota ou o comentário não rende de novo) |
| Comprar trilha paga na loja | **− preço da trilha** (o valor **não** vai para o autor) |
| Liberar a rede social antes dos 7 dias | **− 500** |
| Post sem vínculo (RN-FEED-05a) | **− 150** |

- **RN-CIR-05** — Concluir tarefas, checklist, épicos, iniciativas, sonhos, posts e comentários **não** rende Círculos.

### Ofensiva (acessos)

- **RN-OFE-01** — Cada dia em que a pessoa abre o app conta **uma vez** (no fuso dela). Só o primeiro acesso do dia rende Círculos.
- **RN-OFE-02** — O prêmio depende dos **dias seguidos dentro da semana** (segunda a domingo). Pulou um dia ou começou uma semana nova, volta para 10.

| Dia seguido na semana | 1º | 2º | 3º | 4º | 5º | 6º | 7º |
|---|---|---|---|---|---|---|---|
| Círculos | 10 | 15 | 20 | 25 | 30 | 35 | 40 |

- **RN-OFE-03** — A **ofensiva** mostrada no perfil é a sequência total de dias seguidos (não zera na segunda-feira). O perfil mostra também os dias seguidos na semana, os acessos no mês, os dias da semana com acesso e quanto rende voltar amanhã. Se a pessoa ainda não abriu hoje, vale a sequência que terminou ontem.

## 6. Backlog: iniciativas, épicos e tarefas (RN-BKL)

### Regras gerais

- **RN-BKL-01** — O backlog é **só do dono**. Ninguém vê nem altera o backlog de outra pessoa; um item de outra pessoa responde como "não encontrado".
- **RN-BKL-02** — Toda tarefa pertence a um épico e todo épico pertence a uma iniciativa.
- **RN-BKL-03** — Limites de texto: nome de 1 a 120 caracteres; descrição de iniciativa e épico até 2.000; descrição de tarefa até 4.000; item de checklist de 1 a 200.
- **RN-BKL-04** — **Áreas sem limite:** iniciativa, épico e tarefa aceitam de uma até todas as 10 áreas.
  - Épico novo sem áreas escolhidas usa as da iniciativa; tarefa nova sem áreas usa as do épico. É só o padrão: a pessoa pode trocar.
  - A **primeira área do épico é a principal** (cor, ícone e categoria da trilha).
  - O épico nunca fica sem área: se nem ele nem a iniciativa têm área, recebe "Lazer" (a primeira da lista).
- **RN-BKL-05** — Prioridades: Alta, Média (padrão) e Baixa. Prazo é opcional.
- **RN-BKL-06** — A ordem pode ser escolhida arrastando; "voltar à ordem padrão" zera as posições (o backlog volta à ordem alfabética).
- **RN-BKL-06a** — **Listas em ordem alfabética** (decisão do dono de 11/12/2026), sem diferenciar maiúsculas e acentos: as listas de escolha de iniciativa e de épico (formulários, detalhe da tarefa, importar e publicar trilha), os filtros do Board, os cartões de cada coluna do Board e as abas Épicos e Tarefas do Backlog. A aba Iniciativas continua com a ordem de arrastar (RN-BKL-06). Os membros de um grupo aparecem com os gestores primeiro e, em cada parte, em A–Z. Listas por data (feed, notificações, fórum, relatórios) e com sequência (checklist, tarefas da trilha) não mudam.

### Iniciativas

- **RN-BKL-07** — **Concluir iniciativa** exige que ela tenha **pelo menos 1 épico** e que **todos estejam encerrados**. Já concluída, é recusada. Vira conquista (ver XP em RN-XP).
- **RN-BKL-08** — Uma iniciativa concluída **volta a ficar aberta** (e perde o XP da conclusão) quando: ganha épico ou tarefa nova, recebe um épico movido de outra iniciativa, tem um épico duplicado dentro dela, tem um épico reaberto ou tem uma tarefa tirada de Pronto.
- **RN-BKL-09** — Iniciativa **não** é publicada como trilha.

### Épicos

- **RN-BKL-10** — **Encerrar épico** exige **pelo menos 1 tarefa** e **todas prontas**. Já encerrado, é recusado. Vira conquista em todas as suas áreas.
- **RN-BKL-11** — Não dá para criar, duplicar ou mover tarefa para dentro de um **épico encerrado**: é preciso reabri-lo antes.
- **RN-BKL-12** — Tirar uma tarefa de Pronto reabre o épico dela (se estava encerrado) e a iniciativa (se estava concluída), tirando o XP dos dois.

### Tarefas e status

- **RN-BKL-13** — Status da tarefa: **Backlog → A Fazer → Fazendo → Pronto**. O quadro mostra só A Fazer, Fazendo e Pronto.
- **RN-BKL-14** — Ao entrar no quadro, a tarefa é ligada à **sprint aberta** (iniciada ou em planejamento). Ao voltar para o backlog, desliga.
- **RN-BKL-15** — Ir para Pronto marca a data de conclusão. Com a sprint **iniciada**, rende XP; **sem sprint iniciada**, conclui sem XP e o app avisa **só na 1ª vez** em cada intervalo entre sprints.
- **RN-BKL-16** — Toda mudança de status, item de checklist marcado/desmarcado e anexo incluído ou removido fica no **histórico** da tarefa.
- **RN-BKL-17** — A tarefa nova pode nascer no backlog ou direto em A Fazer (na sprint atual), respeitando a trava da Jornada.

### Duplicar e excluir

- **RN-BKL-18** — Duplicar copia o item com " (cópia)" no nome. Duplicar iniciativa copia todos os épicos e tarefas; duplicar épico copia as tarefas. Nas cópias, **todas as tarefas voltam para o backlog**, o checklist vem **desmarcado** e não vêm anexos nem histórico. Iniciativa duplicada não vem como Objetivo Master.
- **RN-BKL-19** — Excluir iniciativa apaga os épicos e tarefas dela; excluir épico apaga as tarefas. O XP de tudo que foi apagado é **estornado** (para ninguém "fabricar" XP), e as imagens anexadas são apagadas do storage.

### Checklist e anexos

- **RN-BKL-20** — Anexos são **fotos, vídeos e documentos** (PDF, Word, Excel, PowerPoint, TXT e CSV) enviados pela própria pessoa (ver RN-ARQ). Remover um anexo apaga o arquivo do storage.

### Ações em massa

- **RN-BKL-21** — Com tarefas selecionadas (de 1 a 500), há três ações, aplicadas tarefa por tarefa com as regras normais:
  - **Para a sprint:** só as que estão no backlog vão para A Fazer; as que já estão no quadro ficam como estão.
  - **Concluir:** só as que ainda não estão prontas viram Pronto (com o XP de cada uma, se a sprint estiver iniciada).
  - **Excluir:** apaga todas as selecionadas e estorna o XP que rendiam. (A confirmação é pedida na tela.)
  - Tarefas de outra pessoa são ignoradas; se nenhuma for da pessoa, é recusado.

### Google Agenda e Outlook

- **RN-BKL-22** — Decisão do dono de 27/11/2026 (como no app antigo): o app **não se conecta** à agenda. Uma tarefa **com prazo** mostra **"Adicionar à Google Agenda"**, que abre a tela de novo evento já preenchida (nome, dia inteiro do prazo, descrição); a pessoa termina e salva lá. **Conforme o último login** (decisão do dono de 09/12/2026, nunca as duas): quem entrou com a **Microsoft** vê **"Adicionar ao calendário do Outlook"** (conta pessoal abre o outlook.live.com; conta de empresa, o outlook.office.com); quem entrou com Google (ou, antes, com senha) vê a Google Agenda. Código: `calendarUrl` em `apps/web/src/lib/calendar.ts`; o `/me` diz qual (`calendar`).
- **RN-BKL-23** — O app não guarda nem acompanha o evento: mudar o prazo ou excluir a tarefa **não** mexe na agenda.
- **RN-BKL-23a** — Ao fechar o detalhe de uma tarefa cujo prazo foi posto ou mudado, o app pergunta **sempre** "Colocar na Google Agenda?" (ou "Colocar no calendário do Outlook?") (**Abrir a agenda** ou **Agora não**).

### Exportar e importar planilha

- **RN-BKL-24** — **Exportar** gera as linhas no modelo do app antigo (área, iniciativa, descrição, épico, descrição, tarefa, descrição, previsão de entrega) mais status, prioridade e Objetivo Master. Primeiro vêm as iniciativas, depois os épicos, depois as tarefas.
- **RN-BKL-25** — **Importar** aceita até **3.000 linhas** e tem duas etapas: a **prévia** (mostra o que vai entrar, o que já existe, os problemas e o que falta completar, sem gravar) e a gravação.
- **RN-BKL-26** — A importação **junta sem duplicar**, comparando nomes sem acento e sem diferença de maiúsculas: iniciativa pelo nome; épico pelo nome dentro da iniciativa; tarefa pelo nome dentro do épico. O que já existe **não é alterado**; só entra o que é novo.
- **RN-BKL-27** — Regras de cada linha:
  - linha sem iniciativa é apontada como problema;
  - tarefa sem épico é apontada como problema;
  - área desconhecida é apontada (nomes do app antigo, como "saude_fisica" ou "carreira", são reconhecidos; uma célula pode ter várias áreas separadas por vírgula ou ponto e vírgula);
  - data inválida: a tarefa entra **sem prazo** e o problema é apontado;
  - épico novo sem área usa a primeira área da iniciativa; se a iniciativa também não tem, o épico é **ignorado** e apontado;
  - sem status, a tarefa entra no Backlog; sem prioridade, Média;
  - nomes muito longos são cortados em 200 caracteres.
- **RN-BKL-28** — Tarefas marcadas como **Pronto** na planilha entram como já entregues (fora do quadro) e **sem XP**. Tarefas em A Fazer ou Fazendo entram na sprint aberta (ou no backlog, se o quadro estiver trancado pela Jornada).
- **RN-BKL-29** — O relatório da importação lista o que falta completar: tarefas sem status, sem prioridade, sem prazo ou sem descrição; falta de Objetivo Master; iniciativas sem épico; épicos sem tarefa.

## 7. Sprints (RN-SPR)

- **RN-SPR-01** — Sempre existe uma sprint aberta. A primeira é a **Sprint 1**; cada nova recebe o número seguinte.
- **RN-SPR-02** — A sprint nasce **em planejamento** e só começa quando a pessoa aperta **"Iniciar sprint"**.
- **RN-SPR-03** — Na tela da sprint a pessoa define:
  - **nome** (até 60 caracteres; vazio = "Sprint N");
  - **objetivo** (até 1.000 caracteres, opcional);
  - **duração**: 7 dias (semanal), **14 dias (padrão)**, 30 dias (mensal) ou **sem prazo**.
- **RN-SPR-04** — **Iniciar sprint** exige pelo menos **1 tarefa em A Fazer** e Minha vida completa (Jornada). Sprint já iniciada não inicia de novo.
  - O fim previsto é o dia de início + duração, caindo **no mesmo dia da semana** (decisão do dono de 10/12/2026): 1 semana iniciada numa quarta termina na quarta seguinte; 14 dias, na quarta de 2 semanas depois; 30 dias, 30 dias depois. Sem prazo, não há fim previsto. Sprints já iniciadas antes da mudança mantêm o fim que tinham.
  - Tarefas que foram para Pronto **antes** de iniciar saem do quadro (continuam concluídas, sem XP), com registro no histórico.
  - Avisa no sino e no celular.
- **RN-SPR-05** — Mudar a duração de uma sprint já iniciada recalcula o fim previsto (e o aviso de prazo pode valer de novo).
- **RN-SPR-06** — Quando o prazo vence, o app **avisa uma vez** (no sino e no celular), no dia seguinte ao fim previsto, a partir das 8h no fuso da pessoa. **A sprint não é encerrada sozinha.**
- **RN-SPR-07** — **Encerrar a sprint** só é possível se ela foi iniciada. Ao encerrar:
  - tarefas **prontas** saem do quadro (arquivadas, vão para os relatórios);
  - tarefas em **A Fazer ou Fazendo** voltam para o **backlog**, com registro no histórico;
  - a sprint vai para o histórico com "prontas/total";
  - a próxima sprint nasce **em planejamento** e herda a duração.
- **RN-SPR-08** — Sprint **completa** = pelo menos 1 tarefa e **todas prontas**. Só ela rende **+100 XP e +50 Círculos** (provisória). Sprint vazia não conta como completa.
- **RN-SPR-09** — A sprint de uma pessoa nunca mexe nas tarefas de outra.
- **RN-SPR-10** — **Filtros do quadro** (só mudam o que aparece na tela, não mexem nas tarefas): área da vida, iniciativa, épico e busca pelo título **se somam** (a tarefa precisa passar em todos). Escolher um épico também escolhe a iniciativa dele; trocar a iniciativa tira o épico se ele for de outra. As listas mostram só iniciativas e épicos com tarefas no quadro. Código: `apps/web/src/app/(app)/board/page.tsx`.

## 8. Exercícios de reflexão (RN-EXE)

### Roda da Vida

- **RN-EXE-01** — Cada uma das 10 áreas recebe uma nota **inteira de 0 a 10**. Dá para salvar só as áreas que mudaram. Nota fora da faixa ou área inexistente é recusada.
- **RN-EXE-02** — As notas salvam sozinhas. **"Registrar avaliação de hoje"** guarda uma foto das notas no histórico; exige que alguma nota tenha sido dada. Rende +20 XP **uma vez por dia** (provisória).
- **RN-EXE-03** — **Registro automático:** se a pessoa mexeu nas notas e não registrou, depois que o dia dela termina as notas viram um registro, com a data da última nota, **sem XP** e uma vez só. Se ela registrou depois da última nota, não há registro extra.
- **RN-EXE-04** — O equilíbrio geral é a média das 10 notas.

### Pirâmide de Maslow

- **RN-EXE-05** — A pessoa marca ou desmarca itens de uma lista fixa (cada um "Fora do trabalho" ou "No trabalho"), em 5 níveis: Fisiológicas, Segurança, Sociais, Estima e Autorrealização. Item fora da lista é recusado. A lista é a da folha do método (36 itens; `MASLOW` em `packages/shared/src/maslow.ts`).
- **RN-EXE-05a** — Troca da lista (decisão do dono de 27/11/2026): quem tinha marcado um item que continua com **o mesmo nome** segue com ele marcado; marcações de itens que saíram ou mudaram de nome são apagadas; itens novos começam desmarcados.
- **RN-EXE-06** — **Nível atual:** subindo da base para o topo, é o primeiro nível com **menos de 70%** dos itens marcados. Com todos acima disso, é Autorrealização.
- **RN-EXE-07** — Reflexões por nível: de 1 a 1.000 caracteres; só o dono apaga.

### Quadro de visualização (sonhos)

- **RN-EXE-08** — Cada sonho tem texto (1 a 300 caracteres), **uma** área da vida e imagem opcional.
- **RN-EXE-09** — No máximo **10 sonhos abertos**. Sonhos realizados não contam. O 11º é recusado ("Realize ou exclua um para abrir espaço").
- **RN-EXE-10** — **"Realizei"** marca o sonho como realizado e rende +30 XP (provisória). Sonho já realizado não é realizado de novo. Excluir o sonho tira o XP e apaga a imagem.

### Necrológio

- **RN-EXE-11** — É um único texto com formatação, salvo sozinho. Sem seções e sem percentual.
- **RN-EXE-12** — Antes de salvar, a API **limpa o texto**: só passam títulos, parágrafos, negrito, itálico, sublinhado, cor de destaque, listas e alinhamento; o resto (scripts, links, imagens) é removido. Tamanho máximo: 200.000 caracteres (com a formatação).
- **RN-EXE-13** — Para a Jornada, contam pelo menos **100 caracteres** de texto puro.

### Minhas conquistas

- **RN-EXE-14** — Por área da vida, contam: **épicos encerrados** (em todas as suas áreas), **iniciativas concluídas** (em todas as suas áreas) e a **Jornada concluída** (em todas as 10 áreas, só para quem fez a Jornada).

## 9. Trilhas (RN-TRI)

### Publicar

- **RN-TRI-01** — Só se publica **um épico** como trilha (iniciativa não). O épico precisa ter **pelo menos 1 tarefa**. A trilha leva as tarefas com descrição e áreas.
- **RN-TRI-02** — Ao publicar a pessoa informa: nome (até 120; padrão é o nome do épico), **descrição de 10 a 600 caracteres**, **categoria** (texto livre de 2 a 40 caracteres; decisão do dono de 28/11/2026: ver RN-TRI-02a), capa opcional e **preço em Círculos** (inteiro de 0 a 100.000; 0 = grátis) e se vai para a loja ou para um grupo.
- **RN-TRI-02a** — **Categoria livre** (decisão do dono de 28/11/2026): a pessoa escreve a categoria. **Nada de baixo calão**: palavrão, xingamento ou ofensa é recusado, mesmo disfarçado (sem acento, com números no lugar de letras, letras repetidas ou separadas); os termos vêm da "Base de moderação de linguagem — português brasileiro" (versão 1.0) enviada pelo dono e ficam em `packages/shared/src/moderation.ts`; também partes íntimas e termos sexuais (pinto, pênis, vagina, sexo, pornografia…; decisão do dono de 28/11/2026). Palavras da base que também têm sentido comum (coco, inferno, droga, lixo, burro, fracasso, macaco…) ficam fora até o dono decidir (lista `AMBIGUOUS`). A tela avisa antes de enviar. Espaços sobrando saem e a primeira letra vira maiúscula. Se já existe uma categoria igual sem contar acento, maiúsculas e o "s" do plural ("livro" = "Livros"), a trilha entra na que já existe, com a grafia dela. Ao digitar, aparecem como sugestão as categorias das trilhas aprovadas da loja (as mais usadas primeiro) e as de partida (Relacionamento, Financeira, Saúde e bem-estar, Pessoal, Hobbies, Espiritualidade, Estudos). Na loja, os filtros do topo são "Todas" e as **8 categorias mais usadas** entre as aprovadas; a busca também procura no nome da categoria. O admin (no grupo, o gestor) pode trocar a categoria ao editar, por exemplo para juntar duas parecidas. Os valores e regras ficam em `packages/shared/src/trilhas.ts`.
- **RN-TRI-03** — A trilha aparece em **todas as áreas do épico**; a primeira é a principal (cor e ilustração).

### Loja

- **RN-TRI-04** — Trilha publicada na loja fica **pendente** e **todos os admins do app são avisados**. Só aparece para os demais depois de **aprovada**.
- **RN-TRI-05** — Quem vê o quê na loja:
  - todos: trilhas aprovadas;
  - o autor: as suas pendentes ("Em análise") e recusadas (com o motivo);
  - admins do app: também todas as pendentes.
  - Trilhas de grupo nunca aparecem na loja.
- **RN-TRI-05a** — **Ordem da loja** (decisão do dono de 11/12/2026): as **mais baixadas primeiro** (downloads = número inicial da trilha + pessoas que importaram ou compraram); no empate, A–Z. Para o admin, as que aguardam aprovação ficam no topo.
- **RN-TRI-06** — **Só admins do app aprovam ou recusam** trilhas da loja, inclusive a própria (pode haver um único admin). Só trilhas pendentes podem ser revisadas. Recusar aceita um **motivo opcional** (até 500 caracteres) e o autor é avisado, para ajustar e publicar de novo. Aprovar também avisa o autor.
- **RN-TRI-07** — **Nova versão:** publicar de novo o mesmo épico cria uma nova versão pendente. A versão aprovada **continua na loja** até a nova ser aprovada; aí a antiga sai. Uma versão anterior ainda pendente ou recusada é substituída.
- **RN-TRI-07a** — **Editar depois de publicada** (decisão do dono de 27/11/2026): só **quem criou** e **quem aprova** (admin do app na loja; gestor no grupo). Dá para mudar nome, descrição, categoria, áreas, preço (só loja), capa e tarefas. Quem aprova muda **na hora**. O **autor** que edita a versão **aprovada** cria uma **versão nova pendente** (como em RN-TRI-07: a aprovada segue no ar até a nova ser aprovada; só uma versão em análise por vez) e quem aprova é avisado. Pendente ou recusada é ajustada no lugar; a recusada volta para pendente. Tarefas que continuam com o mesmo nome guardam a descrição e as áreas. Nada muda para quem já importou.
- **RN-TRI-08** — **Tirar da loja:** o autor ou um admin do app. Quem já importou continua com a cópia no backlog.

### Importar e comprar

- **RN-TRI-09** — Ao importar, a pessoa escolhe uma **iniciativa dela** ou dá nome a uma **nova** (até 200 caracteres). O épico entra nessa iniciativa com as tarefas (todas no backlog, na ordem da trilha, com descrição, áreas e histórico "Importada da trilha…"). A iniciativa escolhida ganha as áreas da trilha que ainda não tinha.
- **RN-TRI-10** — **Trilha paga:** na primeira importação, o preço é descontado dos **Círculos** de quem compra. Sem saldo suficiente, a compra é recusada. O preço **não vai para o autor**.
- **RN-TRI-11** — Quem já baixou ou comprou qualquer versão daquela trilha **importa de novo de graça**.
- **RN-TRI-12** — O **autor** importa a própria trilha sem pagar e sem ganhar XP.
- **RN-TRI-13** — Cada pessoa diferente que importa uma trilha **da loja** rende **+10 XP ao autor** (uma vez por pessoa) e um aviso para ele.
- **RN-TRI-14** — Downloads mostrados = quantidade de pessoas que adquiriram (mais um número inicial, usado nas trilhas de exemplo).
- **RN-TRI-15** — Favoritar exige poder ver a trilha.

### Trilhas do grupo

- **RN-TRI-16** — Trilha de grupo é **sempre grátis** (o preço é ignorado), só os **membros** veem e não dá XP de download.
- **RN-TRI-17** — Publicar no grupo exige ser membro:
  - **gestor** publica direto (já aprovada) e os membros são avisados;
  - **membro comum** só **sugere**: fica pendente e os gestores são avisados. O gestor aprova ou recusa (motivo opcional); o autor é avisado.
- **RN-TRI-18** — Membros veem as trilhas aprovadas. Gestores veem também todas as sugestões pendentes; o membro vê as próprias sugestões (pendentes ou recusadas).
- **RN-TRI-19** — **Trazer da loja:** só gestor, e só trilhas **aprovadas** da loja. Cria uma **cópia do grupo** (a da loja não muda). Se a trilha é paga, o gestor precisa já tê-la comprado (ou ser o autor). A mesma trilha não entra duas vezes no grupo.
- **RN-TRI-20** — **Editar** no grupo: gestores (na hora) e o autor enquanto for membro (vai para os gestores aprovarem; ver RN-TRI-07a). A **cópia trazida da loja** é do grupo: só os gestores editam. A trilha precisa ficar com pelo menos 1 tarefa; até 100 tarefas, cada uma com até 200 caracteres. Editar não muda o que já foi importado.
- **RN-TRI-21** — **Tirar do grupo:** o autor ou um gestor. Quem já importou continua com o épico.

## 10. Feed e posts (RN-FEED)

- **RN-FEED-01** — **Quem vê um post:**
  - o autor, sempre;
  - os **membros dos grupos** em que ele foi publicado;
  - mais o que a visibilidade libera: **Todo mundo** = todos; **Somente amigos** = amigos do autor; **Privado** = ninguém além dos anteriores.
  - Atenção: um post "Todo mundo" num grupo privado fica visível para todos; para ficar só no grupo, use "Privado".
- **RN-FEED-02** — Pessoas bloqueadas (em qualquer sentido) somem do feed uma da outra.
- **RN-FEED-03** — Post que a pessoa não pode ver responde como "não encontrado": não dá para curtir, comentar ou salvar.
- **RN-FEED-04** — Filtros: Para você (tudo que pode ver), Amigos, Grupos, Seguindo (amigos + grupos), Salvos, por área, por autor e por grupo. O feed vem em páginas de 20.
- **RN-FEED-05** — Criar post:
  - precisa de **texto ou título da conquista**;
  - título até 120 caracteres, texto até 3.000;
  - **até 8 fotos e vídeos**, sendo **no máximo 1 vídeo** (com o trecho exibido de até 60 s, ver RN-ARQ-05); cada arquivo só pode estar em um post; documentos não vão em post;
  - áreas da vida **sem limite**;
  - **vários grupos**, mas só grupos de que a pessoa participa (senão, 403);
  - até 10 hashtags, cada uma até 30 caracteres (o "#" e as repetidas são retirados);
  - visibilidade: a escolhida ou a padrão das preferências.
- **RN-FEED-05a** — **Post sem vínculo (sem conquista) custa círculos** (decisão do dono de 10/12/2026): o intuito do feed é mostrar o que a pessoa concluiu. Compartilhar uma **conquista da própria pessoa** é grátis: tarefa pronta, épico encerrado, iniciativa concluída, sprint iniciada ou encerrada, sonho realizado. Qualquer outro post (sem conquista, com conquista de outra pessoa ou ainda não concluída) custa **150 círculos** (`FREE_POST_PRICE`). O formulário avisa o custo e pede confirmação; sem saldo, a API recusa com uma explicação e nada é publicado. O gasto vai para o extrato (`post_avulso`). Editar um post não cobra.
- **RN-FEED-06** — Post de conclusão ("Quer compartilhar?") mostra o **XP que a pessoa ganhou e ainda vale** com aquele item (tarefa, épico, iniciativa, sprint ou sonho).
- **RN-FEED-07** — Só o autor **edita e exclui** o próprio post. Fotos e vídeos retirados na edição ou do post excluído são apagados do storage. Ao editar, o vídeo que já estava no post mantém o trecho escolhido.
- **RN-FEED-08** — **Curtidas:** uma por pessoa. O autor é avisado; várias curtidas no mesmo post viram **um aviso só** enquanto ele não for lido ("Ana e mais 2 pessoas curtiram…"). O post mostra até 3 pessoas em "Curtido por".
- **RN-FEED-09** — **Comentários:** de 1 a 1.000 caracteres; avisam o autor do post. Apagar: quem escreveu ou o autor do post.
- **RN-FEED-10** — **Reações em comentários:** uma por pessoa, entre 👍 Curtir, 👎 Não curti e ❤️ Amei. Dá para trocar ou tirar.
- **RN-FEED-11** — Salvar post é pessoal (aparece no filtro Salvos).
- **RN-FEED-12** — **Sugestões no Feed** (decisão do dono de 01/12/2026): no filtro **Para você**, sem filtro de área, aparecem duas faixas que rolam para o lado: **"Pessoas que você talvez conheça"** depois do 3º post e **"Grupos para você"** depois do 8º (com menos posts, vão para o fim). Até 10 de cada.
  - **Pessoas**: amigos dos seus amigos e quem está nos seus grupos. Ordem: cada amigo em comum vale 2 pontos e cada grupo em comum, 1. Ficam de fora você, seus amigos, quem tem pedido de amizade pendente com você (nos dois sentidos) e bloqueados (nos dois sentidos).
  - **Grupos**: só **públicos**, em que você não está, não foi banido e não tem pedido nem convite pendente. Ordem: mais amigos seus no grupo; depois, grupo da área de algum épico seu em aberto; depois, mais posts nos últimos 30 dias; depois, mais membros.
  - O **X** tira a sugestão só da faixa, na tela: ao abrir o Feed de novo, ela pode voltar (como no Instagram). Nada é guardado.

## 11. Stories (RN-STO)

- **RN-STO-01** — Story é **uma foto ou um vídeo que some em 24 horas**. No vídeo, aparece só o trecho escolhido, de **até 30 segundos** (RN-ARQ-05); o story passa para o próximo quando o trecho acaba.
- **RN-STO-02** — Exige **pelo menos 1 área da vida** (pode marcar todas), mostradas como marca d'água. Legenda opcional de **até 150 caracteres**.
- **RN-STO-03** — **Quem vê:** o autor; "Todo mundo" = todos; "Somente amigos" = amigos do autor; "Privado" = só o autor. Bloqueados não se veem. Os filtros do feed não se aplicam.
- **RN-STO-04** — Sem comentários. Cada pessoa tem **uma reação** (Curtir, Não curti ou Amei), que pode trocar ou tirar. O autor é avisado, com aviso agrupado como nos posts.
- **RN-STO-05** — Só o autor vê **"Visto por"**, o total de reações e quantas de cada tipo. A visualização do próprio autor não conta.
- **RN-STO-06** — Só o autor apaga o story (a foto é apagada; o XP do primeiro story do dia fica).
- **RN-STO-07** — Uma limpeza **de hora em hora** (e na tarefa diária) apaga os stories vencidos e as fotos.
- **RN-STO-08** — Ordem: os seus primeiro, depois quem tem story que você ainda não viu.

## 12. Amigos, bloqueio e perfis (RN-AMG)

- **RN-AMG-01** — Só dá para adicionar quem **já tem conta**. A busca é por **nome ou @ID** (mínimo 2 letras, até 8 resultados) e mostra a situação: amigo, pedido enviado, pedido recebido ou nenhuma. O e-mail das pessoas não aparece na busca.
- **RN-AMG-02** — Pedido de amizade: não dá para si mesmo, para quem não existe, para quem já é amigo, para quem já recebeu pedido seu, nem para bloqueados. O pedido é **só pelo @ID**, nunca pelo e-mail (senão daria para descobrir quem tem conta; LGPD, decisão do dono de 08/12/2026). O destinatário é avisado no sino e por e-mail, com **no máximo um e-mail por semana** do mesmo remetente (pedir, cancelar e pedir de novo não enche a caixa).
- **RN-AMG-03** — Se a outra pessoa já tinha mandado pedido para você, pedir de volta vira **amizade na hora**.
- **RN-AMG-04** — Só quem **recebeu** aceita; aceitar avisa quem pediu. Recusar (quem recebeu) ou cancelar (quem mandou) apaga o pedido. Qualquer um dos dois pode desfazer a amizade.
- **RN-AMG-05** — **Bloqueio vale nos dois sentidos** e é completo: desfaz amizade e pedidos pendentes; a pessoa some do feed, dos stories, das buscas e dos convites de grupo; não dá para mandar pedido. No mini-perfil, somem as conquistas, as áreas, os amigos e grupos em comum e o botão de amizade (nome, @, bio, "membro desde" e XP total continuam aparecendo). Não dá para bloquear a si mesmo. Desbloquear volta ao normal (sem refazer a amizade).
- **RN-AMG-06** — O **mini-perfil** mostra nome, @, foto, bio, "membro desde", XP total, número de conquistas (épicos encerrados + iniciativas concluídas + Jornada concluída), até 3 áreas com mais conquistas, amigos em comum e até 5 grupos em comum.

## 13. Grupos e fórum (RN-GRP)

### Grupo

- **RN-GRP-01** — Qualquer pessoa (com a rede liberada) cria grupo: nome de 3 a 60 caracteres, descrição até 300, uma área da vida, capa opcional e se é **privado**. Quem cria vira **gestor**.
- **RN-GRP-02** — **Editar o grupo:** qualquer gestor. **Excluir o grupo:** só o **dono** (decisão do dono de 08/12/2026). Grupo antigo cujo dono já não está nele pode ser excluído por qualquer gestor.
- **RN-GRP-02a** — **Dono do grupo:** é quem criou. Se o dono **sai do grupo ou exclui a conta**, a coroa passa sozinha para o **membro mais antigo**, que vira gestor também, recebe um aviso e leva junto a capa do grupo. Na lista de membros, o dono aparece como "Dono • Gestor".
- **RN-GRP-03** — **Grupo público:** entrar é na hora; os gestores são avisados.
- **RN-GRP-04** — **Grupo privado:**
  - quem está de fora vê só nome, descrição e capa (não vê membros nem trilhas);
  - "Entrar" vira um **pedido**, e os gestores são avisados; a pessoa pode cancelar;
  - o gestor **aprova** (a pessoa entra e é avisada) ou **recusa** com motivo opcional de até 300 caracteres (a pessoa é avisada e pode pedir de novo);
  - o gestor também pode **convidar** (busca por nome ou @, sem bloqueados); a pessoa aceita (entra) ou recusa; o gestor pode cancelar o convite;
  - convidar quem já pediu equivale a aprovar o pedido;
  - membro comum não aprova nem convida.
- **RN-GRP-05** — **Remover e banir:** só gestores; não vale para si mesmo, para o criador nem para outro gestor (tire de gestor antes). Removido pode voltar; **banido não entra, não pede e não é convidado** até um gestor desbanir.
- **RN-GRP-06** — **Escolher gestores:** só o **criador**; se o criador saiu do grupo, qualquer gestor. O criador continua **sempre gestor** e o grupo precisa ter **pelo menos 1 gestor**. Quem vira gestor é avisado.
- **RN-GRP-07** — **Sair:** se quem sai era o último gestor e ainda há membros, o **membro mais antigo vira gestor** sozinho.
- **RN-GRP-08** — Gestores cuidam das trilhas do grupo (ver RN-TRI-16 a 21) e moderam o fórum.

### Fórum

- **RN-GRP-09** — Só **membros** leem e escrevem no fórum.
- **RN-GRP-10** — Tópico: título de 3 a 120 caracteres e texto até 3.000. Resposta: 1 a 2.000. Tópico novo avisa os outros membros; resposta avisa o autor do tópico. A lista mostra os 100 tópicos com atividade mais recente.
- **RN-GRP-11** — Apagar tópico ou resposta: **quem escreveu ou um gestor**.

## 14. Análise inteligente — "Me analise" (RN-IA)

- **RN-IA-01** — A pessoa escolhe as **fontes**: Necrológio, Roda da Vida, Pirâmide, Quadro de visualização e Tarefas. Só aparecem ativas as fontes **com dados**; é preciso escolher pelo menos uma.
- **RN-IA-02** — **Uma análise a cada 30 dias** por pessoa (`AI_INTERVAL_DAYS`; com 0, sem limite). Antes disso, é recusada com a data da próxima. **Admins do app não têm limite.**
- **RN-IA-03** — **Tentativa que falha não conta:** o relatório só é guardado quando a IA responde bem.
- **RN-IA-04** — **Anonimização** antes de enviar para a IA: nome e sobrenome da pessoa viram `[PESSOA]` (com ou sem acento); e-mails, links, CPFs e telefones viram `[EMAIL]`, `[LINK]`, `[CPF]` e `[TELEFONE]`. A resposta volta com `[PESSOA]` trocado pelo **primeiro nome**. Nomes de outras pessoas não são detectados.
- **RN-IA-05** — O que vai para a IA tem limites: necrológio até 8.000 caracteres, até 20 tarefas por épico e as últimas 6 sprints encerradas.
- **RN-IA-06** — O relatório é ajustado antes de mostrar: índice de alinhamento de **0 a 100** (abaixo de 50 = baixo; 50 a 69 = médio; 70 ou mais = bom); até 5 itens em padrões, gaps, manter, ajustar, pausar e próximos 7 dias; até 4 padrões limitantes; até **4 sugestões**, cada uma com até 4 épicos e até 8 tarefas por épico; sugestões sem nome ou sem áreas válidas são descartadas.
- **RN-IA-07** — **Importar sugestão:** a pessoa marca os épicos e as tarefas que quer (pelo menos 1 épico). Cria uma **iniciativa nova** com a descrição e o "Por que é importante", e os épicos e tarefas vão para o backlog. Não passa pela loja.
- **RN-IA-08** — Sem nenhuma análise, a tela mostra um relatório de exemplo. Relatórios antigos abrem no formato novo.
- **RN-IA-09** — Modo simulado (`AI_MODE=mock`) monta um relatório com os dados da pessoa sem chamar serviço externo; o modo real (`AI_MODE=afl`) usa o agente do Agents for Life e exige endereço, chave e agente configurados.
- **RN-IA-10** — **Consentimento** (LGPD; decisões do dono de 03 e 08/12/2026): com a IA externa (`AI_MODE=afl`), os dados só saem depois do **"Concordo"** na folha **"Antes de usar a IA"** (o que vai, para onde, o que é protegido, por quanto tempo, como retirar); a data fica em `users.aiConsentAt`. **Um aceite só** vale para o Me analise e para Melhorias e problemas (RN-MEL-02b). **Sem o aceite, a função fica travada**: no topo da tela aparece o aviso "Para usar o Me analise, aceite o envio dos seus dados para a IA" com o botão **Ler e aceitar**, e o botão de gerar fica desligado; fechar a folha sem concordar avisa que a função continua desligada. A API também recusa (403) e nada é enviado. As análises já feitas continuam à vista. No **Perfil → Privacidade**, **"Usar a IA"** mostra a data e **retira** o consentimento. O `/me` diz em `features.aiConsent` (`analise`, `melhorias`) quais usos pedem o aceite para a pessoa.

## 15. Notificações (RN-NOT)

- **RN-NOT-01** — Ninguém recebe notificação das **próprias ações**.
- **RN-NOT-01a** — Tocar num aviso leva **direto ao item** dele: o grupo (sugerido, convite, pedido, entrada), a trilha já aberta (na loja ou no grupo, para trilha baixada, aprovada, recusada, aguardando aprovação, nova ou sugerida), o post, o story curtido (se já passou das 24 horas, o app avisa que ele saiu do ar), o tópico do fórum, a **tela da sprint** (sprint iniciada e prazo vencido) e o épico ou a área no backlog.
- **RN-NOT-02** — Toda notificação tem uma **categoria** (`packages/shared/src/notifications.ts`): **Atividade** (o que outras pessoas fizeram: amizade, curtidas, comentários, grupos, trilhas) ou **Alertas** (tarefas atrasadas, sprint iniciada, prazo da sprint, épicos parados). Ela vai para o **sino** se a categoria está ligada no sino, e para o **celular** se a pessoa ativou neste aparelho, a categoria está ligada no celular, está **fora do horário de silêncio** e as chaves de push (`VAPID_*`) estão configuradas. Aparelhos que não aceitam mais são descartados.
- **RN-NOT-02a** — **Preferências** (Perfil → Avisos): quantidade de lembretes (**Pouco**: 1 por dia e 3 por semana; **Normal**, o padrão: 2 e 6; **Mais**: 3 e 10), **horário de silêncio** (padrão das **22h às 8h**, no fuso da pessoa; nesse horário nada vai para o celular, mas o sino recebe) e, por categoria, ligar ou desligar no sino e no celular. Desligar no sino desliga também no celular.
- **RN-NOT-02b** — **Avisos automáticos** (os que o app manda sozinho pelas tarefas agendadas: alertas, Jornada parada, dicas e lembranças) só saem se: a pessoa **não está na Jornada** (antes de "Concluir minha jornada"); a categoria está ligada; o **mesmo aviso nunca saiu** antes (o app guarda o registro por 1 ano, mesmo que a pessoa limpe o sino); e o **limite do dia e da semana** (segunda a domingo) não foi atingido. O que não coube fica para a próxima rodada. Avisos de Atividade saem na hora e não contam no limite.
- **RN-NOT-02c** — Categorias: **Atividade** (o que outras pessoas fizeram), **Alertas** (atrasadas, sprint, épicos parados e Jornada parada), **Dicas**, **Lembranças**, **Novidades** e **Pesquisas**. Só **Alertas, Dicas e Lembranças** contam no limite do dia e da semana. **Dicas: no máximo uma por dia.** Ordem de prioridade no dia: alertas, depois lembrança, depois uma dica ("volte ao app" primeiro; as outras se revezam a cada dia).
- **RN-NOT-02d** — **Durante a Jornada** (antes de "Concluir minha jornada") o único aviso automático é o da **Jornada parada**; novidades e pesquisas também não chegam (decisão do dono de 07/11/2026). Fora da Jornada, o aviso da Jornada não sai.
- **RN-NOT-02e** — O app só cadastra e só manda notificação no celular para os **serviços de push dos navegadores** (Google, Mozilla, Apple, Microsoft), por `https` (`isPushEndpoint`). Outro endereço é recusado.
- **RN-NOT-03** — No sino: lista das 50 mais recentes, em duas abas, **Para você** (alertas, dicas, lembranças, novidades e pesquisas) e **Atividade** (o que os outros fizeram); abre na aba que tem aviso não lido. Contador de não lidas, marcar como lida ou não lida, marcar todas, apagar uma e limpar todas.
- **RN-NOT-04** — Notificações com mais de **90 dias** são apagadas automaticamente.
- **RN-NOT-05** — **Tarefas atrasadas:** **um resumo por dia** (decisão do dono de 07/11/2026), a partir das **8h** no fuso da pessoa (`OVERDUE_HOUR`), só quando há alguma tarefa que passou do prazo e **ainda não entrou num resumo**. O resumo conta todas as atrasadas ("Você tem 3 tarefas atrasadas"; com uma só, mostra o nome dela). Tarefa com prazo hoje não conta. Mudar o prazo permite que a tarefa puxe um novo resumo. Tarefas prontas ou arquivadas não contam. Prazo da sprint: um aviso por sprint, no dia seguinte ao fim previsto, a partir da mesma hora.
- **RN-NOT-05a** — **Alertas de épico** (épicos não encerrados), a partir da mesma hora, **no máximo um alerta de épico por dia** (o mais antigo primeiro):
  - **Épico sem tarefas:** criado há **3 dias** ou mais e sem nenhuma tarefa. "“Aprender inglês” ainda não tem tarefas. Qual é o primeiro passo?" Avisa **uma vez** por épico.
  - **Épico concluído sem próximo passo:** tem tarefas, **todas prontas**, e nenhuma tarefa foi criada ou concluída nos últimos **3 dias**. "Você concluiu tudo em “Comprar uma casa”. Encerre o épico ou planeje o próximo passo." Se entrarem tarefas novas e o épico ficar parado de novo, pode avisar outra vez, mas só **14 dias** depois do último aviso.
  - Os dois levam ao backlog (`/backlog?epico=ID`), com a iniciativa aberta e o épico destacado.
- **RN-NOT-05b** — **Jornada parada:** quem está na Jornada e não mexe em nada (Roda, Maslow, sonhos, necrológio, backlog, sprint) há **2, 5 e 10 dias** recebe um aviso em cada marco, com o **próximo passo** da Jornada ("Próximo passo: Roda da Vida. Dê uma nota…"). Leva à aba Jornada. Se a pessoa mexer em algo, a contagem recomeça.
- **RN-NOT-05c** — **Dicas** (só fora da Jornada):
  - **Volte ao app:** **3** e **7 dias** sem abrir o app (um aviso em cada marco; depois de 30 dias, para). Abrir o app recomeça a contagem.
  - **Área parada:** uma área da vida sem tarefa **criada nem concluída** há **30 dias** (só para quem usa o app, ou concluiu a Jornada, há pelo menos 30 dias). Escolhe a de **nota mais baixa na Roda** (sem nota conta como 5), nunca a mesma da última dica. "Que tal olhar seu backlog e pensar em algo para a sua vida financeira?" Leva ao backlog filtrado pela área (`/backlog?area=ID`). Só volta depois de **14 dias**.
  - **Grupo sugerido:** com a rede social aberta, no máximo **um a cada 30 dias**: um grupo **público** de que a pessoa não participa (nem foi banida), de preferência da área em que ela mais criou tarefas nos últimos 90 dias, e com mais membros. O mesmo grupo nunca é sugerido duas vezes.
  - **Pessoa para adicionar** (decisão do dono de 10/12/2026): com a rede social aberta, no máximo **uma a cada 7 dias**: a primeira das "Pessoas que você talvez conheça" (RN-FEED-12; amigos em comum valem mais que grupos em comum). "Você conhece Ana Souza? Vocês têm 2 amigos em comum." A mesma pessoa nunca é sugerida duas vezes. Leva à aba Amigos, que mostra a faixa de sugestões.
  - **"Aconteceu algo bom?"**: com a rede social aberta, a cada **14 dias** no máximo, se a pessoa não postou nada nesse tempo. Abre o formulário de post (`/feed?novo=post`).
- **RN-NOT-05d** — **"Lembra disso?"**: no máximo **uma a cada 7 dias**, **sorteada** (decisão do dono de 07/11/2026) entre as tarefas concluídas, épicos encerrados e iniciativas concluídas há **pelo menos 30 dias**. A mesma conquista não volta. Texto: "Há 3 meses você concluiu “Correr 5 km”." Leva à tela **Lembra disso?** (foto, data, áreas, iniciativa › épico, descrição e **Compartilhar**). A foto é o primeiro anexo da tarefa (ou das tarefas do épico/iniciativa) ou a foto do post em que a conquista foi compartilhada; vai também no aviso do celular (o Android mostra; o iPhone não).
- **RN-NOT-05e** — **Novidades:** o admin escreve (versão, título e texto simples: linha em branco separa parágrafos, linhas com "- " viram lista), salva como rascunho, edita e **publica**. Ao publicar, todo mundo **fora da Jornada** recebe "Novidades da versão X", que abre a tela da novidade. Publicada não muda nem é apagada. Por enquanto a novidade aparece **só pelo sino** (decisão do dono de 07/11/2026). Não conta no limite.
- **RN-NOT-05f** — **Pesquisa rápida:** o admin escreve a pergunta e publica. Vai para quem está **fora da Jornada** e **não recebeu outra pesquisa nos últimos 30 dias**. A pessoa responde com **nota de 1 a 5 direto no sino** (no celular, tocar abre a tela da pesquisa: a notificação do celular não comporta 5 botões) e, se quiser, um **comentário**. Responder rende **+50 Círculos**, uma vez por pesquisa; dá para mudar a nota e o comentário enquanto estiver aberta. Só quem recebeu responde. O admin vê enviadas, respostas, média, quantas notas de cada valor e os comentários (**sem nomes**), exporta para Excel e **encerra** (depois disso ninguém responde). Rascunho pode ser apagado; publicada, não. Não conta no limite.
- **RN-NOT-05g** — **Ligar o celular: escondido** (decisão do dono de 10/12/2026: o push ainda não funciona). O cartão do Board e a chave "Notificações no celular" do Perfil saíram da tela; o código do push continua no app para voltar depois.
- **RN-NOT-05h** — **Ofensiva em risco** (Alerta; decisão do dono de 10/12/2026): a partir das **19h** no fuso da pessoa (`STREAK_RISK_HOUR`), quem abriu o app **ontem**, vem de pelo menos **2 dias seguidos** e **ainda não abriu hoje** recebe "Não perca a sua ofensiva de N dias". Um por dia, fora da Jornada, dentro do limite do dia. Na Vercel sai pela rota `/api/cron/evening` (19h de Brasília).
- **RN-NOT-06** — Motivos de notificação: pedido e aceite de amizade; curtida em post; reação em story; comentário; resumo de tarefas atrasadas; sprint iniciada; prazo da sprint; épico sem tarefas; épico concluído sem próximo passo; Jornada parada; dicas (volte ao app, área parada, grupo sugerido, pessoa para adicionar, "aconteceu algo bom?"); ofensiva em risco; "Lembra disso?"; novidades; pesquisa rápida; trilha baixada, pendente (para admins), aprovada ou recusada; e, nos grupos, entrada, trilha nova, trilha sugerida, novo gestor, tópico, resposta, pedido para entrar, convite, pedido aprovado e pedido recusado.

## 16. Arquivos: imagens, vídeos e documentos (RN-ARQ)

- **RN-ARQ-01** — Tipos aceitos (decisão do dono de 07/11/2026): **imagens** JPG, PNG, WEBP e GIF; **vídeos** MP4, MOV e WebM; **documentos** PDF, Word, Excel, PowerPoint, TXT e CSV. Cada lugar aceita só alguns tipos:

| Uso | Imagem | Vídeo | Documento |
|---|---|---|---|
| Foto do perfil | 2 MB | não | não |
| Sonho, capa de grupo, capa de trilha | 5 MB | não | não |
| Story | 5 MB | 30 MB, trecho de até 30 s | não |
| Post | 5 MB | 50 MB, trecho de até 60 s, 1 por post | não |
| Anexo de tarefa | 5 MB | 50 MB | 10 MB |

- Os valores ficam em `MEDIA_RULES` (`packages/shared/src/media.ts`); a API e o site usam os mesmos.

- **RN-ARQ-02** — O navegador envia o arquivo direto para o storage; a API confere o tipo e o tamanho ao pedir o envio e, depois, se ele chegou e o tamanho real. Arquivo grande demais é apagado e recusado.
- **RN-ARQ-03** — Cada arquivo só pode ser usado pela **própria pessoa** e na **finalidade** para a qual foi enviada (uma foto de story não vira anexo de tarefa).
- **RN-ARQ-04** — Envios começados há mais de 1 dia e nunca confirmados são apagados.
- **RN-ARQ-05** — **Trecho do vídeo** (story e post): o arquivo vai inteiro, como foi gravado (o app não comprime vídeo); a pessoa escolhe o trecho que aparece, e só ele é exibido. A API exige o trecho em todo vídeo de story ou post: começa em 0 ou depois, termina depois do início e dura no máximo o limite daquele lugar (meio segundo de folga). A **duração do arquivo** é conferida no aparelho, antes de enviar; a API garante o tamanho.
- **RN-ARQ-06** — Imagens são reduzidas no aparelho antes de enviar (por isso o limite delas vale depois da redução); vídeos e documentos vão como estão, mas **vídeos MP4 e MOV perdem a localização** de onde foram gravados (o app apaga esse dado no aparelho, sem regravar o vídeo; decisão do dono de 08/12/2026). Documentos abrem com o **nome original** do arquivo.
- **RN-ARQ-07** — **Tela de ajuste** (decisão do dono de 01/12/2026): toda imagem, **menos os anexos da tarefa**, passa pela mesma tela de ajuste assim que é escolhida. Nela a pessoa ajusta **só no toque, como no Instagram** (decisão do dono de 10/12/2026): **arrasta** com um dedo, **pinça** com dois para dar zoom e **gira os dois dedos** para virar a foto (perto de um ângulo reto, a foto encaixa nele). No computador, a roda do mouse dá zoom e **Shift + roda** gira. Sem barrinhas nem botão de girar; fica só "Desfazer ajustes". Há uma grade de terços. A foto **abre inteira**, sem cortar; o zoom vai de "foto inteira" até 4 vezes o "preencher a moldura". O espaço que sobra em volta é preenchido com **a própria foto desfocada** (decisão do dono de 01/12/2026). A imagem sai exatamente como ficou na moldura, sem ampliar além da resolução da foto. Formatos: foto de perfil **400 × 400 em moldura redonda**; sonho **1200 × 900**; capa de grupo **1200 × 600**; capa de trilha **1200 × 675**; story **1080 × 1920**; post **quadrada 1080 × 1080, vertical 1080 × 1350 ou horizontal 1080 × 566**, escolhida uma vez: todas as fotos do post seguem o mesmo formato (ao editar um post, vale o formato das fotos que ele já tem). Cancelar o ajuste não envia nada.
- **RN-ARQ-08** — **Freio contra baixar fotos e vídeos** (decisões do dono de 08 e 10/12/2026): em todo o app, segurar ou clicar com o botão direito numa foto ou num vídeo não abre "Salvar"; a foto não pode ser arrastada para fora; os vídeos não têm botão de baixar nem janela flutuante. É um freio, não um cadeado: **print de tela** continua possível (em qualquer app).

## 17. Melhorias e problemas (RN-MEL)

Decisão do dono de 02/12/2026; plano em [plano-melhorias.md](plano-melhorias.md).

- **RN-MEL-00** — **Fase de teste** (decisão do dono de 02/12/2026): com a variável `MELHORIAS_PARA=admins` (o padrão), só administradores veem o atalho em Mais e usam as rotas da pessoa (os outros recebem 403 e, se abrirem a tela pelo endereço, veem "ainda está em teste"). Com `MELHORIAS_PARA=todos`, vale a regra RN-MEL-01. O `/me` diz em `features.melhorias` se a pessoa pode usar.
- **RN-MEL-01** — **Qualquer pessoa** (com `MELHORIAS_PARA=todos`), inclusive na Jornada, manda pedidos em Mais → Melhorias e problemas: tipo (**Melhoria** ou **Problema**; se não vier, o app adivinha pelo texto), **título** (3 a 120 caracteres), **descrição** (5 a 2.000) e até **3 prints** (imagens da própria pessoa, finalidade "feedback", vão inteiros, sem a tela de ajuste). No máximo **5 pedidos novos a cada 24 horas** por pessoa (429 depois disso).
- **RN-MEL-02** — **Contexto automático**: o app guarda sozinho a última tela visitada, celular ou computador (e se é o app instalado), navegador e sistema, versão do app (o commit montado), dia, hora e fuso. A API só aceita esses campos, em texto, até 200 caracteres cada.
- **RN-MEL-02a** — **Aviso de privacidade** (LGPD, item C5; decisão do dono de 08/12/2026): o formulário avisa que a entrevista é feita por uma IA do Agents for Life (Eduzz), que recebe o texto e as respostas sem o nome da pessoa nem os prints, e pede para cortar ou cobrir nos prints o que mostrar outras pessoas.
- **RN-MEL-02b** — **Aceite da IA** (decisão do dono de 08/12/2026): com o agente externo (`AI_MODE=afl` e `AFL_FEEDBACK_AGENT_ID`), abrir pedido, responder e enviar exigem o mesmo "Concordo" do Me analise (RN-IA-10). Sem ele, a tela mostra o aviso com **Ler e aceitar**, o botão **Novo pedido** fica desligado e, num rascunho, **Responder** e **Enviar** também (403 na API). Ver os pedidos, apoiar e descartar o rascunho continuam livres. Com a entrevista simulada, nada vai para fora e o aceite não é pedido.
- **RN-MEL-03** — **Entrevista** (decisão do dono de 02/12/2026: a primeira versão era básica demais): a IA passa por todos os pontos que o PRD precisa, uma pergunta por vez. **Melhoria**: que dificuldade resolve (uma situação real), **em qual tela** ficaria (com a lista das telas do app, ou se seria uma tela nova e de onde abriria), como deve funcionar passo a passo, o que não pode mudar, como saber que ficou bom e frequência e importância. **Problema**: o que a pessoa tentava fazer, o passo a passo até acontecer (tela, toques, ordem), o que era esperado e o que aconteceu (e a mensagem que apareceu), frequência (e se acontece em outro aparelho) e impacto (dá para contornar?). Resposta curta demais (menos de 4 palavras) faz a IA pedir detalhe uma vez. No máximo **10 perguntas**, contando os pedidos de detalhe. No fim, a IA monta o **PRD** e a tela destaca **Enviar pedido**; a pessoa pode **Enviar agora** a qualquer momento (o PRD é montado na hora, e o que ficou sem resposta vira "Perguntas em aberto"). A IA não vê o código; recebe só a conversa e o contexto, com o nome, e-mails, telefones, CPFs e links da pessoa anonimizados. Se a IA falhar, a conversa segue e o pedido pode ser enviado sem PRD. Com `AI_MODE=mock` (ou sem `AFL_FEEDBACK_AGENT_ID`), a entrevista é simulada (perguntas fixas, nesta mesma ordem). Com `AI_MODE=afl` e `AFL_FEEDBACK_AGENT_ID`, quem entrevista e escreve o PRD é o agente "Circle of Life — Melhorias" do Agents for Life (instruções em [agente-melhorias.md](agente-melhorias.md)); o app sempre acrescenta a seção técnica ao PRD dele e, se o agente falhar numa mensagem (fora do ar, mais de 40 segundos ou resposta fora do formato), segue com a simulada naquela mensagem.
- **RN-MEL-04** — Situações: **Rascunho** (conversando; só a pessoa vê) → **Em análise** (enviado) → **Aprovado** ou **Recusado** → **Em desenvolvimento** → **Publicado**. Só a própria pessoa conversa, troca o tipo e envia o rascunho. Ela pode apagar o pedido enquanto ele é rascunho ou está em análise (os prints são apagados junto).
- **RN-MEL-05** — Quem vê um pedido: **quem mandou e os admins**. Os admins veem também quem mandou e o contexto. O rascunho não aparece na fila dos admins.
- **RN-MEL-06** — **Apoiar em vez de repetir**: no rascunho, o app mostra até **3 pedidos parecidos** de outras pessoas (em análise, aprovados ou em desenvolvimento), comparando as palavras do título e do texto inicial. Deles aparecem só título, tipo, situação, nº de apoios e o começo do texto inicial (nunca quem mandou nem a conversa). **Apoiar este pedido** soma um apoio e descarta o rascunho. Não dá para apoiar o próprio pedido. Os admins veem o número de apoios.
- **RN-MEL-07** — **Avaliação (só admins)**: Aprovar (de Em análise ou Recusado), Recusar com motivo opcional de até 500 caracteres (de Em análise ou Aprovado), Em desenvolvimento (de Aprovado) e Publicado (de Aprovado ou Em desenvolvimento). Outra ordem é recusada. Cada passo avisa quem mandou no sino (categoria Atividade). O pedido enviado avisa todos os admins.
- **RN-MEL-08** — **Publicado**: quem mandou ganha **200 círculos** (`GEMS.melhoria`), uma vez por pedido (durante a Jornada, como todo prêmio, não rende). Quem apoiou é avisado, sem círculos.
- **RN-MEL-09** — **PRD** (decisão do dono de 02/12/2026: o admin leva o PRD, não o histórico): cada pedido tem um PRD com descrição da pessoa, uma seção por ponto da entrevista, critérios de aceite (rascunho), informações técnicas (tela, aparelho, navegador, versão, dia e hora) e perguntas em aberto. Só admins: **Copiar PRD** dentro de cada pedido enviado e **Copiar PRDs aprovados** na fila (aprovados e em desenvolvimento). O texto copiado leva o PRD, a situação, o nº de apoios e links temporários dos prints, **sem a conversa** (só vai a conversa quando a IA não montou o PRD). O nome de quem mandou vira `[PESSOA]` e não vai e-mail. O topo avisa que é descrição, não instrução, e que o Claude Code mostra um **mini-plano** de cada pedido e só programa depois do OK do dono.

## 18. Tarefas automáticas (RN-AUT)

- **RN-AUT-01** — Onde a API fica sempre ligada, estas tarefas rodam **a cada hora**: resumo de tarefas atrasadas, aviso de prazo de sprint, alertas de épico, depois Jornada parada, lembranças e dicas, limpeza do registro de avisos com mais de 1 ano, limpeza de notificações antigas, registro automático da Roda da Vida e limpeza de stories vencidos.
- **RN-AUT-02** — Na Vercel, as mesmas tarefas rodam **uma vez por dia** pela rota `/api/cron/daily`, protegida por `CRON_SECRET` (sem o segredo, a rota não existe). Ela também limpa os contadores de tentativas com mais de um dia.

---

## Divergências encontradas

Diferenças entre o `CLAUDE.md` e o código (o código é o que vale hoje). Círculos, ofensiva e reações já estão no `CLAUDE.md` desde 06/11/2026.

1. **Roda da Vida rende XP uma vez por dia.** O `CLAUDE.md` diz "+20 por avaliação registrada". O código dá +20 **só no primeiro registro do dia**.
2. **Áreas podem ficar vazias.** O `CLAUDE.md` diz que iniciativa e post aceitam "de uma até todas" as áreas. O código **não exige** área em iniciativa nem em post (zero é aceito). Num épico, se nem ele nem a iniciativa têm área, ele recebe "Lazer" sozinho.
3. **Loja trancada durante a Jornada.** O `CLAUDE.md` lista como trancados rede social, amigos, grupos, fórum, perfis e "Quer compartilhar?". O código também tranca **abrir, favoritar e importar trilhas da loja**, menos a "Primeiros passos" (a lista aparece).
4. ~~**Pedido de amizade por e-mail.**~~ Resolvido em 08/12/2026: a API deixou de aceitar pedido pelo e-mail (RN-AMG-02).
5. **Saída do último gestor.** O `CLAUDE.md` diz que, se o criador sair, "os gestores escolhem". O código faz isso e, além disso, se **não sobrar nenhum gestor**, promove sozinho o membro mais antigo.
6. **Cadastro aberto já existe como opção.** O `CLAUDE.md` trata o cadastro aberto como futuro. O código já tem a chave `SIGNUP_MODE=open` (desligada por padrão).
7. **"Uma análise por mês" = 30 dias.** O limite é contado em 30 dias desde a última análise (configurável), não por mês do calendário.
8. **Visibilidade de stories.** O `CLAUDE.md` não fala em visibilidade de stories. O código usa as mesmas opções dos posts (padrão das preferências), e stories não são mostrados por grupo.

Pontos de atenção: os dois encontrados na revisão (XP do checklist ao excluir tarefa e o texto do aviso de trilha baixada) foram corrigidos em 07/11/2026.

