import { TERMS_VERSION } from '@circle/shared';
import { Wordmark } from './art';
import { LegalBack } from './legal-back';

/** Um tópico: título e parágrafos. Um parágrafo pode ser uma lista (array de itens). */
export type LegalSection = [string, (string | string[])[]];

const versionDate = TERMS_VERSION.split('-').reverse().join('/');

/**
 * Página de texto legal (termos de uso, política de privacidade), aberta sem login.
 * Seções numeradas e com índice, para facilitar a leitura e a revisão por um advogado
 * (decisão do dono de 08/12/2026).
 */
export function LegalPage({ title, sections, other }: { title: string; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-center justify-between gap-3">
        <Wordmark className="text-[1.5rem]" />
        <LegalBack />
      </div>
      <h1 className="mt-6 text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-sm text-muted">
        Versão de testes (beta) · {versionDate} ·{' '}
        <a href={other.href} className="font-semibold text-primary underline-offset-2 hover:underline">
          {other.label}
        </a>
      </p>
      <nav aria-label="Índice" className="mt-6 rounded-2xl border border-line bg-surface p-4">
        <p className="text-sm font-semibold">Índice</p>
        <ol className="mt-2 space-y-1 text-sm">
          {sections.map(([heading], i) => (
            <li key={heading}>
              <a href={`#s${i + 1}`} className="text-primary underline-offset-2 hover:underline">
                {i + 1}. {heading}
              </a>
            </li>
          ))}
        </ol>
      </nav>
      <div className="mt-6 space-y-6">
        {sections.map(([heading, paragraphs], i) => (
          <section key={heading} id={`s${i + 1}`} className="scroll-mt-4">
            <h2 className="text-lg font-semibold">
              {i + 1}. {heading}
            </h2>
            {paragraphs.map(p =>
              Array.isArray(p) ? (
                <ul key={p[0]!.slice(0, 30)} className="mt-2 list-disc space-y-1 pl-5 leading-relaxed text-ink/80">
                  {p.map(item => (
                    <li key={item.slice(0, 30)}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p key={p.slice(0, 30)} className="mt-2 leading-relaxed text-ink/80">
                  {p}
                </p>
              ),
            )}
          </section>
        ))}
      </div>
    </main>
  );
}
