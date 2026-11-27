-- Pirâmide de Maslow com os itens da folha do método (PDF "Pirâmide de Maslow - A4 deitado";
-- decisões do dono de 11/11 e 27/11/2026).
-- As marcações são guardadas pela posição do item ("nivel-indice"). Regra do dono:
--   * item com o MESMO nome na folha nova: a marcação continua (indo para a posição nova, se mudou);
--   * item que saiu ou mudou de nome: a marcação é apagada;
--   * item novo: começa desmarcado para todo mundo (a novidade sai nas Novidades).
--
-- Continuam na mesma posição: aut-0 Educação, aut-2 Passatempos, aut-3 Crescimento pessoal,
--   aut-4 Trabalho desafiante, aut-6 Participação nas decisões; est-0, est-1, est-2 (aprovações e
--   reconhecimento da comunidade), est-4 Responsabilidade; soc-0 a soc-4 (Família, Amigos, Grupos
--   sociais, Comunidade, Amizade dos colegas); seg-0 Liberdade, seg-1 Segurança da violência,
--   seg-4 Trabalho seguro, seg-5 Remuneração e benefícios, seg-6 Permanência no emprego.
-- Mudam de posição: est-5 Promoções -> est-6; soc-5 Chefe amigável -> soc-6.
-- Apagadas (saíram ou mudaram de nome): aut-1 Religião ou filosofia, aut-5 Autonomia,
--   est-3 Reconhecimento no trabalho, seg-2 Moradia, seg-3 Reserva financeira e todas as
--   Fisiológicas (fis-0 a fis-5: nenhum nome continuou igual).

DELETE FROM "maslow_checks"
WHERE "itemKey" IN ('aut-1', 'aut-5', 'est-3', 'seg-2', 'seg-3', 'fis-0', 'fis-1', 'fis-2', 'fis-3', 'fis-4', 'fis-5');

-- Em duas etapas (com um prefixo temporário) para uma troca não esbarrar em outra.
UPDATE "maslow_checks" SET "itemKey" = 'novo:' || CASE "itemKey"
    WHEN 'est-5' THEN 'est-6'
    WHEN 'soc-5' THEN 'soc-6'
  END
WHERE "itemKey" IN ('est-5', 'soc-5');

UPDATE "maslow_checks" SET "itemKey" = substr("itemKey", 6) WHERE "itemKey" LIKE 'novo:%';
