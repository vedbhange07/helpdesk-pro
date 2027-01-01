
import {
  Users,
  Ticket,
  BarChart3,
  ShieldCheck,
} from 'lucide-react'

import { useAuth } from '../../context/AuthContext'
import DashboardLayout from '../../layouts/DashboardLayout'

function AdminDashboard() {
  const { user } = useAuth()

  return (
    <DashboardLayout>

      <div className="mx-auto max-w-6xl px-6 py-12">

        <h2 className="text-3xl font-bold text-slate-900">
          Welcome, {user?.name}!
        </h2>

        <p className="mt-2 text-slate-600">
          Monitor and manage your customer support platform.
        </p>

        <div className="mt-10 grid gap-6 md:grid-cols-3">

          <DashboardCard
            icon={<Users size={26} />}
            title="User Management"
            description="Manage customers, agents and administrator accounts."
          />

          <DashboardCard
            icon={<Ticket size={26} />}
            title="Ticket Management"
            description="Monitor and manage all support tickets."
          />

          <DashboardCard
            icon={<BarChart3 size={26} />}
            title="Platform Analytics"
            description="Review support activity and platform performance."
          />

        </div>

        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-8">

          <div className="mb-4 flex items-center gap-3">

            <ShieldCheck size={26} className="text-purple-600" />

            <h3 className="text-xl font-bold text-slate-900">
              Administration Workspace
            </h3>

          </div>

          <p className="leading-7 text-slate-600">
            Manage platform users, oversee support operations,
            and monitor overall system activity from one place.
          </p>

        </div>

      </div>

    </DashboardLayout>
  )
}

function DashboardCard({ icon, title, description }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

      <div className="mb-4 inline-flex rounded-lg bg-purple-100 p-3 text-purple-600">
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

export default AdminDashboard
