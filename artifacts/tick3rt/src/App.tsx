import Support from "./pages/Support";

import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import { FollowProvider } from "@/contexts/FollowContext";
import { WaitlistProvider } from "@/contexts/WaitlistContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index";
import Events from "./pages/Events";
import CreateEvent from "./pages/CreateEvent";
import Marketplace from "./pages/Marketplace";
import Auth from "./pages/Auth";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import OAuthCallback from "./pages/OAuthCallback";
import EventDetail from "./pages/EventDetail";
import UserDashboard from "./pages/UserDashboard";
import Vault from "./pages/Vault";
import OrganizerDashboard from "./pages/OrganizerDashboard";
import UpgradeToOrganizer from "./pages/UpgradeToOrganizer";
import NotFound from "./pages/NotFound";
import DeveloperPortal from "./pages/DeveloperPortal";
import UsernameMarketplace from "./pages/UsernameMarketplace";
import GiftCards from "./pages/GiftCards";
import MerchantDashboard from "./pages/MerchantDashboard";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <FollowProvider>
            <WaitlistProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/events" element={<Events />} />
              <Route path="/support" element={<ProtectedRoute><Support /></ProtectedRoute>} />
              <Route path="/marketplace" element={<Marketplace />} />
              <Route path="/marketplace/usernames" element={<UsernameMarketplace />} />
              <Route path="/marketplace/gift-cards-vouchers" element={<GiftCards />} />
              <Route path="/merchants" element={<MerchantDashboard />} />
              <Route path="/auth" element={<Auth />} />
              <Route path="/auth/callback" element={<OAuthCallback />} />
              <Route path="/auth/error" element={<Navigate to="/auth?oauth=failed" replace />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/verify-email" element={<VerifyEmail />} />
              <Route path="/event/:id" element={<EventDetail />} />
              <Route path="/upgrade-to-organizer" element={<UpgradeToOrganizer />} />
              <Route path="/developers" element={<DeveloperPortal />} />
              
              <Route 
                path="/dashboard" 
                element={
                  <ProtectedRoute>
                    <UserDashboard />
                  </ProtectedRoute>
                } 
              />

              <Route 
                path="/vault" 
                element={
                  <ProtectedRoute>
                    <Vault />
                  </ProtectedRoute>
                } 
              />
              
              <Route 
                path="/organizer-dashboard" 
                element={
                  <ProtectedRoute requireOrganizer>
                    <OrganizerDashboard />
                  </ProtectedRoute>
                } 
              />
              <Route 
                path="/create-event" 
                element={
                  <ProtectedRoute requireOrganizer>
                    <CreateEvent />
                  </ProtectedRoute>
                } 
              />
              
              <Route path="*" element={<NotFound />} />
            </Routes>
            </WaitlistProvider>
            </FollowProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
