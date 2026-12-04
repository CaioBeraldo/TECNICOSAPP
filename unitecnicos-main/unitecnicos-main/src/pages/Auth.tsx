import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Wrench, Mail, Lock, User, ShieldAlert, Building2, FileText, CheckCircle } from "lucide-react";

export default function Auth() {
  const [blocked, setBlocked] = useState(false);
  const [signupSuccess, setSignupSuccess] = useState(false);
  const [mode, setMode] = useState<"login" | "signup" | "forgot">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [documentType, setDocumentType] = useState<"cpf" | "cnpj">("cpf");
  const [documentNumber, setDocumentNumber] = useState("");
  const [loading, setLoading] = useState(false);

  const formatCPF = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 11);
    return d.replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  };

  const formatCNPJ = (v: string) => {
    const d = v.replace(/\D/g, "").slice(0, 14);
    return d.replace(/(\d{2})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1/$2").replace(/(\d{4})(\d{1,2})$/, "$1-$2");
  };

  const handleDocumentChange = (v: string) => {
    setDocumentNumber(documentType === "cpf" ? formatCPF(v) : formatCNPJ(v));
  };

  const isDocumentValid = () => {
    const digits = documentNumber.replace(/\D/g, "");
    return documentType === "cpf" ? digits.length === 11 : digits.length === 14;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (mode === "forgot") {
        const siteUrl = window.location.origin.includes('localhost') || window.location.origin.includes('preview')
          ? 'https://unitecnicos.lovable.app'
          : window.location.origin;
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${siteUrl}/reset-password`,
        });
        if (error) throw error;
        toast.success("E-mail de recuperação enviado! Verifique sua caixa de entrada.");
        setMode("login");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success("Login realizado com sucesso!");
      } else {
        if (!fullName.trim()) {
          toast.error("Informe seu nome completo");
          setLoading(false);
          return;
        }
        if (!companyName.trim()) {
          toast.error("Informe o nome da empresa");
          setLoading(false);
          return;
        }
        if (!isDocumentValid()) {
          toast.error(documentType === "cpf" ? "CPF deve ter 11 dígitos" : "CNPJ deve ter 14 dígitos");
          setLoading(false);
          return;
        }
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              company_name: companyName.trim(),
              document_type: documentType,
              document_number: documentNumber.replace(/\D/g, ""),
            },
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        // Notify admins of new signup
        supabase.functions.invoke("notify-new-signup", {
          body: {
            email,
            full_name: fullName.trim(),
            company_name: companyName.trim(),
            document_type: documentType,
            document_number: documentNumber.replace(/\D/g, ""),
          },
        }).catch(() => {});
        // Sign out so user doesn't enter the platform
        await supabase.auth.signOut();
        setSignupSuccess(true);
      }
    } catch (error: any) {
      const msg = error.message || "";
      if (msg.toLowerCase().includes("banned") || msg.toLowerCase().includes("user is banned")) {
        setBlocked(true);
        supabase.functions.invoke("notify-blocked-attempt", {
          body: { email },
        }).catch(() => {});
      } else {
        toast.error(msg || "Erro na autenticação");
      }
    } finally {
      setLoading(false);
    }
  };

  if (signupSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-green-500/20 text-green-600 flex items-center justify-center mx-auto">
            <CheckCircle size={28} />
          </div>
          <h1 className="text-xl font-bold text-foreground">Cadastro realizado com sucesso!</h1>
          <p className="text-sm text-muted-foreground">
            Aguarde a liberação do seu acesso por um administrador. Você será notificado por e-mail quando seu acesso for aprovado.
          </p>
          <button
            onClick={() => { setSignupSuccess(false); setMode("login"); }}
            className="w-full rounded-lg bg-muted text-muted-foreground font-semibold py-3 text-sm hover:opacity-80 transition-all"
          >
            Voltar ao login
          </button>
        </div>
      </div>
    );
  }

  if (blocked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="w-full max-w-sm space-y-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-destructive/20 text-destructive flex items-center justify-center mx-auto">
            <ShieldAlert size={28} />
          </div>
          <h1 className="text-xl font-bold text-foreground">Acesso Bloqueado</h1>
          <p className="text-sm text-muted-foreground">
            Seu acesso está bloqueado, entre em contato com o suporte para verificação.
          </p>
          <button
            onClick={() => setBlocked(false)}
            className="w-full rounded-lg bg-muted text-muted-foreground font-semibold py-3 text-sm hover:opacity-80 transition-all"
          >
            Voltar ao login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-primary text-primary-foreground flex items-center justify-center mx-auto">
            <Wrench size={28} />
          </div>
          <h1 className="text-xl font-bold text-foreground">Gestão de Atendimentos Unitech</h1>
          <p className="text-sm text-muted-foreground">
            {mode === "login" ? "Entre na sua conta" : mode === "signup" ? "Crie sua conta" : "Recupere sua senha"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <>
              <div className="relative">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Nome completo *"
                  required
                  className="w-full rounded-lg border-2 border-border bg-card pl-10 pr-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="relative">
                <Building2 size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={companyName}
                  onChange={e => setCompanyName(e.target.value)}
                  placeholder="Nome da empresa *"
                  required
                  className="w-full rounded-lg border-2 border-border bg-card pl-10 pr-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => { setDocumentType("cpf"); setDocumentNumber(""); }}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    documentType === "cpf"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  CPF
                </button>
                <button
                  type="button"
                  onClick={() => { setDocumentType("cnpj"); setDocumentNumber(""); }}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                    documentType === "cnpj"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  CNPJ
                </button>
              </div>

              <div className="relative">
                <FileText size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={documentNumber}
                  onChange={e => handleDocumentChange(e.target.value)}
                  placeholder={documentType === "cpf" ? "000.000.000-00 *" : "00.000.000/0000-00 *"}
                  required
                  className="w-full rounded-lg border-2 border-border bg-card pl-10 pr-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            </>
          )}

          <div className="relative">
            <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="E-mail"
              required
              className="w-full rounded-lg border-2 border-border bg-card pl-10 pr-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          {mode !== "forgot" && (
            <div className="relative">
              <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Senha"
                required
                minLength={6}
                className="w-full rounded-lg border-2 border-border bg-card pl-10 pr-4 py-3 text-sm text-card-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full touch-target rounded-lg bg-primary text-primary-foreground font-semibold py-4 text-base shadow-lg hover:shadow-xl active:scale-[0.98] transition-all disabled:opacity-60"
          >
            {loading ? "Aguarde..." : mode === "login" ? "Entrar" : mode === "signup" ? "Cadastrar" : "Enviar e-mail de recuperação"}
          </button>
        </form>

        {mode === "login" && (
          <button
            onClick={() => setMode("forgot")}
            className="block w-full text-center text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            Esqueci minha senha
          </button>
        )}

        <p className="text-center text-sm text-muted-foreground">
          {mode === "login" ? "Não tem conta?" : mode === "signup" ? "Já tem conta?" : "Lembrou a senha?"}{" "}
          <button
            onClick={() => setMode(mode === "signup" ? "login" : mode === "forgot" ? "login" : "signup")}
            className="text-primary font-semibold hover:underline"
          >
            {mode === "login" ? "Cadastre-se" : "Faça login"}
          </button>
        </p>
      </div>
    </div>
  );
}
