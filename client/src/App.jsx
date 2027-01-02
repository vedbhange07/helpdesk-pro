
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Home from './pages/Home'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

import ProtectedRoute from './components/ProtectedRoute'

import CustomerDashboard from './pages/customer/CustomerDashboard'
import CustomerTickets from './pages/customer/CustomerTickets'

import AgentDashboard from './pages/agent/AgentDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'
import CreateTicket from './pages/customer/CreateTicket'
import CustomerTicketDetails from './pages/customer/CustomerTicketDetails'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Authenticated homepage */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Home />} />
        </Route>

        {/* Customer routes */}
        <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
          <Route
            path="/customer/dashboard"
            element={<CustomerDashboard />}
          />
          <Route
            path="/customer/tickets"
            element={<CustomerTickets />}
          />
          <Route
          path="/customer/create-ticket"
          element={<CreateTicket />}
       />
       <Route
        path="/customer/tickets/:ticketId"
        element={<CustomerTicketDetails />}
      />
        </Route>

        {/* Agent routes */}
        <Route element={<ProtectedRoute allowedRoles={['agent']} />}>
          <Route
            path="/agent/dashboard"
            element={<AgentDashboard />}
          />
        </Route>

        {/* Admin routes */}
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />
        </Route>

      </Routes>
    </BrowserRouter>
  )
}

export default App
