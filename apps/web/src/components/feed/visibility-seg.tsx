'use client';

import { VISIBILITY, type Visibility } from '@circle/shared';
import { ConfirmSheet } from '@/components/confirm';
import { Seg } from '@/components/primitives';
import { useSheets } from '@/components/sheet';

/**
 * Seletor "Quem pode ver" (posts, stories e o padrão do perfil).
 * Escolher "Todo mundo" pede confirmação, por segurança (decisão do dono de 27/11/2026).
 */
export function VisibilitySeg({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  const { openSheet } = useSheets();
  const pick = (v: Visibility) => {
    if (v !== 'publico' || value === 'publico') return onChange(v);
    openSheet(close => (
      <ConfirmSheet title="Mostrar para todo mundo?" confirm="Sim, para todo mundo" onConfirm={() => onChange('publico')} onClose={close}>
        Com &ldquo;Todo mundo&rdquo;, qualquer pessoa do aplicativo vai ver, não só os seus amigos. Confirme se é isso mesmo que você quer.
      </ConfirmSheet>
    ));
  };
  return <Seg items={VISIBILITY.map(v => ({ id: v.id, label: v.label }))} value={value} onChange={pick} />;
}
