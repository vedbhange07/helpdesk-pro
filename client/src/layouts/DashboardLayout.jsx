
import { Headset, LayoutDashboard, Ticket, User, LogOut } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function DashboardLayout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navigation = [
    {
      name: 'Dashboard',
      path: `/${user?.role}/dashboard`,
      icon: LayoutDashboard,
    },
    {
      name: 'Tickets',
      path: `/${user?.role}/tickets`,
      icon: Ticket,
    },
    {
      name: 'Profile',
      path: `/${user?.role}/profile`,
      icon: User,
    },
  ]

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Sidebar */}
      <aside className="flex w-64 flex-col border-r border-slate-200 bg-white">

        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-slate-200 px-6 py-5">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <Headset size={24} />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            HelpDesk Pro
          </h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-2 p-4">
          {navigation.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                    isActive
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`
                }
              >
                <Icon size={20} />
                {item.name}
              </NavLink>
            )
          })}
        </nav>

        {/* User information and logout */}
        <div className="border-t border-slate-200 p-4">

          <p className="truncate text-sm font-semibold text-slate-900">
            {user?.name}
          </p>

          <p className="mb-4 text-xs capitalize text-slate-500">
            {user?.role}
          </p>

          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <LogOut size={20} />
            Logout
          </button>

        </div>

      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1">
        {children}
      </main>

    </div>
  )
}

export default DashboardLayout
