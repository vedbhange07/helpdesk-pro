
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Ticket, User, Calendar } from 'lucide-react'

import DashboardLayout from '../../layouts/DashboardLayout'
import { getTicketById } from '../../services/ticketService'

function CustomerTicketDetails() {
  const { ticketId } = useParams()

  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchTicket = async () => {
      try {
        setLoading(true)
        setError('')

        const response = await getTicketById(ticketId)

        if (response.success && response.ticket) {
          setTicket(response.ticket)
        } else {
          setError('Unable to retrieve ticket details.')
        }
      } catch (error) {
        setError(
          error.response?.data?.message ||
          'Something went wrong while fetching ticket details.'
        )
      } finally {
        setLoading(false)
      }
    }

    fetchTicket()
  }, [ticketId])

  const getStatusStyle = (status) => {
    const styles = {
      open: 'bg-blue-100 text-blue-700',
      'in-progress': 'bg-yellow-100 text-yellow-700',
      resolved: 'bg-green-100 text-green-700',
      closed: 'bg-slate-200 text-slate-700',
    }

    return styles[status] || 'bg-slate-100 text-slate-700'
  }

  const getPriorityStyle = (priority) => {
    const styles = {
      low: 'bg-green-100 text-green-700',
      medium: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-red-100 text-red-700',
    }

    return styles[priority] || 'bg-slate-100 text-slate-700'
  }

  return (
  <DashboardLayout>
    <div className="mx-auto max-w-4xl px-6 py-12">

      <div className="mb-8 flex flex-wrap items-center gap-6">

        <Link
          to="/customer/tickets"
          className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft size={18} />
          Back to My Tickets
        </Link>

        <Link
          to="/customer/dashboard"
          className="text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          Back to Dashboard
        </Link>

      </div>

        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-slate-600">
              Loading ticket details...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6">
            <p className="text-red-700">{error}</p>
          </div>
        ) : ticket ? (
          <div className="space-y-6">

            <div className="rounded-xl border border-slate-200 bg-white p-8">

              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
                    <Ticket size={18} />
                    Support Ticket
                  </div>

                  <h2 className="text-2xl font-bold text-slate-900">
                    {ticket.title}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    Ticket ID: {ticket._id}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(ticket.status)}`}
                >
                  {ticket.status}
                </span>
              </div>

              <div className="border-t border-slate-200 pt-6">

                <h3 className="mb-3 font-semibold text-slate-900">
                  Description
                </h3>

                <p className="whitespace-pre-wrap leading-7 text-slate-600">
                  {ticket.description}
                </p>

              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-8">

              <h3 className="mb-6 text-lg font-bold text-slate-900">
                Ticket Information
              </h3>

              <div className="grid gap-6 sm:grid-cols-2">

                <div>
                  <p className="mb-2 text-sm text-slate-500">
                    Priority
                  </p>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getPriorityStyle(ticket.priority)}`}
                  >
                    {ticket.priority}
                  </span>
                </div>

                <div>
                  <p className="mb-2 text-sm text-slate-500">
                    Assigned Agent
                  </p>

                  <div className="flex items-center gap-2 text-slate-700">
                    <User size={17} />
                    {ticket.assignedAgent?.name || 'Not assigned yet'}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm text-slate-500">
                    Created At
                  </p>

                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar size={17} />
                    {new Date(ticket.createdAt).toLocaleString()}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-sm text-slate-500">
                    Last Updated
                  </p>

                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar size={17} />
                    {new Date(ticket.updatedAt).toLocaleString()}
                  </div>
                </div>

              </div>
            </div>

          </div>
        ) : null}

      </div>
    </DashboardLayout>
  )
}

export default CustomerTicketDetails
