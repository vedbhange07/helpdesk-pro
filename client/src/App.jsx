
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Home from './pages/Home'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

import ProtectedRoute from './components/ProtectedRoute'

import CustomerDashboard from './pages/customer/CustomerDashboard'
import AgentDashboard from './pages/agent/AgentDashboard'
import AdminDashboard from './pages/admin/AdminDashboard'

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
