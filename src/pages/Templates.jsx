import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { frError } from '../lib/errors.js'
import { useAuth } from '../lib/auth.jsx'
import { eur, fdate, renderTemplate, STEPS } from '../lib/format.js'
import { btnPrimary, Card, ErrorBox, Field, inputCls, Notice } from '../components/ui.jsx'

const SAMPLE = {
  client: 'Boulangerie Martin',
  montant: eur(930),
  numero_facture: 'F-2026-021',
  echeance: fdate('2026-11-29'),
}

export default function Templates() {
  const { profile } = useAuth()
  const [templates, setTemplates] = useState(null)
  const [active, setActive] = useState(0)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase
      .from('templates')
      .select('step, subject, body')
      .order('step')
      .then(({ data, error: err }) => {
        if (err) setError(frError(err))
        setTemplates(data ?? [])
      })
  }, [])

  if (templates === null) return <p className="text-mute">Chargement…</p>

  const current = templates.find((t) => t.step === active)
  const update = (key) => (e) =>
    setTemplates(templates.map((t) => (t.step === active ? { ...t, [key]: e.target.value } : t)))
  const vars = { ...SAMPLE, signature: profile?.signature || profile?.company || '' }

  async function save() {
    setError('')
    setNotice('')
    setBusy(true)
    const { error: err } = await supabase
      .from('templates')
      .update({ subject: current.subject, body: current.body })
      .eq('step', active)
    setBusy(false)
    if (err) setError(frError(err))
    else setNotice('Modèle enregistré.')
  }

  return (
    <>
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Modèles de relance</h1>
        <p className="mt-1 text-mute">
          Chaque étape du scénario a son email. Variables : {'{client}'}, {'{montant}'}, {'{numero_facture}'}, {'{echeance}'}, {'{signature}'}.
        </p>
      </div>
      <ErrorBox message={error} />
      <Notice message={notice} />

      <div className="flex flex-wrap items-start gap-5">
        <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-2" role="tablist" aria-label="Étapes de relance">
          {STEPS.map((s) => (
            <button
              key={s.step}
              role="tab"
              aria-selected={active === s.step}
              onClick={() => {
                setActive(s.step)
                setNotice('')
              }}
              className={`cursor-pointer rounded-xl bg-white px-4 py-3.5 text-left ${
                active === s.step ? 'border-2 border-brand' : 'border border-line'
              }`}
            >
              <div className={`text-xs font-bold ${active === s.step ? 'text-brand' : 'text-mute'}`}>{s.short}</div>
              <div className="font-semibold">{s.label}</div>
            </button>
          ))}
        </div>

        {current && (
          <Card className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
            <h2 className="text-lg font-bold">
              {STEPS[active].label} ({STEPS[active].short})
            </h2>
            <Field label="Objet">
              <input className={inputCls} value={current.subject} onChange={update('subject')} />
            </Field>
            <Field label="Message">
              <textarea className={`${inputCls} resize-y`} rows={9} value={current.body} onChange={update('body')} />
            </Field>
            <div className="rounded-[10px] bg-page px-4 py-3.5">
              <div className="mb-1.5 text-xs font-bold text-mute">Aperçu avec la facture F-2026-021</div>
              <div className="text-sm font-semibold">{renderTemplate(current.subject, vars)}</div>
              <pre className="mt-1 whitespace-pre-wrap font-sans text-sm">{renderTemplate(current.body, vars)}</pre>
            </div>
            <div>
              <button className={btnPrimary} onClick={save} disabled={busy}>
                {busy ? 'Enregistrement…' : 'Enregistrer le modèle'}
              </button>
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
