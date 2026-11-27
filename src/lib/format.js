export const STEPS = [
  { step: 0, offset: -3, short: 'J-3', label: 'Rappel amical' },
  { step: 1, offset: 1, short: 'J+1', label: 'Premier rappel' },
  { step: 2, offset: 10, short: 'J+10', label: 'Relance ferme' },
  { step: 3, offset: 25, short: 'J+25', label: 'Mise en demeure' },
]

export const FREE_LIMIT = 5

export const eur = (n) =>
  Number(n || 0).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })

// Date du jour à Paris, au format AAAA-MM-JJ.
export const todayISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })

export const fdate = (s) => (s ? s.slice(0, 10).split('-').reverse().join('/') : '')

export function addDaysISO(iso, n) {
  const d = new Date(`${iso}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function daysLate(due) {
  return Math.floor((Date.parse(`${todayISO()}T00:00:00Z`) - Date.parse(`${due}T00:00:00Z`)) / 86400000)
}

export function statusOf(invoice) {
  if (invoice.paid_at) return 'paid'
  return invoice.due_on < todayISO() ? 'late' : 'pending'
}

export function renderTemplate(text, vars) {
  return text.replace(/\{(\w+)\}/g, (m, key) => (key in vars ? vars[key] : m))
}

export function parseAmount(value) {
  const n = parseFloat(String(value).replace(/[^\d,.-]/g, '').replace(',', '.'))
  return Number.isFinite(n) ? n : NaN
}

// Accepte AAAA-MM-JJ ou JJ/MM/AAAA.
export function parseDate(value) {
  const v = String(value || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  const m = v.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''
}

export function parseCSV(text) {
  const firstLine = text.split(/\r?\n/)[0] || ''
  const delim = (firstLine.match(/;/g) || []).length > (firstLine.match(/,/g) || []).length ? ';' : ','
  const rows = []
  let row = []
  let cell = ''
  let quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else quoted = false
      } else cell += c
    } else if (c === '"') quoted = true
    else if (c === delim) {
      row.push(cell)
      cell = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      rows.push(row)
      row = []
    } else cell += c
  }
  if (cell !== '' || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows.filter((r) => r.some((x) => x.trim() !== ''))
}
