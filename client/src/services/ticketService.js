
import api from './api'

// Get tickets belonging to the logged-in customer
export const getMyTickets = async (page = 1) => {
  const response = await api.get('/tickets/my-tickets', {
    params: { page },
  })

  return response.data
}

// Create a new support ticket
export const createTicket = async (ticketData) => {
  const response = await api.post('/tickets/', ticketData)

  return response.data
}

// Get a single ticket by ID
export const getTicketById = async (ticketId) => {
  const response = await api.get(`/tickets/${ticketId}`)

  return response.data
}
