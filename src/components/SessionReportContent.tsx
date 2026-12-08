import type { SessionReport } from '../lib/sessionReport'

export default function SessionReportContent({ report }: { report: SessionReport }) {
  const { dashboard } = report
  if (!dashboard) return <p className="whitespace-pre-wrap text-sm">{report.body}</p>

  return (
    <section aria-label="Synthèse de la séance" className="mb-3 space-y-3 rounded-2xl border border-line bg-carbon/60 p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-xl text-bone">{dashboard.title}</h3>
          <p className="mt-1 text-sm text-ash">{dashboard.overview}</p>
        </div>
        <div className="rounded-lg border border-gold/40 px-3 py-1.5">
          <span className="block text-xs text-ash">Maîtrise déclarée</span>
          <span className="font-display text-lg text-gold-light">{dashboard.mastery}/5</span>
        </div>
      </header>
      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-line p-3">
          <dt className="font-medium text-bone">Ce qui a marché</dt>
          <dd><ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-ash">
            {dashboard.highlights.map((item) => <li key={item}>{item}</li>)}
          </ul></dd>
        </div>
        <div className="rounded-xl border border-line p-3">
          <dt className="font-medium text-bone">Priorités de travail</dt>
          <dd><ol className="mt-1 list-decimal space-y-1 pl-4 text-sm text-ash">
            {dashboard.priorities.map((item) => <li key={item}>{item}</li>)}
          </ol></dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-sm font-medium text-bone">Techniques travaillées</dt>
          <dd><ul className="mt-2 flex flex-wrap gap-2">
            {dashboard.techniques.map((item) => <li key={item} className="rounded-full border border-line px-2.5 py-0.5 text-sm">{item}</li>)}
          </ul></dd>
        </div>
      </dl>
      <p className="border-l-2 border-gold/60 pl-3 text-sm"><strong>À retenir</strong> · {dashboard.takeaway}</p>
      <details className="border-t border-line pt-2">
        <summary className="cursor-pointer text-sm text-ash">Voir la transcription de la dictée</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm">{report.body}</p>
        {report.body !== report.original_body && <details className="mt-2">
          <summary className="cursor-pointer text-sm text-ash">Voir le verbatim initial</summary>
          <p className="mt-2 whitespace-pre-wrap text-sm">{report.original_body}</p>
        </details>}
      </details>
    </section>
  )
}
