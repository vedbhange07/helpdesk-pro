
import { Ticket, Clock, CheckCircle, PlusCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import DashboardLayout from '../../layouts/DashboardLayout'

function CustomerDashboard() {
  const { user } = useAuth()

  return (
    <DashboardLayout>

      <div className="mx-auto max-w-6xl px-6 py-12">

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

        <h3 className="text-xl font-bold text-slate-900">
    Get Support
  </h3>

  <p className="mt-3 text-slate-600">
    Need assistance? Create a support ticket and our team
    will help you resolve your issue.
  </p>

  <Link
    to="/customer/create-ticket"
    className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
  >
    <PlusCircle size={18} />
    Create New Ticket
  </Link>

</div>

    </DashboardLayout>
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
