import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { Toaster } from "react-hot-toast"

import AdminLayout from "./layouts/AdminLayout"
import ProtectedRoute from "./components/admin/ProtectedRoute"

import AkiReportsPage from './pages/admin/AkiReportsPage';
import Dashboard from "./pages/admin/Dashboard"
import Users from "./pages/admin/Users"
import UsersGeneral from "./pages/admin/UsersGeneral"
import Recharges from "./pages/admin/Recharges"
import Withdrawals from "./pages/admin/Withdrawals"
import Transactions from "./pages/admin/Transactions"
import AdminCommissionsPage from "./pages/admin/commissions/AdminCommissionsPage"
import Notifications from "./pages/admin/Notifications"
import AdminGift from "./pages/admin/Gifts"
import Banks from "./pages/admin/Banks"
import AdminFinance from "./pages/admin/AdminFinance"
import AdminLogs from "./pages/admin/AdminLogs"
import AdminServiceRequests from "./pages/admin/partners/AdminServiceRequests"
import { AdminPartners } from "./pages/admin/AdminPartners"
import AdminKYCPage from "./pages/admin/kyc/AdminKYCPage"
import AdminLogin from "./pages/admin/Login"
import Agents from "./pages/admin/Agents"
import SubAgents from "./pages/admin/SubAgents"
import AkiDashboardPage from "./pages/admin/AkiAccountPage"
import CommissionSubAgentsPage from "./pages/admin/commissions/CommissionSubAgents";
import CommissionAgentsPage from "./pages/admin/commissions/CommissionAgents";
import EmateaWalletPage from "./pages/admin/EmateaWalletPage";
import ClientCommissionsPage from "./pages/admin/ClientCommissionsPage";
import SubAgentSalariesPage from "./pages/admin/SubAgentSalariesPage";
import SalesAndCommissionsReport from "./pages/SalesAndCommissionsReport";
import Calendar from "./pages/admin/Calendar";
import ExchangeRatesPage from "./pages/admin/ExchangeRatesPage"
import Clients from "./pages/admin/Clients"
import SalesSettingsPage from "./pages/SalesSettingsPage";
import AkiOrderQueryPage from "./pages/admin/AkiOrderQueryPage";
import CommissionsPage from "./pages/admin/commissions/CommissionsPage"
import OperationsPage from "./pages/admin/OperationsPage"
import FinancesPage from "./pages/admin/FinancesPage"
import DetailedSalesReport from "./pages/admin/DetailedSalesReport";
import FiveLinesPage from "./pages/admin/FiveLinesPage"
import SettingsPage from "./pages/admin/SettingsPage" 
import AkiProductsPage from "./pages/admin/AkiProductsPage";
import SupportSettingsPage from "./pages/admin/SupportSettingsPage";

import AdministratorsPage from "./pages/admin/Administrators";

import AdminAccountDeletion from "./pages/admin/AdminAccountDeletion"

import AdminChatPage from "./pages/admin/AdminChatPage";
import PermissionRoute from "./components/admin/PermissionRoute";

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          success: {
            style: {
              background: "#ecfdf5",
              color: "#065f46",
              border: "1px solid #10b981",
              fontWeight: "500",
            },
          },
          error: {
            style: {
              background: "#fef2f2",
              color: "#991b1b",
              border: "1px solid #ef4444",
              fontWeight: "500",
            },
          },
        }}
      />

      <Routes>
        {/* LOGIN */}
        <Route path="/login" element={<AdminLogin />} />

        {/* ADMIN PROTECTED */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <AdminLayout />
            </ProtectedRoute>
          }
        >

          <Route
            path="/admin/account-deletion"
            element={
              <ProtectedRoute>
                <AdminAccountDeletion />
              </ProtectedRoute>
           }
         />
          {/* DASHBOARD */}
          <Route index element={<Dashboard />} />

          {/* CORE */}
          <Route path="users" element={<Users />} />
          <Route path="usersgeneral" element={<UsersGeneral />} />
          <Route path="clients" element={<Clients />} />
          <Route path="recharges" element={<Recharges />} />
          <Route path="withdrawals" element={<Withdrawals />} />
          <Route path="banks" element={<Banks />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="commissions" element={<CommissionsPage />} />
          <Route path="commissions" element={<AdminCommissionsPage />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="gift" element={<AdminGift />} />
          <Route path="finance" element={<AdminFinance />} />
          <Route path="exchange-rates" element={<ExchangeRatesPage />} />
          <Route path="logs" element={<AdminLogs />} />
          <Route path="partners" element={<AdminPartners />} />
          <Route path="kyc" element={<AdminKYCPage />} />
          <Route path="agents" element={<Agents />} />
          <Route path="subagents" element={<SubAgents />} />
          <Route path="sales-settings" element={<SalesSettingsPage />} />
          <Route path="/admin/sub-agents/salaries" element={<SubAgentSalariesPage />} />
          <Route path="/admin/reports/sales-commissions" element={<SalesAndCommissionsReport />} />
          <Route path="operations" element={<OperationsPage />} />
          <Route path="finances" element={<FinancesPage />} />
          <Route path="reports/detailed-sales" element={<DetailedSalesReport />} />
          <Route path="5linhas" element={<FiveLinesPage />} />
          <Route path="settings" element={<SettingsPage />} />

          <Route path="support-settings" element={<SupportSettingsPage />} />
          
          {/* CORRIGIDO: Removido o prefixo /admin/ absoluto */}
          <Route path="commissions/sub-agents" element={<CommissionSubAgentsPage />} />
          <Route path="commissions/agents" element={<CommissionAgentsPage />} />
          <Route path="wallet" element={<EmateaWalletPage />} />
          <Route path="commissions/clients" element={<ClientCommissionsPage />} />

          <Route
            path="administrators"
            element={<AdministratorsPage />}
          />

          <Route
            path="chat"
            element={
          <PermissionRoute module="admin-chat">
         <AdminChatPage />
       </PermissionRoute>
      }
    />

          <Route path="commissions/calendar" element={<Calendar />} />

          <Route path="aki/order-query" element={<AkiOrderQueryPage />} />
          
          {/* CONTA 5LINHAS / AKI */}
          <Route path="aki" element={<AkiDashboardPage />} />
          <Route path="aki" element={<AkiDashboardPage />} />
          <Route path="aki/reports" element={<AkiReportsPage />} />
          <Route path="aki/products" element={<AkiProductsPage />} />

          {/* SERVICES */}
          <Route path="services" element={<AdminServiceRequests />} />
        </Route>

        {/* FALLBACK */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}