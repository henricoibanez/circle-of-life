-- Categoria da trilha vira texto livre (decisão do dono de 28/11/2026).
-- A coluna já era texto; aqui os códigos antigos viram os nomes que a pessoa vê.
UPDATE "trilhas" SET "category" = CASE "category"
  WHEN 'relacionamento' THEN 'Relacionamento'
  WHEN 'financeira' THEN 'Financeira'
  WHEN 'saude' THEN 'Saúde e bem-estar'
  WHEN 'pessoal' THEN 'Pessoal'
  WHEN 'hobbies' THEN 'Hobbies'
  WHEN 'espiritualidade' THEN 'Espiritualidade'
  WHEN 'estudos' THEN 'Estudos'
  ELSE "category"
END;
