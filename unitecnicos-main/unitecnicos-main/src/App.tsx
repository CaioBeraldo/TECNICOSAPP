import { useState, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import ResetPassword from "./pages/ResetPassword";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { KeyRound, Mail, ShieldAlert } from "lucide-react";

const queryClient = new QueryClient();

function LicenseExpiredScreen({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-destructive/15 text-destructive flex items-center justify-center mx-auto">
          <KeyRound size={32} />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-foreground">Licença Vencida</h1>
          <p className="text-sm text-muted-foreground">
            Sua licença expirou. Renove para continuar utilizando o sistema.
          </p>
        </div>
        <div className="bg-muted rounded-xl p-4 space-y-2">
          <p className="text-sm font-semibold text-foreground">Entre em contato para renovar:</p>
          <a
            href="mailto:leopradopa@gmail.com"
            className="flex items-center justify-center gap-2 text-sm text-primary font-semibold hover:underline"
          >
            <Mail size={16} />
            leopradopa@gmail.com
          </a>
        </div>
        <button
          onClick={onLogout}
          className="w-full rounded-lg bg-muted text-muted-foreground font-semibold py-3 text-sm hover:bg-accent transition-colors"
        >
          Voltar ao login
        </button>
      </div>
    </div>
  );
}

function PendingApprovalScreen({ onLogout }: { onLogout: () => void }) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-yellow-500/15 text-yellow-600 flex items-center justify-center mx-auto">
          <ShieldAlert size={32} />
        </div>
        <div className="space-y-2">
          <h1 className="text-xl font-bold text-foreground">Cadastro Pendente</h1>
          <p className="text-sm text-muted-foreground">
            Seu cadastro foi realizado com sucesso! Aguarde a aprovação de um administrador para acessar a plataforma.
          </p>
        </div>
        <div className="bg-muted rounded-xl p-4 space-y-2">
          <p className="text-sm font-semibold text-foreground">Dúvidas? Entre em contato:</p>
          <a
            href="mailto:leopradopa@gmail.com"
            className="flex items-center justify-center gap-2 text-sm text-primary font-semibold hover:underline"
          >
            <Mail size={16} />
            leopradopa@gmail.com
          </a>
        </div>
        <button
          onClick={onLogout}
          className="w-full rounded-lg bg-muted text-muted-foreground font-semibold py-3 text-sm hover:bg-accent transition-colors"
        >
          Voltar ao login
        </button>
      </div>
    </div>
  );
}

function ExpirationWarningDialog({ daysLeft, onClose }: { daysLeft: number; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60">
      <div className="w-full max-w-sm rounded-xl border bg-background p-6 shadow-xl space-y-4 text-center">
        <div className="w-14 h-14 rounded-2xl bg-yellow-500/15 text-yellow-600 flex items-center justify-center mx-auto">
          <ShieldAlert size={28} />
        </div>
        <h2 className="text-lg font-bold text-foreground">Atenção: Acesso Expirando</h2>
        <p className="text-sm text-muted-foreground">
          Seu acesso à plataforma expira em <span className="font-bold text-foreground">{daysLeft} {daysLeft === 1 ? "dia" : "dias"}</span>.
        </p>
        <p className="text-sm text-muted-foreground">
          Para renovar, entre em contato com o suporte:
        </p>
        <a
          href="mailto:leopradopa@gmail.com"
          className="flex items-center justify-center gap-2 text-sm text-primary font-semibold hover:underline"
        >
          <Mail size={16} />
          leopradopa@gmail.com
        </a>
        <button
          onClick={onClose}
          className="w-full rounded-lg bg-primary text-primary-foreground font-semibold py-3 text-sm hover:opacity-90 transition-opacity"
        >
          Entendi
        </button>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, signOut } = useAuth();
  const [licenseStatus, setLicenseStatus] = useState<"loading" | "valid" | "expired">("loading");
  const [approved, setApproved] = useState<"loading" | "yes" | "no">("loading");
  const [daysUntilExpiry, setDaysUntilExpiry] = useState<number | null>(null);
  const [showExpiryWarning, setShowExpiryWarning] = useState(false);

  useEffect(() => {
    if (!user) return;
    
    const checkApproval = async () => {
      const { data: profile } = await supabase
        .from("profiles")
        .select("approved")
        .eq("id", user.id)
        .maybeSingle();
      
      if (profile?.approved) {
        setApproved("yes");
      } else {
        const { data: roleData } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id)
          .eq("role", "admin")
          .maybeSingle();
        
        setApproved(roleData ? "yes" : "no");
      }
    };

    checkApproval();
  }, [user]);

  useEffect(() => {
    if (!user || approved !== "yes") return;
    
    const checkLicense = async () => {
      // Admins bypass license check
      const { data: roleData } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();
      
      if (roleData) {
        setLicenseStatus("valid");
        return;
      }

      // Check for active licenses
      const { data: licenses } = await supabase
        .from("licenses")
        .select("end_date, status")
        .eq("user_id", user.id)
        .eq("status", "active");

      if (!licenses || licenses.length === 0) {
        // No license = expired (blocked)
        setLicenseStatus("expired");
        return;
      }

      const now = new Date();
      // Find the license with the latest end_date
      let latestEnd: Date | null = null;
      for (const l of licenses) {
        const end = new Date(l.end_date);
        if (!latestEnd || end > latestEnd) latestEnd = end;
      }

      if (!latestEnd || latestEnd <= now) {
        setLicenseStatus("expired");
        return;
      }

      // Calculate days remaining
      const diffMs = latestEnd.getTime() - now.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      if (diffDays <= 5) {
        setDaysUntilExpiry(diffDays);
        setShowExpiryWarning(true);
      }

      setLicenseStatus("valid");
    };

    checkLicense();
  }, [user, approved]);

  if (loading || (user && (approved === "loading" || (approved === "yes" && licenseStatus === "loading")))) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</div>;
  }
  if (!user) return <Navigate to="/auth" replace />;
  if (approved === "no") return <PendingApprovalScreen onLogout={signOut} />;
  if (licenseStatus === "expired") return <LicenseExpiredScreen onLogout={signOut} />;
  return (
    <>
      {showExpiryWarning && daysUntilExpiry !== null && (
        <ExpirationWarningDialog daysLeft={daysUntilExpiry} onClose={() => setShowExpiryWarning(false)} />
      )}
      {children}
    </>
  );
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando...</div>;
  if (user) return <Navigate to="/" replace />;
  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/auth" element={<PublicRoute><Auth /></PublicRoute>} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
