
import { Headset, ShieldCheck, Zap, LogOut } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function App() {
  const navigate = useNavigate()
  const { user, isAuthenticated, logout } = useAuth()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 md:px-12">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <Headset size={24} />
          </div>
          <h1 className="text-xl font-bold text-slate-900">
            HelpDesk Pro
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              <span className="hidden text-sm font-medium text-slate-700 sm:block">
                Welcome, {user?.name}
              </span>

              <button
                onClick={handleLogout}
                className="flex items-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 font-medium text-white hover:bg-red-700"
              >
                <LogOut size={18} />
                Logout
              </button>
            </>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
            >
              Get Started
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col items-center px-6 py-24 text-center">
        <span className="mb-6 rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
          Customer Support Management Platform
        </span>

        <h2 className="max-w-3xl text-4xl font-bold leading-tight text-slate-900 md:text-6xl">
          Customer Support Made
          <span className="text-blue-600"> Simple.</span>
        </h2>

        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
          Manage support tickets, communicate with customers,
          and deliver better support experiences with HelpDesk Pro.
        </p>

        <button
  onClick={() => {
    if (!isAuthenticated) {
      navigate('/login')
      return
    }

    switch (user?.role) {
      case 'customer':
        navigate('/customer/dashboard')
        break

      case 'agent':
        navigate('/agent/dashboard')
        break

      case 'admin':
        navigate('/admin/dashboard')
        break

      default:
        navigate('/login')
    }
  }}
  className="mt-9 rounded-lg bg-blue-600 px-8 py-3.5 font-semibold text-white shadow-lg shadow-blue-200 hover:bg-blue-700"
>
  Explore HelpDesk Pro
</button>

        <div className="mt-20 grid w-full gap-6 md:grid-cols-3">
          <Feature
            icon={<Headset size={28} />}
            title="Ticket Management"
            description="Create, track and manage customer support tickets."
          />

          <Feature
            icon={<Zap size={28} />}
            title="Real-Time Support"
            description="Communicate with customers through live updates."
          />

          <Feature
            icon={<ShieldCheck size={28} />}
            title="Secure Platform"
            description="Role-based access for customers, agents and admins."
          />
        </div>
      </main>
    </div>
  )
}

function Feature({ icon, title, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-left shadow-sm">
      <div className="mb-5 inline-flex rounded-lg bg-blue-100 p-3 text-blue-600">
        {icon}
      </div>

      <h3 className="text-xl font-bold text-slate-900">{title}</h3>

      <p className="mt-3 leading-7 text-slate-600">{description}</p>
    </div>
  )
}

export default App
