
import { Headset, Ticket, Clock, CheckCircle } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

function CustomerDashboard() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-slate-50">

      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 md:px-12">
        <div className="flex items-center gap-3">
          <div className="rounded-lg bg-blue-600 p-2 text-white">
            <Headset size={24} />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            HelpDesk Pro
          </h1>
        </div>

        <span className="text-sm font-medium text-slate-600">
          Customer Dashboard
        </span>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-12">

        <h2 className="text-3xl font-bold text-slate-900">
          Welcome, {user?.name}!
        </h2>

        <p className="mt-2 text-slate-600">
          Manage your support requests from one place.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">

          <DashboardCard
            icon={<Ticket size={26} />}
            title="My Tickets"
            description="View and manage your support tickets."
          />

          <DashboardCard
            icon={<Clock size={26} />}
            title="Pending Tickets"
            description="Track support requests awaiting a response."
          />

          <DashboardCard
            icon={<CheckCircle size={26} />}
            title="Resolved Tickets"
            description="Review your successfully resolved requests."
          />

        </div>

        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-8">
          <h3 className="text-xl font-bold text-slate-900">
            Get Support
          </h3>

          <p className="mt-3 text-slate-600">
            Need assistance? You will be able to create and track
            support tickets from your customer dashboard.
          </p>
        </div>

      </main>
    </div>
  )
}

function DashboardCard({ icon, title, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 inline-flex rounded-lg bg-blue-100 p-3 text-blue-600">
        {icon}
      </div>

      <h3 className="text-lg font-bold text-slate-900">
        {title}
      </h3>

      <p className="mt-2 text-sm leading-6 text-slate-600">
        {description}
      </p>
    </div>
  )
}

export default CustomerDashboard
