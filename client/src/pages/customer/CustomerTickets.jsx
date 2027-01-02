
import { useEffect, useState } from 'react'
import { Ticket, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'

import DashboardLayout from '../../layouts/DashboardLayout'
import { getMyTickets } from '../../services/ticketService'

function CustomerTickets() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchTickets = async (page) => {
    try {
      setLoading(true)
      setError('')

      const response = await getMyTickets(page)

      if (response.success) {
        setTickets(response.tickets)
        setCurrentPage(response.currentPage)
        setTotalPages(response.totalPages || 1)
      } else {
        setError('Unable to retrieve your tickets.')
      }
    } catch (error) {
      setError(
        error.response?.data?.message ||
        'Something went wrong while fetching tickets.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTickets(currentPage)
  }, [currentPage])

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

      <div className="mx-auto max-w-6xl px-6 py-12">

        
<div className="mb-8 flex flex-wrap items-center justify-between gap-4">
  <div>
    <h2 className="text-3xl font-bold text-slate-900">
      My Tickets
    </h2>

    <p className="mt-2 text-slate-600">
      View and track your support requests.
    </p>
  </div>

  <div className="flex items-center gap-3">

    <button
      onClick={() => fetchTickets(currentPage)}
      disabled={loading}
      className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
    >
      <RefreshCw size={16} />
      Refresh
    </button>

    <Link
      to="/customer/create-ticket"
      className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
    >
      <Ticket size={16} />
      Create New Ticket
    </Link>

  </div>
</div>


        {loading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <p className="text-slate-600">
              Loading your tickets...
            </p>
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6">
            <p className="text-red-700">{error}</p>
          </div>
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">

  <Ticket className="mx-auto mb-4 text-slate-400" size={40} />

  <h3 className="text-lg font-semibold text-slate-900">
    No tickets found
  </h3>

  <p className="mt-2 text-sm text-slate-600">
    You haven't created any support tickets yet.
  </p>

  <Link
    to="/customer/create-ticket"
    className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
  >
    <Ticket size={16} />
    Create Your First Ticket
  </Link>

</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">

            <table className="w-full text-left text-sm">

              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-6 py-4 font-semibold">Ticket</th>
                  <th className="px-6 py-4 font-semibold">Priority</th>
                  <th className="px-6 py-4 font-semibold">Status</th>
                  <th className="px-6 py-4 font-semibold">Assigned Agent</th>
                  <th className="px-6 py-4 font-semibold">Created</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">

                {tickets.map((ticket) => (
                  <tr key={ticket._id} className="hover:bg-slate-50">

                    <td className="px-6 py-4">
                      <Link
                        to={`/customer/tickets/${ticket._id}`}
                        className="font-semibold text-blue-600 hover:text-blue-800 hover:underline"
                      >
                        {ticket.title}
                      </Link>

                      <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                        {ticket.description}
                      </p>
                    </td>

                    <td className="px-6 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getPriorityStyle(ticket.priority)}`}>
                        {ticket.priority}
                      </span>
                    </td>

                    <td className="px-6 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(ticket.status)}`}>
                        {ticket.status}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-slate-600">
                      {ticket.assignedAgent?.name || 'Unassigned'}
                    </td>

                    <td className="px-6 py-4 text-slate-600">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

        {!loading && !error && totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">

            <p className="text-sm text-slate-600">
              Page {currentPage} of {totalPages}
            </p>

            <div className="flex gap-3">

              <button
                onClick={() => setCurrentPage((page) => page - 1)}
                disabled={currentPage === 1}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>

              <button
                onClick={() => setCurrentPage((page) => page + 1)}
                disabled={currentPage === totalPages}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>

            </div>

          </div>
        )}

      </div>

    </DashboardLayout>
  )
}

export default CustomerTickets
