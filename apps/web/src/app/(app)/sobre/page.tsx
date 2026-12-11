'use client';

import { Logo } from '@/components/art';
import { Header } from '@/components/header';
import { Card } from '@/components/primitives';
import { useMe } from '@/lib/me';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Sobre o app (decisão do dono de 10/12/2026): o que é, o método e quem desenvolve. Abre no fim das Configurações.
 * Por enquanto só administradores veem (decisão do dono de 11/12/2026); os demais voltam para o Perfil.
 */
export default function SobrePage() {
  const { data: me } = useMe();
  const router = useRouter();
  const admin = me?.role === 'admin';
  useEffect(() => {
    if (me && !admin) router.replace('/perfil');
  }, [me, admin, router]);
  if (!admin) return null;
  return (
    <>
      <Header title="Sobre" fallback="/perfil" />
      <div className="space-y-4 px-4 pb-10">
        <div className="flex flex-col items-center pt-2 text-center">
          <Logo className="h-20 w-20" />
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Circle of Life</h1>
          <p className="text-sm text-muted">O app do Sprint da Vida</p>
        </div>

        <Card className="space-y-3 p-4 text-[0.9375rem] leading-relaxed text-ink/85">
          <p>
            O Circle of Life leva para a sua vida o jeito de trabalhar dos times ágeis: backlog, sprints, quadro e entregas. Mas antes de
            planejar, vem a reflexão sobre o que é uma vida boa para você.
          </p>
          <p>
            <strong>Refletir.</strong> Quatro exercícios mostram onde você está e aonde quer chegar: a Roda da Vida, a Pirâmide de Maslow, o
            Quadro de visualização e o Necrológio.
          </p>
          <p>
            <strong>Planejar.</strong> O que apareceu vira iniciativas, épicos e tarefas no seu backlog, criados do zero, de uma trilha pronta
            ou sugeridos pela análise inteligente.
          </p>
          <p>
            <strong>Executar.</strong> Em sprints, você puxa as tarefas para o quadro e vai do A Fazer ao Pronto, um passo de cada vez.
          </p>
          <p>
            <strong>Acompanhar e compartilhar.</strong> Relatórios, XP e círculos mostram a sua evolução. Se quiser, você divide as conquistas
            com amigos e grupos.
          </p>
        </Card>

        <Card className="p-4 text-center">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Desenvolvido por</p>
          <p className="mt-1 font-semibold">Tiago Moron e Henrico Ibanez</p>
        </Card>
      </div>
    </>
  );
}
