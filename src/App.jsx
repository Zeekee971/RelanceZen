import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './lib/auth.jsx'
import Layout from './components/Layout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Invoices from './pages/Invoices.jsx'
import Templates from './pages/Templates.jsx'
import Settings from './pages/Settings.jsx'

function Protected({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <p className="p-8 text-mute">Chargement…</p>
  return session ? children : <Navigate to="/connexion" replace />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/connexion" element={<Login />} />
        <Route
          element={
            <Protected>
              <Layout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="factures" element={<Invoices />} />
          <Route path="modeles" element={<Templates />} />
          <Route path="parametres" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
