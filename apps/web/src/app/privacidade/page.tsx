import { DATA_CONTROLLER, MIN_AGE, PRIVACY_CONTACT } from '@circle/shared';
import { LegalPage, type LegalSection } from '@/components/legal-page';

export const metadata = { title: 'Política de privacidade · Circle of Life' };

const contact = PRIVACY_CONTACT ? `pelo e-mail ${PRIVACY_CONTACT}` : 'pelos canais de atendimento do Circle of Life (o mesmo contato por onde você recebeu o convite para o app)';

/**
 * Política de privacidade (LGPD). RASCUNHO escrito a partir do código (varredura de
 * 03/12/2026, docs/lgpd-varredura.md): o dono ainda vai revisar, de preferência com um
 * advogado. Mudou algo importante? Troque TERMS_VERSION em packages/shared/src/legal.ts.
 */
const SECTIONS: LegalSection[] = [
  [
    'Quem cuida dos seus dados',
    [
      `O Circle of Life é mantido pela ${DATA_CONTROLLER}, que decide como os seus dados são usados (na LGPD, o "controlador").`,
      `Para qualquer pedido ou dúvida sobre os seus dados, fale ${contact}.`,
    ],
  ],
  [
    'Quais dados guardamos',
    [
      [
        'Sua conta: nome, e-mail, foto (se você colocar), @ID, bio e fuso horário. Você entra com o Google ou a Microsoft: não guardamos a senha dessas contas.',
        'O que você cria no app: exercícios de reflexão, planejamento (iniciativas, épicos, tarefas e sprints), análises, publicações (posts, stories, comentários e curtidas), grupos, trilhas e pedidos de melhoria.',
        'Como você usa o app: os dias em que abriu o app (para a ofensiva), XP, círculos, notificações e, se você ligar as notificações no celular, um endereço do aparelho para mandá-las.',
        'Tentativas de entrar que deram errado: a forma de login, o motivo e o e-mail usado, para entender e corrigir problemas de acesso.',
        'Em "Melhorias e problemas": a tela em que você estava, o tipo de aparelho, o navegador e a versão do app, para entender o problema.',
      ],
      'Parte do que você registra nos exercícios de reflexão pode ser considerada dado sensível pela LGPD. Esses dados recebem proteção reforçada e só você tem acesso a eles.',
    ],
  ],
  [
    'Para que usamos',
    [
      [
        'Para o app funcionar: guardar o que você cria, mostrar o seu quadro, contar XP e círculos, mandar avisos e e-mails de convite.',
        'Com o seu consentimento: mandar os seus dados para a inteligência artificial no "Me analise" e mandar notificações no celular. Você pode retirar quando quiser.',
        'Para proteger você e o app: evitar abusos, tentativas de invasão e contas falsas.',
        'Para melhorar o app: entender pedidos de melhoria e problemas.',
      ],
      'Não vendemos os seus dados e não os usamos para propaganda.',
    ],
  ],
  [
    'Quem vê o quê',
    [
      [
        'Exercícios de reflexão, backlog, sprints e análises: só você.',
        'Posts e stories: quem a visibilidade que você escolher liberar (todo mundo, amigos ou só você), mais os membros dos grupos escolhidos. Nada vai para o feed sem você confirmar.',
        'Perfil: outras pessoas do app veem o seu nome, @ID, foto, bio e XP. O seu e-mail não aparece para ninguém.',
        'Administradores: veem os pedidos de melhoria e as trilhas enviadas para a loja. Não há tela para eles lerem os seus exercícios.',
      ],
    ],
  ],
  [
    'Serviços de fora que recebem dados',
    [
      'Para funcionar, o app usa empresas que tratam dados a nosso pedido:',
      [
        'Vercel: hospeda o site e o servidor do app (o servidor fica em São Paulo).',
        'Supabase: guarda o banco de dados e os arquivos (fotos, vídeos, anexos), em São Paulo.',
        'Google: login com Google e envio dos e-mails do app.',
        'Microsoft: login com Microsoft.',
        'Serviços de notificação dos navegadores (Google, Apple, Mozilla, Microsoft): entregam os avisos no celular. O conteúdo vai cifrado: eles não conseguem ler.',
        'Agents for Life (Eduzz): a inteligência artificial do "Me analise" e da entrevista de "Melhorias e problemas". Só recebe dados no "Me analise" depois do seu "Concordo", e o seu nome, e-mails, telefones, CPFs e links são trocados por marcadores antes do envio. A Eduzz se compromete a tratar esses dados com segurança.',
      ],
      'Alguns desses serviços podem processar dados fora do Brasil, sempre para os fins descritos aqui.',
    ],
  ],
  [
    'Fotos e arquivos',
    [
      'O app só recebe o arquivo que você escolher; ele não acessa a sua galeria inteira.',
      'As fotos são redesenhadas no seu aparelho antes de subir e por isso perdem os dados escondidos, como o lugar onde foram tiradas. Nos vídeos, o app apaga a localização antes de enviar. Documentos (PDF, Word etc.) sobem como estão e podem levar o nome de quem os criou.',
    ],
  ],
  [
    'Por quanto tempo guardamos',
    [
      [
        'Enquanto a sua conta existir.',
        'Stories somem em 24 horas; notificações e tentativas de login que deram errado, em 90 dias.',
        'Ao excluir a conta (Perfil → Excluir minha conta), apagamos a conta e tudo o que você criou, inclusive fotos e vídeos. As cópias de segurança do banco são apagadas em até 30 dias.',
      ],
    ],
  ],
  [
    'Cookies',
    [
      'Usamos só cookies necessários: um para manter você logado, um para proteger o login com Google ou Microsoft e um para lembrar o tema de cores. Não usamos cookies de rastreamento nem de propaganda.',
    ],
  ],
  [
    'Seus direitos',
    [
      [
        'Saber se tratamos os seus dados e ver quais são.',
        'Corrigir: nome, @ID, bio e foto, no Perfil, a qualquer momento.',
        'Apagar: "Excluir minha conta", no Perfil.',
        'Levar os seus dados para outro serviço (portabilidade).',
        'Retirar um consentimento: no Perfil, desligue "Me analise com IA" ou as notificações no celular.',
        'Saber com quem compartilhamos (a lista acima).',
      ],
      `Para os pedidos que o app ainda não faz sozinho, fale ${contact}. Respondemos em até 15 dias. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).`,
    ],
  ],
  ['Idade mínima', [`O Circle of Life é para pessoas com ${MIN_AGE} anos ou mais.`]],
  [
    'Segurança',
    [
      'Os arquivos ficam num local privado e só abrem por links temporários. A sessão fica num cookie que o código da página não consegue ler. Se acontecer um incidente que possa trazer risco a você, avisamos você e a ANPD.',
    ],
  ],
  [
    'Mudanças nesta política',
    ['Quando a política mudar de forma importante, o app mostra o texto novo e pede o seu aceite de novo.'],
  ],
];

export default function PrivacyPage() {
  return <LegalPage title="Política de privacidade" sections={SECTIONS} other={{ href: '/termos', label: 'Termos de uso' }} />;
}
