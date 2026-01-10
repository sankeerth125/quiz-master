import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";

// Pages
import Home from "@/pages/Home";
import Dashboard from "@/pages/Dashboard";
import NamespaceDetails from "@/pages/NamespaceDetails";
import ExamHall from "@/pages/ExamHall";
import ExamReview from "@/pages/ExamReview";
import Admin from "@/pages/Admin";
import AdminNamespace from "@/pages/AdminNamespace";
import AdminMockSet from "@/pages/AdminMockSet";
import UserManagement from "@/pages/UserManagement";
import PaymentCallback from "@/pages/PaymentCallback";

function Router() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="flex items-center justify-center min-h-screen">Loading application...</div>;
  }

  return (
    <Switch>
      {/* Public / Landing */}
      <Route path="/">
        <Layout><Home /></Layout>
      </Route>
      
      {/* User Dashboard */}
      <Route path="/dashboard">
        <Layout><Dashboard /></Layout>
      </Route>

      <Route path="/namespace/:id">
        <Layout><NamespaceDetails /></Layout>
      </Route>

      {/* Exam Interface (No Layout, Fullscreen) */}
      <Route path="/exam/:attemptId" component={ExamHall} />

      {/* Exam Review */}
      <Route path="/exam/:attemptId/review">
        <Layout><ExamReview /></Layout>
      </Route>

      {/* Payment Callback */}
      <Route path="/payment-callback" component={PaymentCallback} />

      {/* Admin Routes */}
      {(user?.role === "admin" || user?.role === "masterAdmin") && (
        <>
          <Route path="/admin">
            <Layout><Admin /></Layout>
          </Route>
          <Route path="/admin/namespace/:id">
            <Layout><AdminNamespace /></Layout>
          </Route>
          <Route path="/admin/mock-set/:id">
            <Layout><AdminMockSet /></Layout>
          </Route>
        </>
      )}

      {/* Master Admin Only */}
      {user?.role === "masterAdmin" && (
        <Route path="/admin/users">
          <Layout><UserManagement /></Layout>
        </Route>
      )}

      {/* Fallback */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
