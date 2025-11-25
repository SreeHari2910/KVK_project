// Update App.tsx - Add UserRegistration route
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Trading from "./pages/Trading";
import Reports from "./pages/Reports";
import Invoices from "./pages/Invoices";
import NOCManager from "./pages/NOCManager";
import OrderCreation from "./pages/OrderCreation";
import DocumentRequirements from "./pages/DocumentRequirements";
import UserRegistration from "./components/UserRegistrationForm"; // Add this import
import DashboardLayout from "./components/DashboardLayout";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }
  
  return user ? <>{children}</> : <Navigate to="/" replace />;
};

const AppRoutes = () => {
  const { user } = useAuth();
  
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={
          <ProtectedRoute>
            <DashboardLayout><Dashboard /></DashboardLayout>
          </ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute>
            <DashboardLayout><Trading /></DashboardLayout>
          </ProtectedRoute>
        } />
        <Route path="/reports" element={
          <ProtectedRoute>
            <DashboardLayout><Reports /></DashboardLayout>
          </ProtectedRoute>
        } />
        <Route path="/invoices" element={
          <ProtectedRoute>
            <DashboardLayout><Invoices /></DashboardLayout>
          </ProtectedRoute>
        } />
        <Route path="/order-creation" element={
          <ProtectedRoute>
            <DashboardLayout><OrderCreation /></DashboardLayout>
          </ProtectedRoute>
        } />
        
        {/* Superadmin/Manager only routes */}
        {(user?.role === 'superadmin' || user?.role === 'manager') && (
          <>
            <Route path="/noc" element={
              <ProtectedRoute>
                <DashboardLayout><NOCManager /></DashboardLayout>
              </ProtectedRoute>
            } />
            <Route path="/user-registration" element={
              <ProtectedRoute>
                <DashboardLayout><UserRegistration /></DashboardLayout>
              </ProtectedRoute>
            } />
          </>
        )}
        
        {/* Client only routes */}
        {user?.role === 'admin' && (
          <Route path="/documents" element={
            <ProtectedRoute>
              <DashboardLayout><DocumentRequirements /></DashboardLayout>
            </ProtectedRoute>
          } />
        )}
        
        <Route path="/settings" element={
          <ProtectedRoute>
            <DashboardLayout><div className="text-center py-20"><h2 className="text-2xl font-bold text-muted-foreground">Settings page coming soon</h2></div></DashboardLayout>
          </ProtectedRoute>
        } />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;