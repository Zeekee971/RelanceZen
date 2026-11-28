import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase.js'
import { frError } from '../lib/errors.js'
import { eur, fdate, STEPS, statusOf, todayISO } from '../lib/format.js'
import { Card, ErrorBox, StatusBadge } from '../components/ui.jsx'

export default function Dashboard() {
  const [invoices, setInvoices] = useState(null)
  const [reminders, setReminders] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [inv, rem] = await Promise.all([
        supabase.from('invoices').select('*').order('due_on'),
        supabase
          .from('reminders')
          .select('id, step, sent_at, invoices(client_name, number)')
          .eq('status', 'sent')
          .order('sent_at', { ascending: false })
          .limit(5),
      ])
      if (cancelled) return
      if (inv.error) setError(frError(inv.error))
      setInvoices(inv.data ?? [])
      setReminders(rem.data ?? [])
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  if (invoices === null) return <p className="text-mute">Chargement…</p>

  const unpaid = invoices.filter((i) => !i.paid_at)
  const late = unpaid.filter((i) => statusOf(i) === 'late')
  const month = todayISO().slice(0, 7)
  const recovered = invoices.filter((i) => i.paid_at && i.paid_at.slice(0, 7) === month)
  const sum = (list) => list.reduce((s, i) => s + Number(i.amount), 0)
  const watched = [...late, ...unpaid.filter((i) => statusOf(i) === 'pending')].slice(0, 6)

  const stats = [
    { label: 'Total des impayés', value: eur(sum(unpaid)), hint: `${unpaid.length} facture${unpaid.length > 1 ? 's' : ''} en attente`, color: '' },
    { label: 'Factures en retard', value: late.length, hint: `${eur(sum(late))} à récupérer`, color: 'text-late' },
    { label: 'Récupéré ce mois-ci', value: eur(sum(recovered)), hint: `${recovered.length} facture${recovered.length > 1 ? 's' : ''} payée${recovered.length > 1 ? 's' : ''}`, color: 'text-ok' },
  ]

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Bonjour</h1>
          <p className="mt-1 text-mute">Voici l’état de vos paiements. Les relances partent automatiquement chaque matin.</p>
        </div>
        <Link to="/factures" className="rounded-[10px] bg-brand px-5 py-3 font-semibold text-white hover:bg-brand-dark">
          + Ajouter une facture
        </Link>
      </div>

      <ErrorBox message={error} />

      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label}>
            <div className="text-sm font-medium text-mute">{s.label}</div>
            <div className={`mt-1.5 text-4xl font-extrabold ${s.color}`}>{s.value}</div>
            <div className="mt-1 text-[13px] text-mute">{s.hint}</div>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <Card className="min-w-0 flex-[999_1_560px]">
          <h2 className="mb-3.5 text-lg font-bold">Factures à surveiller</h2>
          {watched.length === 0 ? (
            <p className="text-mute">
              Aucune facture à surveiller. <Link to="/factures" className="font-semibold text-brand">Ajoutez votre première facture</Link>.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-sm">
                <thead>
                  <tr className="text-left text-[13px] text-mute">
                    <th className="py-2 pr-2 font-semibold">Client</th>
                    <th className="p-2 font-semibold">Facture</th>
                    <th className="p-2 font-semibold">Montant</th>
                    <th className="p-2 font-semibold">Échéance</th>
                    <th className="py-2 pl-2 font-semibold">Statut</th>
                  </tr>
                </thead>
                <tbody>
                  {watched.map((i) => (
                    <tr key={i.id} className="border-t border-line">
                      <td className="py-3.5 pr-2 font-semibold">{i.client_name}</td>
                      <td className="p-2">{i.number}</td>
                      <td className="p-2">{eur(i.amount)}</td>
                      <td className="p-2">{fdate(i.due_on)}</td>
                      <td className="py-2 pl-2"><StatusBadge invoice={i} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="min-w-0 flex-[1_1_300px]">
          <h2 className="mb-3.5 text-lg font-bold">Dernières relances envoyées</h2>
          {reminders.length === 0 ? (
            <p className="text-mute">Aucune relance envoyée pour l’instant.</p>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {reminders.map((r) => (
                <li key={r.id}>
                  <div className="font-semibold">
                    {r.invoices?.client_name} · {STEPS[r.step]?.label.toLowerCase()}
                  </div>
                  <div className="text-[13px] text-mute">
                    {fdate(r.sent_at)} · {r.invoices?.number}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  )
}
