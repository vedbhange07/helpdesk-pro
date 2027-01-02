
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { ArrowLeft, Ticket, User, Calendar, Copy, Check } from 'lucide-react'
import DashboardLayout from '../../layouts/DashboardLayout'
import { getTicketById } from '../../services/ticketService'

function CustomerTicketDetails() {
  const { ticketId } = useParams()

  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const handleCopyTicketId = async () => {
  try {
    await navigator.clipboard.writeText(ticket._id)
    setCopied(true)

    setTimeout(() => {
      setCopied(false)
    }, 2000)
  } catch (error) {
    console.error('Failed to copy Ticket ID:', error)
  }
}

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
            <div className="mb-8">
        <p className="mb-2 text-sm font-medium text-blue-600">
          CUSTOMER SUPPORT
        </p>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Ticket Details
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View your support request and track its progress.
        </p>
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

            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow duration-200 hover:shadow-md">

              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
                    <Ticket size={18} />
                    Support Ticket
                  </div>

                  <h2 className="text-2xl font-bold text-slate-900">
                    {ticket.title}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <p className="text-xs text-slate-500">
                      Ticket Reference:
                    </p>

                    <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-xs font-medium text-slate-700">
                      #{ticket._id}
                    </span>

                    <button
                      onClick={handleCopyTicketId}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-50"
                    >
                      {copied ? <Check size={14} /> : <Copy size={14} />}
                      {copied ? 'Copied!' : 'Copy ID'}
                    </button>
                  </div>
                </div>

                <span
                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getStatusStyle(ticket.status)}`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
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

              <div className="grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 text-sm text-slate-500">
                    Priority
                  </p>

                  <span
                    className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${getPriorityStyle(ticket.priority)}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
                    {ticket.priority}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 text-sm text-slate-500">
                    Assigned Agent
                  </p>

                  <div className="flex items-center gap-2 text-slate-700">
                    <User size={17} />
                    {ticket.assignedAgent?.name || 'Not assigned yet'}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="mb-2 text-sm text-slate-500">
                    Created At
                  </p>

                  <div className="flex items-center gap-2 text-slate-700">
                    <Calendar size={17} />
                    {new Date(ticket.createdAt).toLocaleString()}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-4">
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
                        {/* Ticket Activity Timeline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

              <h3 className="mb-6 text-lg font-bold text-slate-900">
                Ticket Activity
              </h3>

              <div className="relative ml-2 space-y-6 border-l-2 border-slate-200 pl-6">

                {/* Ticket Created */}
                <div className="relative">
                  <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-blue-100 ring-4 ring-white">
                    <span className="h-2 w-2 rounded-full bg-blue-600" />
                  </span>

                  <h4 className="text-sm font-semibold text-slate-900">
                    Ticket Created
                  </h4>

                  <p className="mt-1 text-sm text-slate-500">
                    Your support request was successfully submitted.
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {new Date(ticket.createdAt).toLocaleString()}
                  </p>
                </div>
                {/* Assigned Agent */}
                      {ticket.assignedAgent && (
                        <div className="relative">
                          <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-purple-100 ring-4 ring-white">
                            <span className="h-2 w-2 rounded-full bg-purple-600" />
                          </span>

                          <h4 className="text-sm font-semibold text-slate-900">
                            Assigned Agent
                          </h4>

                          <p className="mt-1 text-sm text-slate-500">
                            Your ticket is currently assigned to {ticket.assignedAgent.name}.
                          </p>
                        </div>
                      )}

                {/* Current Status */}
                <div className="relative">
                  <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-green-100 ring-4 ring-white">
                    <span className="h-2 w-2 rounded-full bg-green-600" />
                  </span>

                  <h4 className="text-sm font-semibold text-slate-900">
                    Current Status: <span className="capitalize">{ticket.status}</span>
                  </h4>

                  <p className="mt-1 text-sm text-slate-500">
                    {ticket.status === 'open' &&
                      'Your support request has been received and is awaiting attention.'}

                    {ticket.status === 'in-progress' &&
                      'An agent is currently working on your support request.'}

                    {ticket.status === 'resolved' &&
                      'Your support request has been successfully resolved.'}

                    {ticket.status === 'closed' &&
                      'This support ticket has been closed.'}
                  </p>
                </div>

                {/* Last Updated */}
                <div className="relative">
                  <span className="absolute -left-[31px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-slate-200 ring-4 ring-white">
                    <span className="h-2 w-2 rounded-full bg-slate-600" />
                  </span>

                  <h4 className="text-sm font-semibold text-slate-900">
                    Last Updated
                  </h4>

                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(ticket.updatedAt).toLocaleString()}
                  </p>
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
