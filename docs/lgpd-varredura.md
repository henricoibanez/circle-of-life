# Varredura de LGPD, segurança e permissões — Circle of Life

Data: 03/12/2026. Feita **só pela leitura do código**: nada foi alterado e nada foi testado
no site publicado. Complementa a [revisão de segurança de 28/10/2026](revisao-seguranca.md).

> **Resumo em 4 frases.** O essencial está bem feito: cada pessoa só vê os próprios dados,
> nada vai para o feed sem confirmação, as fotos perdem a localização antes de subir e a
> exclusão de conta apaga quase tudo. O que falta é sobretudo **papelada e consentimento**:
> não existe uma política de privacidade completa, o "Me analise" manda dados íntimos para
> uma IA externa sem um "eu concordo" registrado, e o login com Google não registra o aceite
> dos termos. Há **um problema técnico grave e fácil de corrigir**: os códigos de 6 números
> ficam escritos no registro do servidor. Nada aqui foi mudado; a lista do que fazer está no fim.

## Como ler

- **Crítico**: corrigir **antes** de abrir o cadastro para qualquer pessoa.
- **Importante**: corrigir antes ou logo depois da abertura.
- **Melhoria**: deixa o app mais redondo; risco pequeno.

Cada achado traz: onde está no código, o risco em uma frase e a correção sugerida.

**Palavras que aparecem aqui:**
- **Titular**: a pessoa dona dos dados (o usuário).
- **Dado sensível** (LGPD, art. 5º, II): saúde, religião, vida sexual, opinião política etc. Pede cuidado e consentimento especiais.
- **Operador**: empresa que trata dados a mando do app (Vercel, Supabase, Agents for Life...).
- **Log**: o "diário" que o servidor escreve sozinho enquanto funciona, guardado pela Vercel.

---

## 1. Permissões do aparelho (galeria, câmera, notificações)

**Resposta direta à sua dúvida:** no app de navegador (a versão atual), **não pedir permissão
para a galeria é o comportamento correto e o mais seguro**. Quando você toca em "adicionar
foto", o celular abre o **seletor de arquivos do próprio sistema** (Android ou iPhone); o app
só recebe **a foto que a pessoa escolheu**, nunca a galeria inteira. Por isso o navegador não
pede permissão. O mesmo vale para "tirar foto": a câmera é do sistema, não do app.

O que conferi:

| O quê | Situação |
|---|---|
| Botões de foto/vídeo/arquivo (post, story, perfil, sonho, anexo, capa de grupo e trilha, prints de Melhorias, planilha) | Todos usam o seletor do sistema (`<input type="file">`), sem acesso amplo. ✅ |
| O site proíbe a si mesmo de usar câmera, microfone e localização direto | Sim (`apps/web/next.config.ts:42`, regra `Permissions-Policy`). ✅ |
| Fotos: a localização (GPS) que o celular grava dentro da foto | **Some**: toda imagem é redesenhada no aparelho antes de subir (`image-cropper.tsx:224-243`, `lib/upload.ts:49-60`). ✅ |
| Notificações no celular | O app primeiro explica ("Quer um lembrete da sua vida?") e só então o navegador pergunta (`components/push-ask.tsx`). "Agora não" espera alguns dias para perguntar de novo. ✅ |

**Na versão App Store / Google Play muda bastante** (anotar para quando chegar lá):
- iPhone: cada permissão precisa de um **texto de justificativa** que aparece no pedido
  (galeria, câmera, microfone para vídeo com som, notificações). Ex.: "O Circle of Life usa a
  câmera para você tirar a foto do seu sonho ou do seu post."
- Android 13+: usar o **seletor de fotos do sistema** (não pede permissão, igual ao site);
  notificações passam a pedir permissão (`POST_NOTIFICATIONS`).
- As lojas exigem o **formulário de privacidade** (Apple "Privacy Nutrition Label", Google
  "Data safety") listando os dados coletados e os terceiros, e um **link para a política de
  privacidade**. A Apple exige excluir a conta dentro do app (já temos) e, por ter login com
  Google, costuma exigir também **"Entrar com a Apple"**.

| # | Nível | Achado | Onde | Risco | Correção sugerida |
|---|---|---|---|---|---|
| P1 | Importante · ✅ Vídeos corrigidos 08/12 (localização apagada; documentos seguem como estão, com aviso na política) | **Vídeos e documentos sobem como estão**, com os dados escondidos dentro do arquivo (o vídeo do iPhone costuma levar a **localização** de onde foi gravado; documentos levam o nome do autor). | `apps/web/src/lib/upload.ts:160-175` (`uploadFile`) | Um vídeo num post público pode revelar onde a pessoa mora. | Limpar esses dados no servidor depois do envio, ou avisar na hora de enviar vídeo. |
| P2 | Melhoria | Notificações no celular mostram o conteúdo na **tela bloqueada** (título de tarefa atrasada, nome de quem curtiu). | `notifications.service.ts:394`, `:478`, `:492` | Quem pega o celular vê títulos pessoais ("Marcar terapia"). | Opção em Avisos: "Esconder o texto na tela bloqueada". |

---

## 2. Consentimentos, termos e política de privacidade

| # | Nível | Achado | Onde | Risco | Correção sugerida |
|---|---|---|---|---|---|
| C1 | 🟡 **Rascunho feito 03/12** (era Crítico; falta o e-mail de contato e a revisão do advogado) | **Não há política de privacidade de verdade.** Os termos (provisórios) têm 4 parágrafos sobre privacidade, mas faltam o que a LGPD pede: quem é o responsável e o **contato do encarregado** (a pessoa que responde sobre dados), para que serve cada dado e a base legal, **lista dos terceiros** (seção 6), por quanto tempo guarda, backups, como pedir seus direitos, e que alguns dados podem ser **sensíveis**. Também diz "apaga a sua conta e o que você criou", sem citar backups. | `apps/web/src/app/termos/page.tsx:9-66` | Abrir para o público sem política completa expõe o app a reclamação na ANPD e é motivo de recusa nas lojas. | Separar em **Termos de uso** e **Política de privacidade**, revisados por advogado. Posso preparar um rascunho com os dados técnicos já levantados aqui. |
| C2 | ✅ **Corrigido 03/12** (era Crítico) | **O login com Google não registra o aceite dos termos.** Só o cadastro com senha grava `termsAcceptedAt`. Também não se guarda **qual versão** dos termos foi aceita. | `apps/api/src/auth/auth.service.ts:91` (cria a conta sem `termsAcceptedAt`); `:104` (só no cadastro com senha) | Não dá para provar que a pessoa aceitou; quando os termos mudarem, não se sabe quem aceitou o quê. | Na primeira entrada (qualquer forma de login), mostrar o aceite e gravar data **e versão**. Quando a versão mudar, pedir de novo. |
| C3 | ✅ **Corrigido 03/12** (era Crítico; falta a resposta da Eduzz para a linha "por quanto tempo") | **"Me analise" manda dados íntimos para uma IA externa sem consentimento específico.** O necrológio (até 8.000 letras), a Roda, a Pirâmide, os sonhos e as tarefas vão para o Agents for Life (Eduzz). O necrológio facilmente contém **dados sensíveis** (saúde, religião, vida amorosa). Hoje há só uma frase pequena sob o botão, que **só aparece no modo real** (`afl`), e nada fica registrado. A anonimização troca o nome da pessoa, e-mails, telefones, CPFs e links, mas **não os nomes de outras pessoas** (cônjuge, filhos), que vão como estão. | `apps/web/src/app/(app)/analise/page.tsx:270`; `apps/api/src/analysis/analysis-input.ts:75-77`; `analysis/anonymize.ts:1-5` | Dado sensível exige consentimento **específico e destacado** (LGPD art. 11); terceiros citados no texto não consentiram. | Na primeira análise, uma folha clara: o que vai, para quem, que o nome é trocado, que nomes de outras pessoas não são, e se o Agents for Life guarda ou usa para treinar. Botão "Concordo", gravado com data; dá para retirar depois em Configurações. |
| C4 | Importante | **Contrato com o Agents for Life (Eduzz).** O código não diz por quanto tempo o AFL guarda as mensagens, se usa para treinar, nem em que país processa. | `apps/api/src/analysis/afl-provider.ts:60-112` | Sem isso não dá para escrever a política nem responder um titular. | **Pergunta para você**: confirmar com a Eduzz retenção, uso para treino e país; idealmente um termo de operador. |
| C5 | Importante · ✅ Corrigido 08/12 (aviso no formulário) | **Melhorias e problemas**: a entrevista também vai para o AFL; o app guarda sozinho o contexto (tela, aparelho, navegador, versão); os prints podem mostrar dados de **outras pessoas** (um post de amigo, por exemplo). Nada disso é avisado na tela. | `apps/api/src/feedback/afl-interviewer.ts:45-70`; `apps/web/src/app/(app)/melhorias/page.tsx:159-170` | Coleta sem aviso; dados de terceiros nos prints. | Uma linha na tela: "Uma IA vai te fazer perguntas. Guardamos o tipo de aparelho e a tela. Antes de anexar print, esconda dados de outras pessoas." |
| C6 | ✅ **Corrigido 03/12** (18 anos) | **Idade mínima.** O cadastro não pergunta idade. Para menores, a LGPD exige consentimento dos pais (art. 14). | `apps/api/src/auth/auth.controller.ts:24` | Com cadastro aberto, um adolescente pode entrar e publicar. | Caixa "Tenho 18 anos ou mais" no aceite dos termos (ou data de nascimento), e dizer a idade mínima nos termos. |
| C7 | Melhoria | **Cookies**: o app usa só cookies **necessários** (sessão, proteção do login com Google, tema). Não há rastreamento nem propaganda, então **não precisa de banner de cookies**. | `session.service.ts:8`, `google-auth.guard.ts:8`, `components/providers.tsx:62` | — | Só citar esses 3 cookies na política. |

---

## 3. Direitos do titular (ver, corrigir, levar e apagar os dados)

O que **já existe**: corrigir nome, @, bio e foto no perfil; **Excluir minha conta**, que pede
"DELETAR" e apaga em cascata praticamente tudo no banco (exercícios, backlog, posts, stories,
comentários, curtidas, análises, notificações, pedidos de melhoria) **e os arquivos no storage**
(`apps/api/src/users/users.module.ts:126-135`).

| # | Nível | Achado | Onde | Risco | Correção sugerida |
|---|---|---|---|---|---|
| D1 | Importante · ✅ Feito 08/12 (planilha Excel no Perfil) | **Não há como baixar "todos os meus dados".** Só existe a planilha do backlog. Necrológio, Roda, Pirâmide, sonhos, análises, posts e fotos ficam de fora. | `apps/api/src/backlog/backlog-io.service.ts` (só tarefas) | A LGPD garante acesso e portabilidade (art. 18); hoje seria um trabalho manual. | Botão "Baixar meus dados" (arquivo com tudo). **Atenção:** a outra sessão está planejando a "exportação seletiva" do trial; isto deveria entrar lá, para não fazer duas vezes. |
| D2 | Importante · ✅ Feito 08/12 (lista e nova tentativa toda noite; aviso aos admins) | **Falhas ao apagar arquivos são ignoradas em silêncio.** Se o storage falhar no meio, a conta some e as fotos ficam lá, sem dono e sem ninguém saber. | `apps/api/src/users/users.module.ts:129` (`.catch(() => undefined)`) | Fotos e vídeos ficam guardados depois da exclusão. | Registrar o que falhou e tentar de novo na tarefa diária. |
| D3 | Importante | **Backups.** O Supabase (e o RDS do Labzz, se voltar) guardam cópias por cerca de 7 dias; os dados apagados ficam nelas até vencerem. | `docs/deploy.md:17` | Normal, mas precisa estar escrito. | Citar na política: "cópias de segurança são apagadas em até X dias". |
| D4 | Importante | **Trial e "histórico de e-mails" (aviso para a outra sessão).** Hoje, excluir a conta **apaga os convites e códigos do e-mail**, de propósito (decisão de 06/11/2026). Guardar o e-mail para impedir trial infinito vai contra isso e precisa de uma justificativa (prevenção a fraude) **escrita na política**. | `apps/api/src/users/users.module.ts:131-132` | Guardar e-mail de quem pediu exclusão sem avisar. | Guardar só um **resumo embaralhado** do e-mail (não o e-mail em si), com prazo, e dizer isso na política. |
| D5 | Melhoria | **Sobras pequenas depois da exclusão:** códigos de e-mail de cadastros que nunca foram concluídos ficam para sempre (levam nome e o resumo da senha); notificações de outras pessoas com o nome de quem saiu ficam até 90 dias. | `apps/api/src/auth/email-code.service.ts:59`; `notifications.service.ts:57` | Pouco dado, mas sem prazo. | Apagar códigos vencidos na tarefa diária. |
| D6 | Melhoria | **Não dá para apagar uma análise ou o histórico da Roda** sem excluir a conta inteira. | `apps/api/src/analysis/analysis.module.ts:24-32` (sem rota de excluir) | A pessoa pode querer apagar uma análise que achou invasiva. | Botão "Apagar esta análise" e "Apagar histórico da Roda". |
| D7 | Melhoria | Excluir a conta também **apaga as trilhas publicadas** pela pessoa (some da loja). Isso está certo pela LGPD, mas é bom você saber. | `apps/api/prisma/schema.prisma:791` | — | Só confirmar se é o que você quer. |

---

## 4. Dados íntimos (necrológio, Roda da Vida, Pirâmide, sonhos)

Conferido e **ok**:
- Ficam no banco (Supabase, São Paulo) e **só a própria pessoa lê** pela API: toda rota filtra pelo dono; nem administrador tem tela para ler.
- **Nada vai para o feed sem a pessoa confirmar**: o único lugar que cria post é o formulário (`apps/api/src/feed/feed.service.ts:178`); stories idem.
- O servidor **não escreve** necrológio, análises nem respostas da IA no log.
- O necrológio é limpo no servidor antes de salvar (sem scripts).

| # | Nível | Achado | Onde | Risco | Correção sugerida |
|---|---|---|---|---|---|
| S1 | Melhoria | **Mini-perfil de qualquer pessoa** mostra XP, bio, "membro desde" e as **áreas da vida mais usadas** (vindas das conquistas do backlog privado), até para quem foi **bloqueado**. | `apps/api/src/social/profile.service.ts:33-40`, `:84-90` | Um estranho deduz em que áreas a pessoa está trabalhando. | Esconder tudo de quem está bloqueado; decidir se estranhos veem XP e áreas. |
| S2 | Melhoria | **Quem tem acesso ao painel do Supabase e da Vercel lê tudo** (o banco não é cifrado campo a campo). | — | Uma senha vazada dá acesso a tudo. | Verificação em duas etapas (2FA) nas contas Supabase, Vercel e Google; acesso só para quem precisa. |

---

## 5. Segurança

| # | Nível | Achado | Onde | Risco | Correção sugerida |
|---|---|---|---|---|---|
| T1 | ✅ **Corrigido 03/12** (era Crítico) | **Os códigos de 6 números ficam escritos no log do servidor.** O assunto do e-mail leva o código ("123456 · Seu código para criar uma senha nova") e o servidor anota o assunto e o destinatário a cada envio. | `apps/api/src/mail/mail.service.ts:39` e `:49`; `apps/api/src/auth/email-code.service.ts:65` | Quem lê os logs da Vercel pede "Esqueci minha senha" para qualquer conta (inclusive admin), copia o código do log e entra no lugar da pessoa. | Anotar só o tipo ("código de senha") e esconder parte do e-mail. Correção de 2 linhas. |
| T2 | ✅ **Corrigido 03/12** (era Importante) | **Endereço de notificação aceita qualquer URL.** A API manda um pedido do servidor para o endereço que o aparelho informou, sem conferir se é um serviço de push de verdade. Também troca o dono de um aparelho já cadastrado. | `apps/api/src/notifications/notifications.module.ts:14`; `notifications.service.ts:212-216` | Alguém logado faz o servidor "bater" em endereços internos (ataque chamado SSRF). | Aceitar só `https` dos serviços conhecidos (Google, Apple, Mozilla, Microsoft); não trocar o dono de um aparelho. |
| T3 | ✅ **Corrigido 03/12** (era Importante) | **Prêmios podem ser pagos em dobro** se a pessoa apertar várias vezes ao mesmo tempo (ex.: "Concluir minha jornada" = +1.000 círculos; pesquisas = +50). O app confere "já ganhou?" e depois grava, sem trava no banco. | `apps/api/src/xp/xp.service.ts:47-52`, `:74-80`; `apps/api/src/journey/journey.module.ts:126-136` | Com um script, alguém ganha círculos infinitos e compra trilhas pagas. | Feito sem mudar o banco: cada prêmio "trava" a conta da pessoa até terminar, e o segundo pedido já vê o primeiro (`XpService.lockUser`). |
| T4 | Importante · ✅ Corrigido 08/12 (só pelo @ID; 1 e-mail por semana) | **Amizade por e-mail** revela se um e-mail tem conta e manda um e-mail ao outro a cada pedido, sem limite. | `apps/api/src/social/friends.service.ts:78-79`, `:100-102` | Descobrir quem usa o app; encher a caixa de alguém. | Aceitar só o @ID e limitar pedidos por dia. |
| T5 | Importante | **Sair ou trocar a senha não derruba sessões antigas** (o "crachá" vale 30 dias). Já estava na revisão de 28/10 como baixo; com cadastro aberto e trial, sobe. | `apps/api/src/auth/session.service.ts:37-41` | Um crachá copiado continua valendo depois de trocar a senha. | Número de versão da sessão na conta; trocar a senha muda o número. |
| T6 | Melhoria | **Envio de arquivo sem limite de tamanho no storage** (já estava na revisão anterior), e a mesma URL de envio pode ser usada de novo por 5 minutos. | `apps/api/src/storage/storage.service.ts:79-81`; `uploads/uploads.service.ts:93` | Alguém sobe arquivos enormes e gasta o espaço pago. | URL de envio com limite de tamanho embutido. |
| T7 | Melhoria | **Site sem CSP** (regra que diz ao navegador de onde pode carregar programas). Já estava na revisão anterior. | `apps/web/next.config.ts:34-45` | Camada extra contra código injetado. | Adicionar o cabeçalho. |
| T8 | Melhoria | A rota pública de "saúde" do servidor mostra a **mensagem de erro interna** (pode citar endereço do banco ou do storage). | `apps/api/src/health/health.controller.ts:69` | Dá pistas a quem quer atacar. | Mostrar só "ok / com problema". |
| T9 | Melhoria | **Mensagens que revelam se um e-mail tem conta** ("Já existe uma conta", "Essa conta entra com o Google") e limite de senha só por e-mail (não por aparelho/rede). | `apps/api/src/auth/auth.service.ts:101`, `:129`, `:125` | Com cadastro aberto, fica mais fácil testar senhas em muitas contas. | Mensagens genéricas e limite também por endereço de rede. |
| T10 | Melhoria | **"Pedidos parecidos"** em Melhorias mostram 200 letras do texto de outras pessoas, **sem anonimizar**. | `apps/api/src/feedback/feedback.module.ts:419` | Um pedido com nome ou telefone aparece para outros. | Mostrar só título e situação, ou passar pela anonimização. |
| T11 | Melhoria | **IA sem limite por pessoa**: cada resposta na entrevista chama a IA; vários "Me analise" ao mesmo tempo passam pelo limite mensal. | `feedback.module.ts:147-151`; `analysis/analysis.service.ts:128-130` | Custo com a IA. | Limite por pessoa e reservar a vaga do mês antes de chamar a IA. |
| T12 | Melhoria · ✅ Feito 08/12 (só o dono exclui; coroa passa ao mais antigo) | **Qualquer gestor pode apagar o grupo inteiro**, não só quem criou. | `apps/api/src/social/groups.service.ts:184-187` | Um gestor apaga o grupo de outra pessoa. | Confirmar se é isso que você quer. |

Conferido e **ok**: nenhuma rota aberta sem motivo (login, convite, saúde e a tarefa diária, esta protegida por senha própria); login de teste não existe em produção; cada rota com id confere o dono ou a visibilidade (backlog, exercícios, análises, posts, stories, "Visto por", grupos privados, fórum, trilhas pendentes); outras pessoas só veem nome, @ e foto (nunca e-mail); ninguém consegue mudar o próprio cargo; nada de SQL montado à mão; cookie de sessão protegido (httpOnly, SameSite, só https); arquivos num storage privado com links temporários (1 hora para ver, 5 minutos para enviar); códigos com 5 tentativas, 1 minuto entre envios e 10 por dia.

---

## 6. Terceiros que recebem dados

Nenhum deles está **nomeado** para a pessoa hoje (os termos falam só em "serviços de terceiros").

| Serviço | O que recebe | Onde | Situação |
|---|---|---|---|
| **Vercel** | Todo o tráfego do site e da API; logs (incluindo, hoje, os códigos — ver T1) | API em São Paulo (`apps/api/vercel.json:7`); site na rede da Vercel | Citar na política. |
| **Supabase** | Banco de dados e todos os arquivos | São Paulo (`docs/deploy.md:93`) | Citar; dados ficam no Brasil. ✅ |
| **Google** | Login com Google; e-mails saem pelo **Gmail pessoal do dono** (a pasta "Enviados" guarda cópia de todos os códigos e endereços) | — | Importante: trocar por um serviço de e-mail do app (domínio próprio) antes de abrir o cadastro. |
| **Serviços de push** (Google, Apple, Mozilla, Microsoft) | Notificações; o conteúdo vai **cifrado** (eles não leem), só sabem que houve um aviso | — | Citar. ✅ |
| **Agents for Life (Eduzz)** | Me analise e entrevista de Melhorias, anonimizados (ver C3, C4, C5) | Desconhecido | Confirmar contrato e país. |
| **Google Agenda** | Título e data da tarefa, só quando a pessoa toca em "adicionar à agenda" | `apps/web/src/lib/calendar.ts:17` | Iniciativa da própria pessoa; ok. |

Fontes, ícones e imagens são servidos pelo próprio app: **não há** Google Analytics, pixel de
propaganda nem rastreadores. ✅

---

## Lista priorizada do que fazer

**Antes de abrir o cadastro (Críticos e os Importantes mais baratos):**
1. ✅ **T1** — códigos fora do log (feito em 03/12, teste em `apps/api/test/lgpd.spec.ts`).
2. 🟡 **C1** — rascunho em `/privacidade` feito em 03/12; falta o e-mail de contato (`PRIVACY_CONTACT`) e a revisão do advogado. Era: política de privacidade completa + termos separados (eu faço o rascunho; ideal passar por advogado) e nomear um **contato do encarregado** (e-mail de privacidade).
3. ✅ **C2 + C6** (feito em 03/12) — aceite dos termos com versão e "tenho 18 anos ou mais" em qualquer forma de login.
4. ✅ **C3** (feito em 03/12; C4 aguarda a Eduzz) — consentimento do "Me analise" registrado e confirmação com a Eduzz sobre o que o AFL guarda.
5. ✅ **T2** e **T3** — endereço de push e prêmios em dobro (feitos em 03/12).
6. ⏸️ **Gmail pessoal**: fica por enquanto (decisão do dono de 03/12, até o domínio próprio).

**Logo depois:**
7. ✅ **D1** "Baixar meus dados" e ✅ **D2** arquivos que falham ao apagar (feitos em 08/12), **D3/D4** backups e e-mails guardados do trial, escritos na política.
8. ✅ **P1** (vídeos), ✅ **C5** e ✅ **T4** feitos em 08/12. **T5** fica de fora: o login por senha vai acabar (decisão do dono de 08/12).

**Quando der:** D5, D6, S1, S2, P2, T6 a T12, e os textos de permissão para a versão das lojas.

---

## O que preciso que você decida

1. **Quais itens posso começar a corrigir?** Sugiro aprovar primeiro o pacote "antes de abrir o cadastro" (itens 1 a 6).
2. **Política de privacidade:** quer que eu escreva o rascunho? Quem será o **contato de privacidade** (nome/e-mail) e o **responsável** (você, uma empresa, a Eduzz)?
3. **Agents for Life:** você consegue confirmar com a Eduzz se guardam as mensagens, por quanto tempo, se usam para treinar e em que país?
4. **Idade mínima:** 18 anos?
5. **Perfil de estranhos (S1):** pode mostrar XP e áreas para quem não é amigo?
6. **Grupos (T12):** só o criador pode apagar o grupo, ou qualquer gestor?
