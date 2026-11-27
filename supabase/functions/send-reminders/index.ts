// Envoi quotidien des relances de factures impayées.
// Appelée chaque matin par pg_cron (voir supabase/cron.sql).
// Déploiement : supabase functions deploy send-reminders --no-verify-jwt
// Secrets requis : RESEND_API_KEY, RESEND_FROM, CRON_SECRET

import { createClient } from 'npm:@supabase/supabase-js@2'

// Décalage en jours par rapport à l'échéance : J-3, J+1, J+10, J+25
const OFFSETS = [-3, 1, 10, 25]
// Si une exécution a été manquée, on rattrape jusqu'à 1 jour de retard.
// Une facture ajoutée tardivement ne déclenche donc jamais d'anciennes étapes
// (par exemple une mise en demeure) d'un seul coup.
const CATCH_UP_DAYS = 1

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
)

const todayParis = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })

const toDay = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000

const addDays = (iso: string, n: number) =>
  new Date((toDay(iso) + n) * 86_400_000).toISOString().slice(0, 10)

const eur = (n: number) =>
  Number(n).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

const fdate = (iso: string) => iso.split('-').reverse().join('/')

function render(text: string, vars: Record<string, string>) {
  return text.replace(/\{(\w+)\}/g, (m, key) => (key in vars ? vars[key] : m))
}

Deno.serve(async (req) => {
  const secret = Deno.env.get('CRON_SECRET')
  if (!secret || req.headers.get('x-cron-secret') !== secret) {
    return new Response('Unauthorized', { status: 401 })
  }

  const today = todayParis()

  const { data: invoices, error } = await supabase
    .from('invoices')
    .select('*, profiles(company, sender_email, signature)')
    .is('paid_at', null)
  if (error) return new Response(error.message, { status: 500 })
  if (!invoices?.length) return Response.json({ sent: 0, failed: 0 })

  const userIds = [...new Set(invoices.map((i) => i.user_id))]
  const invoiceIds = invoices.map((i) => i.id)

  const [{ data: templates }, { data: existing }] = await Promise.all([
    supabase.from('templates').select('*').in('user_id', userIds),
    supabase.from('reminders').select('invoice_id, step').in('invoice_id', invoiceIds),
  ])

  const tplKey = (userId: string, step: number) => `${userId}:${step}`
  const tplMap = new Map((templates ?? []).map((t) => [tplKey(t.user_id, t.step), t]))
  const done = new Set((existing ?? []).map((r) => `${r.invoice_id}:${r.step}`))

  let sent = 0
  let failed = 0

  for (const inv of invoices) {
    for (let step = 0; step < OFFSETS.length; step++) {
      const stepDate = addDays(inv.due_on, OFFSETS[step])
      const lateBy = toDay(today) - toDay(stepDate)
      if (lateBy < 0 || lateBy > CATCH_UP_DAYS) continue
      if (done.has(`${inv.id}:${step}`)) continue

      const tpl = tplMap.get(tplKey(inv.user_id, step))
      if (!tpl) continue

      const profile = inv.profiles ?? { company: '', sender_email: '', signature: '' }
      const vars = {
        client: inv.client_name,
        montant: eur(inv.amount),
        numero_facture: inv.number,
        echeance: fdate(inv.due_on),
        signature: profile.signature || profile.company || '',
      }
      const subject = render(tpl.subject, vars)
      const body = render(tpl.body, vars)

      // On réserve l'étape d'abord : la contrainte unique évite tout doublon.
      const { error: lockError } = await supabase.from('reminders').insert({
        invoice_id: inv.id,
        user_id: inv.user_id,
        step,
        to_email: inv.client_email,
        subject,
        body,
        status: 'pending',
      })
      if (lockError) continue

      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${Deno.env.get('RESEND_API_KEY')}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: `${profile.company || 'RelanceZen'} <${Deno.env.get('RESEND_FROM')}>`,
          to: [inv.client_email],
          reply_to: profile.sender_email || undefined,
          subject,
          text: body,
        }),
      })

      if (res.ok) {
        await supabase
          .from('reminders')
          .update({ status: 'sent', sent_at: new Date().toISOString() })
          .eq('invoice_id', inv.id)
          .eq('step', step)
        sent++
      } else {
        // Échec : on libère l'étape pour qu'elle soit retentée au prochain passage.
        console.error('Resend error', res.status, await res.text())
        await supabase.from('reminders').delete().eq('invoice_id', inv.id).eq('step', step)
        failed++
      }
    }
  }

  return Response.json({ sent, failed })
})
