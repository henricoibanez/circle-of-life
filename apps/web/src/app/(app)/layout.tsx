import { BottomNav } from '@/components/bottom-nav';
import { JourneyDoneCelebration } from '@/components/journey';
import { ThemeSync } from '@/components/providers';
import { DailyCheckin } from '@/components/streak';
import { TermsGate } from '@/components/terms-gate';
import { ScreenTracker } from '@/lib/feedback';

/**
 * Área logada: conteúdo centralizado (largura de celular) e barra inferior.
 * Quem ainda não aceitou os termos atuais vê só a tela "Antes de continuar" (sem
 * pop-ups por cima, nem o acesso do dia contado antes do aceite).
 */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <ThemeSync />
      <TermsGate>
        <div className="mx-auto min-h-[100dvh] max-w-2xl pb-32">{children}</div>
        <BottomNav />
        <JourneyDoneCelebration />
        <DailyCheckin />
        <ScreenTracker />
      </TermsGate>
    </>
  );
}
