import { Fragment, useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { frError } from '../lib/errors.js'
import { useAuth } from '../lib/auth.jsx'
import { addDaysISO, eur, fdate, parseAmount, parseCSV, parseDate, STEPS, todayISO } from '../lib/format.js'
import { btnGhost, btnPrimary, Card, ErrorBox, Field, inputCls, Notice, StatusBadge } from '../components/ui.jsx'

const emptyForm = () => ({
  client_name: '',
  client_email: '',
  client_phone: '',
  number: '',
  amount: '',
  issued_on: todayISO(),
  due_on: addDaysISO(todayISO(), 30),
})

export default function Invoices() {
  const { refreshProfile } = useAuth()
  const [invoices, setInvoices] = useState(null)
  const [reminders, setReminders] = useState({})
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const [inv, rem] = await Promise.all([
      supabase.from('invoices').select('*').order('due_on', { ascending: false }),
      supabase
        .from('reminders')
        .select('invoice_id, step, sent_at, subject, body')
        .eq('status', 'sent')
        .order('sent_at'),
    ])
    if (inv.error) setError(frError(inv.error))
    setInvoices(inv.data ?? [])
    const grouped = {}
    for (const r of rem.data ?? []) (grouped[r.invoice_id] ||= []).push(r)
    setReminders(grouped)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  async function addInvoice(e) {
    e.preventDefault()
    setError('')
    setNotice('')
    const amount = parseAmount(form.amount)
    if (!(amount > 0)) return setError('Le montant doit être supérieur à 0.')
    if (form.due_on < form.issued_on) return setError('L’échéance doit être postérieure à l’émission.')
    setBusy(true)
    const { error: err } = await supabase.from('invoices').insert({ ...form, amount, client_phone: form.client_phone || null })
    setBusy(false)
    if (err) return setError(frError(err))
    setForm(emptyForm())
    setNotice('Facture ajoutée. Les relances démarreront automatiquement selon l’échéance.')
    load()
  }

  async function importCSV(e) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setError('')
    setNotice('')
    const rows = parseCSV(await file.text())
    const records = []
    const skipped = []
    rows.forEach((r, idx) => {
      const [client_name, client_email, client_phone, number, rawAmount, issued, due] = r.map((x) => x.trim())
      const amount = parseAmount(rawAmount)
      const due_on = parseDate(due)
      if (!client_name || !client_email || !number || !(amount > 0) || !due_on) {
        if (idx > 0) skipped.push(idx + 1) // la première ligne peut être un en-tête
        return
      }
      records.push({
        client_name,
        client_email,
        client_phone: client_phone || null,
        number,
        amount,
        issued_on: parseDate(issued) || todayISO(),
        due_on,
      })
    })
    if (!records.length) return setError('Aucune ligne valide. Colonnes attendues : client, email, téléphone, numéro, montant, émission, échéance.')
    setBusy(true)
    const { error: err } = await supabase.from('invoices').insert(records)
    setBusy(false)
    if (err) return setError(frError(err))
    setNotice(`${records.length} facture(s) importée(s).${skipped.length ? ` Lignes ignorées : ${skipped.join(', ')}.` : ''}`)
    load()
  }

  async function markPaid(id) {
    setError('')
    const { error: err } = await supabase.from('invoices').update({ paid_at: new Date().toISOString() }).eq('id', id)
    if (err) return setError(frError(err))
    setNotice('Facture marquée comme payée : les relances sont arrêtées.')
    load()
  }

  async function remove(invoice) {
    if (!window.confirm(`Supprimer définitivement la facture ${invoice.number} ?`)) return
    const { error: err } = await supabase.from('invoices').delete().eq('id', invoice.id)
    if (err) return setError(frError(err))
    refreshProfile()
    load()
  }

  return (
    <>
      <h1 className="text-3xl font-extrabold tracking-tight">Factures</h1>
      <ErrorBox message={error} />
      <Notice message={notice} />

      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Ajouter une facture</h2>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-[10px] border-[1.5px] border-dashed border-[#9aa8cc] px-4 py-2.5 text-sm font-semibold text-brand hover:bg-brand-soft">
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
              <path d="M9 12V3M5.5 6.5L9 3l3.5 3.5M3 12.5v2h12v-2" stroke="#12327A" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Importer un fichier CSV
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={importCSV} />
          </label>
        </div>
        <form onSubmit={addInvoice} className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Client"><input className={inputCls} required placeholder="Studio Lumière" value={form.client_name} onChange={set('client_name')} /></Field>
          <Field label="Email du client"><input className={inputCls} type="email" required placeholder="compta@client.fr" value={form.client_email} onChange={set('client_email')} /></Field>
          <Field label="Téléphone"><input className={inputCls} type="tel" placeholder="06 00 00 00 00" value={form.client_phone} onChange={set('client_phone')} /></Field>
          <Field label="Numéro de facture"><input className={inputCls} required placeholder="F-2026-030" value={form.number} onChange={set('number')} /></Field>
          <Field label="Montant TTC (€)"><input className={inputCls} required inputMode="decimal" placeholder="1 200,00" value={form.amount} onChange={set('amount')} /></Field>
          <Field label="Date d’émission"><input className={inputCls} type="date" required value={form.issued_on} onChange={set('issued_on')} /></Field>
          <Field label="Date d’échéance"><input className={inputCls} type="date" required value={form.due_on} onChange={set('due_on')} /></Field>
          <div className="flex items-end"><button className={`${btnPrimary} w-full`} disabled={busy}>{busy ? 'Un instant…' : 'Ajouter la facture'}</button></div>
        </form>
        <p className="mt-3 text-[13px] text-mute">
          Colonnes du CSV : client, email, téléphone, numéro, montant, émission, échéance (AAAA-MM-JJ ou JJ/MM/AAAA).
        </p>
      </Card>

      <Card>
        <h2 className="mb-3.5 text-lg font-bold">Vos factures</h2>
        {invoices === null ? (
          <p className="text-mute">Chargement…</p>
        ) : invoices.length === 0 ? (
          <p className="text-mute">Aucune facture pour l’instant.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[13px] text-mute">
                  <th className="py-2 pr-2 font-semibold">Client</th>
                  <th className="p-2 font-semibold">Numéro</th>
                  <th className="p-2 font-semibold">Montant TTC</th>
                  <th className="p-2 font-semibold">Échéance</th>
                  <th className="p-2 font-semibold">Statut</th>
                  <th className="py-2 pl-2 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((i) => {
                  const history = reminders[i.id] ?? []
                  return (
                    <Fragment key={i.id}>
                      <tr className="border-t border-line align-top">
                        <td className="py-3.5 pr-2">
                          <div className="font-semibold">{i.client_name}</div>
                          <div className="text-[13px] text-mute">{i.client_email}</div>
                        </td>
                        <td className="p-2 pt-3.5">{i.number}</td>
                        <td className="p-2 pt-3.5">{eur(i.amount)}</td>
                        <td className="p-2 pt-3.5">{fdate(i.due_on)}</td>
                        <td className="p-2 pt-3.5"><StatusBadge invoice={i} /></td>
                        <td className="py-3 pl-2">
                          <div className="flex flex-wrap gap-2">
                            {!i.paid_at && <button className={btnGhost} onClick={() => markPaid(i.id)}>Marquer comme payé</button>}
                            <button className="cursor-pointer rounded-lg border border-line px-3 py-1.5 text-[13px] font-semibold text-mute hover:bg-page" onClick={() => remove(i)}>Supprimer</button>
                          </div>
                        </td>
                      </tr>
                      {history.length > 0 && (
                        <tr>
                          <td colSpan={6} className="pb-3.5">
                            <details className="rounded-[10px] bg-page px-4 py-3">
                              <summary className="cursor-pointer text-[13px] font-bold text-mute">
                                Historique des relances ({history.length})
                              </summary>
                              <ul className="mt-3 flex flex-col gap-3">
                                {history.map((r) => (
                                  <li key={r.step}>
                                    <div className="text-sm"><b>{fdate(r.sent_at)}</b> · {STEPS[r.step]?.label} ({STEPS[r.step]?.short})</div>
                                    <div className="text-[13px] text-mute">{r.subject}</div>
                                  </li>
                                ))}
                              </ul>
                            </details>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  )
}
