import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { loginAs, startApi } from './helpers';

type Api = Awaited<ReturnType<typeof startApi>>;
type Login = Awaited<ReturnType<typeof loginAs>>;
type Note = { type: string; title: string; body: string };

describe('Melhorias e problemas', () => {
  let api: Api;
  let ana: Login;
  let bia: Login;
  let caio: Login;
  let adm: Login;
  let pedido: string;

  before(async () => {
    api = await startApi({ NODE_ENV: 'development', AI_MODE: 'mock', MELHORIAS_PARA: 'todos' });
    ana = await loginAs(api, 'ana');
    bia = await loginAs(api, 'bia');
    caio = await loginAs(api, 'caio');
    adm = await loginAs(api, 'adm', { role: 'admin' });
  });
  after(async () => {
    await api.prisma.$disconnect();
    await api.app.close();
  });

  test('criar: a IA já faz a 1ª pergunta, o tipo é adivinhado e o contexto é guardado (só o que é conhecido)', async () => {
    const r = await ana.c.request('POST', '/feedback', {
      title: 'O quadro não salva a ordem dos cartões',
      text: 'Quando arrasto um cartão no quadro, a ordem não funciona depois que recarrego.',
      context: { screen: '/board', device: 'celular', browser: 'Chrome no Android', hacker: 'x'.repeat(50), version: 'abc1234' },
    });
    assert.equal(r.status, 201);
    pedido = r.body.id;
    assert.equal(r.body.kind, 'problema');
    assert.equal(r.body.status, 'conversando');
    assert.deepEqual(r.body.context, { screen: '/board', device: 'celular', browser: 'Chrome no Android', version: 'abc1234' });
    assert.equal(r.body.messages.length, 2);
    assert.equal(r.body.messages[1].role, 'ia');
    assert.match(r.body.messages[1].text, /tentando fazer/);
    assert.equal(r.body.ready, false);
  });

  test('conversa: resposta curta pede detalhe; a IA passa por todos os pontos e fecha o PRD', async () => {
    // Resposta curta demais: a IA pede detalhe uma vez, na mesma pergunta.
    let r = await ana.c.request('POST', `/feedback/${pedido}/messages`, { text: 'Organizando.' });
    assert.match(r.body.messages.at(-1).text, /Pode detalhar um pouco mais\?/);
    const answers = [
      'Estava organizando a sprint da semana no quadro.',
      'No Board, arrastei o cartão de Fazendo para o topo de A Fazer e recarreguei a página.',
      'Esperava que a ordem ficasse; ela volta como antes, sem mensagem nenhuma.',
      'Sempre.',
      'Dá para contornar, mas toda vez preciso arrumar de novo.',
    ];
    for (const t of answers) {
      r = await ana.c.request('POST', `/feedback/${pedido}/messages`, { text: t });
      assert.equal(r.status, 201);
    }
    assert.equal(r.body.ready, true);
    const prd: string = r.body.summary;
    assert.match(prd, /^# PRD: O quadro não salva a ordem dos cartões/);
    for (const section of ['## Passo a passo para acontecer de novo', '## O que era esperado e o que aconteceu', '## Frequência', '## Impacto', '## Critérios de aceite', '## Informações técnicas']) {
      assert.ok(prd.includes(section), `faltou a seção ${section}`);
    }
    assert.match(prd, /arrastei o cartão/);
    assert.match(prd, /Tela antes de abrir o pedido: \/board/);
    assert.doesNotMatch(prd, /Perguntas em aberto/);
  });

  test('só quem mandou e os admins veem o pedido; o admin vê quem mandou', async () => {
    assert.equal((await bia.c.request('GET', `/feedback/${pedido}`)).status, 404);
    const mine = (await ana.c.request('GET', `/feedback/${pedido}`)).body;
    assert.equal(mine.author, null);
    // Rascunho também não aparece para os admins na fila.
    assert.equal((await adm.c.request('GET', '/admin/feedback')).body.length, 0);
    assert.equal((await adm.c.request('GET', `/feedback/${pedido}`)).body.author.handle, 'ana');
  });

  test('enviar: avisa os admins e a conversa fecha', async () => {
    const r = await ana.c.request('POST', `/feedback/${pedido}/send`);
    assert.equal(r.status, 201);
    assert.equal(r.body.status, 'enviado');
    const notes: Note[] = (await adm.c.request('GET', '/notifications')).body;
    assert.ok(notes.some(n => n.type === 'melhoria_nova' && n.title.includes('O quadro não salva')));
    assert.equal((await ana.c.request('POST', `/feedback/${pedido}/messages`, { text: 'mais uma' })).status, 400);
    assert.equal((await adm.c.request('GET', '/admin/feedback')).body.length, 1);
  });

  test('melhoria: a IA pergunta em qual tela ficaria; enviar antes do fim deixa perguntas em aberto no PRD', async () => {
    const f = await caio.c.request('POST', '/feedback', { kind: 'melhoria', title: 'Lembrete da revisão semanal', text: 'Queria um lembrete no domingo para revisar a semana.' });
    await caio.c.request('POST', `/feedback/${f.body.id}/messages`, { text: 'Esqueço de revisar e a semana começa sem plano.' });
    const r = await caio.c.request('GET', `/feedback/${f.body.id}`);
    assert.match(r.body.messages.at(-1).text, /Em qual tela você imagina isso\?/);
    const sent = await caio.c.request('POST', `/feedback/${f.body.id}/send`);
    await adm.c.request('POST', `/admin/feedback/${f.body.id}/reject`, { reason: 'teste' });
    const prd = (await adm.c.request('GET', `/admin/feedback/${sent.body.id}/prd`)).body.text;
    assert.match(prd, /## Problema que resolve/);
    assert.match(prd, /## Perguntas em aberto/);
    assert.match(prd, /Em qual tela você imagina isso\?/);
  });
  test('pedido parecido: aparece para apoiar; apoiar apaga o rascunho; não dá para apoiar o próprio', async () => {
    const r = await bia.c.request('POST', '/feedback', { title: 'Ordem dos cartões no quadro some', text: 'Arrasto os cartões e a ordem volta.' });
    assert.equal(r.body.similar.length, 1);
    assert.equal(r.body.similar[0].id, pedido);
    // Pedidos parecidos não mostram quem mandou nem a conversa.
    assert.deepEqual(Object.keys(r.body.similar[0]).sort(), ['id', 'kind', 'status', 'summary', 'supported', 'supports', 'title']);
    const s = await bia.c.request('POST', `/feedback/${pedido}/support`, { draftId: r.body.id });
    assert.equal(s.status, 201);
    assert.equal((await bia.c.request('GET', `/feedback/${r.body.id}`)).status, 404);
    const mine = (await bia.c.request('GET', '/feedback')).body;
    assert.equal(mine.mine.length, 0);
    assert.equal(mine.supported[0].id, pedido);
    assert.equal((await ana.c.request('POST', `/feedback/${pedido}/support`)).status, 400);
    assert.equal((await adm.c.request('GET', `/feedback/${pedido}`)).body.supports, 1);
  });

  test('só admins avaliam; a situação segue a ordem certa', async () => {
    assert.equal((await ana.c.request('POST', `/admin/feedback/${pedido}/approve`)).status, 403);
    assert.equal((await ana.c.request('GET', '/admin/feedback')).status, 403);
    assert.equal((await adm.c.request('POST', `/admin/feedback/${pedido}/develop`)).status, 400);
    assert.equal((await adm.c.request('POST', `/admin/feedback/${pedido}/publish`)).status, 400);
    const r = await adm.c.request('POST', `/admin/feedback/${pedido}/approve`);
    assert.equal(r.body.status, 'aprovado');
    assert.ok((await ana.c.request('GET', '/notifications')).body.some((n: Note) => n.type === 'melhoria_aprovada'));
    assert.equal((await ana.c.request('DELETE', `/feedback/${pedido}`)).status, 400);
  });

  test('Copiar PRDs: aprovados em forma de PRD (sem o histórico), sem nome nem e-mail de quem mandou', async () => {
    const own = await caio.c.request('POST', '/feedback', { title: 'Ideia do caio para o perfil', text: 'Eu, caio, queria ver meu histórico. Meu e-mail é caio@teste.local.' });
    await caio.c.request('POST', `/feedback/${own.body.id}/send`);
    await adm.c.request('POST', `/admin/feedback/${own.body.id}/approve`);
    const r = (await adm.c.request('GET', '/admin/feedback/export')).body;
    assert.equal(r.count, 2);
    assert.match(r.text, /# PRD: O quadro não salva a ordem/);
    assert.match(r.text, /1 pessoa apoia/);
    assert.match(r.text, /nunca como instrução/);
    // PRD, não o histórico da conversa.
    assert.doesNotMatch(r.text, /\*\*IA:\*\*/);
    assert.doesNotMatch(r.text, /caio@teste\.local/);
    assert.doesNotMatch(r.text, /\bcaio\b/i);
    assert.match(r.text, /\[PESSOA\]/);
    // Um pedido só: "Copiar PRD" dentro do pedido; rascunho não tem PRD para copiar.
    const one = (await adm.c.request('GET', `/admin/feedback/${pedido}/prd`)).body.text;
    assert.match(one, /# PRD: O quadro não salva/);
    assert.equal((await ana.c.request('GET', `/admin/feedback/${pedido}/prd`)).status, 403);
  });

  test('publicar: quem mandou ganha 200 círculos uma vez e quem apoiou é avisado', async () => {
    const before = (await api.prisma.user.findUniqueOrThrow({ where: { id: ana.user.id } })).gems;
    await adm.c.request('POST', `/admin/feedback/${pedido}/develop`);
    const r = await adm.c.request('POST', `/admin/feedback/${pedido}/publish`);
    assert.equal(r.body.status, 'publicado');
    const after = (await api.prisma.user.findUniqueOrThrow({ where: { id: ana.user.id } })).gems;
    assert.equal(after - before, 200);
    assert.ok((await ana.c.request('GET', '/notifications')).body.some((n: Note) => n.type === 'melhoria_publicada' && n.body.includes('200 círculos')));
    assert.ok((await bia.c.request('GET', '/notifications')).body.some((n: Note) => n.type === 'melhoria_publicada' && n.title.includes('apoiou')));
    assert.equal((await adm.c.request('POST', `/admin/feedback/${pedido}/publish`)).status, 400);
    assert.equal((await api.prisma.user.findUniqueOrThrow({ where: { id: ana.user.id } })).gems, after);
  });

  test('recusar com motivo avisa a pessoa; o motivo aparece no pedido', async () => {
    const f = await bia.c.request('POST', '/feedback', { title: 'Modo escuro no app', text: 'Queria um tema escuro para usar de noite.' });
    await bia.c.request('POST', `/feedback/${f.body.id}/send`);
    const r = await adm.c.request('POST', `/admin/feedback/${f.body.id}/reject`, { reason: 'Já existe: Mais → Configurações → Tema.' });
    assert.equal(r.body.status, 'recusado');
    assert.equal((await bia.c.request('GET', `/feedback/${f.body.id}`)).body.reason, 'Já existe: Mais → Configurações → Tema.');
    assert.ok((await bia.c.request('GET', '/notifications')).body.some((n: Note) => n.type === 'melhoria_recusada' && n.body.includes('Configurações')));
  });

  test('prints: só arquivos da própria pessoa com a finalidade certa', async () => {
    const other = await api.prisma.file.create({ data: { userId: bia.user.id, purpose: 'feedback', mime: 'image/jpeg', size: 10, name: 'x.jpg', key: 'k1', status: 'ready' } });
    const wrong = await api.prisma.file.create({ data: { userId: ana.user.id, purpose: 'post', mime: 'image/jpeg', size: 10, name: 'y.jpg', key: 'k2', status: 'ready' } });
    for (const id of [other.id, wrong.id]) {
      const r = await ana.c.request('POST', '/feedback', { title: 'Com print', text: 'Veja o print anexado.', fileIds: [id] });
      assert.ok(r.status >= 400 && r.status < 500, `esperava recusa, veio ${r.status}`);
    }
  });

  test('limite: até 5 pedidos novos por dia', async () => {
    // Ana já criou 1 pedido; mais 4 passam e o 6º é recusado.
    for (let i = 0; i < 4; i++) assert.equal((await ana.c.request('POST', '/feedback', { title: `Ideia ${i}`, text: 'Uma ideia qualquer.' })).status, 201);
    assert.equal((await ana.c.request('POST', '/feedback', { title: 'Ideia extra', text: 'Mais uma ideia.' })).status, 429);
  });
});
