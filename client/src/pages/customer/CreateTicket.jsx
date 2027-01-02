
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DashboardLayout from '../../layouts/DashboardLayout'
import { createTicket } from '../../services/ticketService'

function CreateTicket() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }))
  }
  const handleSubmit = async (event) => {
  event.preventDefault()

  setLoading(true)
  setError('')
  setSuccess('')

  try {
    const response = await createTicket(formData)

    if (response.success) {
      setSuccess('Ticket created successfully!')

      setFormData({
        title: '',
        description: '',
        priority: 'medium',
      })

      setTimeout(() => {
        navigate('/customer/tickets')
      }, 1500)
    } else {
      setError(response.message || 'Unable to create ticket.')
    }
  } catch (error) {
    setError(
      error.response?.data?.message ||
      'Something went wrong while creating your ticket.'
    )
  } finally {
    setLoading(false)
  }
}

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-3xl px-6 py-12">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Create Support Ticket
          </h2>

          <p className="mt-2 text-slate-600">
            Describe your issue and our support team will assist you.
          </p>
        </div>

<form
  onSubmit={handleSubmit}
  className="space-y-6 rounded-xl border border-slate-200 bg-white p-8"
>
          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Ticket Title
            </label>

            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Example: Unable to access my account"
              minLength={5}
              maxLength={100}
              required
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Explain your issue in detail..."
              minLength={10}
              maxLength={2000}
              rows={6}
              required
              className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-slate-700">
              Priority
            </label>

            <select
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          {success && (
            <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Creating Ticket...' : 'Submit Ticket'}
          </button>

        </form>
      </div>
    </DashboardLayout>
  )
}

export default CreateTicket
