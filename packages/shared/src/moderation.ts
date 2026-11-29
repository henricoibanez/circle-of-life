/**
 * Filtro de baixo calão (decisão do dono de 28/11/2026): nada de palavrão, xingamento ou ofensa
 * em textos que viram rótulo para todo mundo (hoje: a categoria das trilhas).
 *
 * Termos tirados da "Base de moderação de linguagem — português brasileiro" (versão 1.0) que o dono
 * enviou: palavrões, insultos, termos sexuais, xingamentos compostos, termos discriminatórios e siglas.
 * Ficaram de fora as palavras que também têm sentido comum (coco, pau, inferno, droga, lixo, sexo…):
 * ver AMBIGUOUS, para o dono decidir.
 *
 * Normalização (seção 9 da base): minúsculas, Unicode NFKC, sem acento, sem caracteres invisíveis,
 * números e símbolos trocados por letras ("p0rr4", "m€rda", "c@ralho"), pontuação entre letras
 * retirada ("p.o.r.r.a", "p-o-r-r-a"), letras soltas unidas ("p o r r a"), repetições juntadas
 * ("porrrra") e "*" ou "#" no lugar de uma letra ("p#rra", "fud*").
 * Para não barrar palavras normais ("curso", "computador", "viaduto"), cada termo só vale como
 * palavra inteira (EXACT), começo de palavra (PREFIX) ou frase com limites de palavra (PHRASES).
 */

/** Só a palavra inteira (pedaços de palavras comuns, siglas e flexões curtas). */
const EXACT = [
  // Palavrões e siglas
  'porr', 'carai', 'karai', 'krl', 'krlh', 'crl', 'kct', 'bct', 'pnc', 'pqp', 'vsf', 'vtnc', 'tnc', 'tmnc', 'vtmnc', 'fdp', 'fds',
  'fude', 'fudeu', 'fuder', 'fud',
  // Cu e flexões
  'cu', 'cus', 'ku', 'cuzinho', 'cuzao', 'cuzona', 'cuzudo', 'cuzuda',
  // Puta / puto
  'puta', 'puto', 'putas', 'putos', 'putao', 'putinho', 'pota', 'potas',
  // Sexuais
  'xota', 'xana', 'broxa', 'broxar', 'brochado', 'gozada', 'gozando', 'tesao', 'vadia', 'vadio',
  // Partes íntimas, nomes de verdade e gírias (decisão do dono de 28/11/2026)
  'pinto', 'pintos', 'pintinho', 'pintao', 'pau', 'paus', 'pauzinho', 'pauzao', 'rola', 'rolas', 'rolinha', 'pica', 'picas', 'picao',
  'perereca', 'pepeca', 'periquita', 'teta', 'tetas', 'tetinha', 'tetao', 'peitinho', 'peitao', 'bunda', 'bundas', 'bundinha',
  'bundao', 'rabo', 'rabao', 'rabuda', 'bilau', 'binga', 'jeba',
  'anus', 'anal', 'sexo', 'transar', 'transa', 'gozar', 'gozo', 'prostituta', 'prostituto',
  // Insultos
  'corno', 'cornao', 'cornudo',
  // Discriminatórios
  'bicha', 'viado', 'viada', 'veado',
  // Inglês
  'fuck', 'shit', 'bitch', 'dick', 'cunt', 'pussy', 'asshole', 'nigger', 'nigga', 'fag', 'faggot',
];

/** Qualquer palavra que começa assim ("caralh" pega "caralho", "caralhada", "caralhinho"…). */
const PREFIX = [
  // 1. Palavrões
  'porra', 'porrinh', 'caralh', 'cacete', 'caceta', 'merda', 'merdinh', 'merdon', 'merdos', 'bosta', 'bostinh', 'bostao', 'bostona', 'bostos',
  'desgraca', 'foda', 'foder', 'fodend', 'fodid', 'fudend', 'fudid',
  // 2. Insultos
  'babaca', 'babacao', 'babacon', 'babacinh', 'idiota', 'idiotao', 'imbeci', 'otari', 'estupid', 'nojent', 'fracassad', 'escrot',
  'arrombad', 'arrombament', 'vacilao', 'vacilon', 'vagabund', 'canalh', 'cretin', 'patife', 'pilantr', 'safad', 'semvergonh', 'maucarater',
  'filhodaput', 'filhadaput', 'filhodeumaput', 'filhadeumaput', 'chifrud', 'pentelh',
  // 3. Sexuais e obscenos
  'buceta', 'boceta', 'bucetinh', 'bocetinh', 'bucetao', 'xoxota', 'xereca', 'piroca', 'pirocud', 'punhet', 'boquet', 'felacao', 'suruba',
  'putari', 'putinh', 'putona', 'sacanag', 'sacanet', 'safadez', 'siririca',
  'penis', 'penian', 'vagina', 'vulva', 'clitori', 'grelinh', 'testicul', 'escrotal', 'xavasc', 'xerec', 'pirocinh', 'caralhud',
  'mamilo', 'masturb', 'orgasm', 'ejacul', 'pornograf', 'porno', 'erotic', 'nudes', 'boquete',
  // 5. Discriminatórios
  'sapatao', 'traveco', 'boiola', 'baitola', 'aberracao', 'mongoloid', 'retardad', 'retardament', 'aleijad',
  // Inglês
  'fuck', 'shitt', 'bullshit', 'motherfuck', 'bitches',
];

/** Expressões (seção 4 da base), comparadas palavra por palavra. */
const PHRASES = [
  'vai tomar no', 'vai toma no', 'tomar no cu', 'enfia no cu', 'enfia isso no', 'puta que pariu', 'vai pra puta', 'vai para a puta',
  'vai se f', 'vai se lascar', 'vai se ferrar', 'vai catar coquinho', 'vai a merda', 'vai pra merda', 'vai pro inferno', 'vai para o inferno',
  'nao enche o saco', 'enchecao de saco', 'cala a boca', 'cala essa boca', 'some daqui', 'vai morrer', 'tomara que morra',
  'chupa meu', 'vai chupar', 'seu lixo', 'sua lixo', 'lixo humano', 'seu merda', 'sua merda', 'sexo anal', 'sexo oral', 'aberracao humana',
];

/**
 * Da base, mas com sentido comum também (não bloqueadas): o dono decide se entram.
 * Ex.: "Coco" (receitas), "Sexo" (saúde), "Inferno" (Dante), "Lidar com o fracasso".
 */
export const AMBIGUOUS = [
  'coco', 'inferno', 'droga', 'diabo', 'maldito', 'lixo', 'burro', 'ignorante', 'inutil', 'fracasso', 'trouxa', 'verme', 'miseravel',
  'macaco', 'macaca', 'invalido',
];

const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '@': 'a', $: 's', '€': 'e', '!': 'i' };
/** Junta letras repetidas: "porrra" e "porra" viram "pora". Aplicado aos dois lados da comparação. */
const squeeze = (s: string) => s.replace(/(.)\1+/g, '$1');
const plain = (s: string) =>
  s
    .normalize('NFKC')
    .replace(/[​-‏⁠-⁤﻿­]/g, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

const exactSet = new Set(EXACT.map(squeeze));
const prefixes = PREFIX.map(squeeze);
const phrases = PHRASES.map(p => ` ${p.split(' ').map(squeeze).join(' ')} `);

/** Palavras do texto, normalizadas. "?" marca uma letra escondida por "*" ou "#". */
function words(text: string) {
  const tokens = plain(text)
    .replace(/[0-9@$€!]/g, c => LEET[c] ?? c)
    .replace(/[*#]/g, '?')
    // Pontuação entre letras some ("p.o.r.r.a", "foda-se"); o resto vira espaço.
    .replace(/(?<=[a-z?])[.\-_'’](?=[a-z?])/g, '')
    .replace(/[^a-z?]+/g, ' ')
    .trim()
    .split(' ')
    .filter(Boolean);
  const out: string[] = [];
  let letters = '';
  for (const w of tokens) {
    // "p o r r a": letras soltas seguidas viram uma palavra só.
    if (w.length === 1) {
      letters += w;
      continue;
    }
    if (letters) out.push(letters);
    letters = '';
    out.push(w);
  }
  if (letters) out.push(letters);
  return out.map(squeeze);
}

const isBad = (w: string) => exactSet.has(w) || prefixes.some(p => w.startsWith(p));

/** true se o texto tem baixo calão. */
export function hasProfanity(text: string) {
  const all = words(text);
  for (const w of all) {
    if (isBad(w)) return true;
    // "p#rra", "fud*": cada "?" vale por qualquer letra.
    if (w.includes('?') && w.replace(/\?/g, '').length >= 2) {
      const fits = (t: string) => [...t].every((c, i) => w[i] === '?' || w[i] === c);
      if ([...exactSet].some(t => t.length === w.length && fits(t)) || prefixes.some(p => w.length >= p.length && fits(p))) return true;
    }
  }
  // Frases com limites de palavra ("vai tomar no cu", "cala a boca").
  const line = ` ${all.join(' ')} `;
  if (phrases.some(p => line.includes(p))) return true;
  // Termo longo partido por espaço ("filho da puta", "arromba do"): só termos de 6+ letras, nas
  // palavras coladas, para não achar "cu" ou "puta" dentro de palavras normais ("computador").
  const joined = all.join('');
  return prefixes.some(p => p.length >= 6 && joined.includes(p));
}

/** Mensagem única para a pessoa (não repete a palavra barrada). */
export const PROFANITY_MESSAGE = 'Esse texto tem uma palavra que não pode ser usada. Escolha outra.';
