import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './common/components/Layout'
import ChatPage from './features/chat/ChatPage'
import ConversationsPage from './features/conversation/ConversationsPage'
import DashboardPage from './features/dashboard/DashboardPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/chat" replace />} />
        <Route path="chat" element={<ChatPage />} />
        <Route path="conversations" element={<ConversationsPage />} />
        <Route path="dashboard" element={<DashboardPage />} />
      </Route>
    </Routes>
  )
}
