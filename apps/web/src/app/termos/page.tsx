import { MIN_AGE } from '@circle/shared';
import { LegalPage, type LegalSection } from '@/components/legal-page';

export const metadata = { title: 'Termos de uso · Circle of Life' };

/**
 * Termos de uso. TEXTO PROVISÓRIO, escrito para o beta: o dono ainda vai revisar (e, se
 * precisar, passar por um advogado). Como os dados são tratados está em /privacidade.
 * Mudou algo importante? Troque TERMS_VERSION em packages/shared/src/legal.ts.
 */
const SECTIONS: LegalSection[] = [
  [
    'O que é o Circle of Life',
    [
      'O Circle of Life é um app para aplicar o método Sprint da Vida: refletir sobre a vida que você quer, planejar em iniciativas, épicos e tarefas, e executar em sprints.',
      'Esta é uma versão de testes (beta). Algumas funções podem mudar, ter falhas ou sair do ar por um tempo.',
    ],
  ],
  [
    'Sua conta',
    [
      `O app é para pessoas com ${MIN_AGE} anos ou mais. Ao aceitar estes termos, você declara ter essa idade.`,
      'Nesta fase, só entra quem recebeu um convite. Você é responsável por manter a sua senha em segredo e pelo que for feito com a sua conta.',
      'Use um e-mail que seja seu: é por ele que mandamos o código de confirmação e o código para criar uma senha nova.',
    ],
  ],
  [
    'O que você publica',
    [
      'O que você escreve nos exercícios (necrológio, roda da vida, pirâmide, sonhos) e no backlog é só seu. Ninguém mais vê.',
      'Posts, stories, comentários, trilhas e mensagens nos grupos são vistos por outras pessoas, de acordo com a visibilidade que você escolher. Nada vai para o feed sem você confirmar.',
      'Não publique conteúdo ilegal, ofensivo, pornográfico, de apostas ou que não seja seu, nem fotos ou dados de outras pessoas sem a permissão delas. Podemos remover conteúdo e suspender contas que desrespeitem essas regras. Trilhas da loja passam por aprovação antes de aparecer para todos.',
    ],
  ],
  [
    'Análise com inteligência artificial',
    [
      'O "Me analise" usa uma inteligência artificial de fora. Ela só recebe os seus dados depois do seu "Concordo", e as respostas dela são sugestões para reflexão, não conselho profissional (médico, psicológico ou financeiro).',
    ],
  ],
  [
    'XP e círculos',
    [
      'O XP é uma pontuação para acompanhar a sua evolução. Os círculos são a moeda do app, usadas para trocar por trilhas e funcionalidades. Nenhum dos dois tem valor em dinheiro e as regras podem mudar durante o beta.',
    ],
  ],
  [
    'Seus dados',
    [
      'Como guardamos, usamos e protegemos os seus dados, e como pedir os seus direitos, está na política de privacidade. Em Perfil, "Excluir minha conta" apaga a sua conta e o que você criou.',
    ],
  ],
  ['Mudanças nestes termos', ['Quando estes termos mudarem de forma importante, o app mostra o texto novo e pede o seu aceite de novo.']],
];

export default function TermsPage() {
  return <LegalPage title="Termos de uso" sections={SECTIONS} other={{ href: '/privacidade', label: 'Política de privacidade' }} />;
}
