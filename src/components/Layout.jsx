import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../lib/auth.jsx'

const links = [
  ['/', 'Tableau de bord', true],
  ['/factures', 'Factures', false],
  ['/modeles', 'Modèles', false],
  ['/parametres', 'Paramètres', false],
]

export default function Layout() {
  const { session, profile, signOut } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-white px-4 py-2 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-9 gap-y-2">
          <div className="flex items-center gap-2.5 text-xl font-extrabold text-brand">
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <rect width="28" height="28" rx="8" fill="#12327A" />
              <path d="M7 9.5h14M7 14h14M7 18.5h8" stroke="#fff" strokeWidth="2" strokeLinecap="round" fill="none" />
            </svg>
            RelanceZen
          </div>
          <nav className="flex flex-wrap gap-1" aria-label="Navigation principale">
            {links.map(([to, label, end]) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2.5 text-[15px] ${
                    isActive ? 'bg-brand-soft font-semibold text-brand' : 'font-medium text-mute hover:text-ink'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-bold text-brand">
            {profile?.plan === 'pro' ? 'Plan Pro' : 'Plan gratuit'}
          </span>
          <span className="text-mute">{session?.user?.email}</span>
          <button onClick={signOut} className="cursor-pointer rounded-lg border border-line px-3 py-1.5 font-medium hover:bg-page">
            Déconnexion
          </button>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
        <Outlet />
      </main>
    </div>
  )
}
