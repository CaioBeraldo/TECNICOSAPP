import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Database, Users, Wifi, AlertTriangle, Trophy, KeyRound, Plus, Pencil, X, Save, Award, Clock, LogIn, Trash2, Ban, ShieldCheck, CheckCircle, XCircle } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { format, isBefore, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Database as DB } from "@/integrations/supabase/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type AdminTab = "banco" | "online" | "log" | "ranking" | "licencas";

interface Profile {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  approved: boolean;
  company_name?: string;
  document_type?: string;
  document_number?: string;
}

interface Presence {
  user_id: string;
  is_online: boolean;
  last_seen_at: string;
}

interface AuditLog {
  id: string;
  action: string;
  table_name: string;
  user_id: string;
  record_id: string | null;
  old_data: any;
  new_data: any;
  created_at: string;
}

interface RankingEntry {
  user_id: string;
  email: string;
  full_name: string;
  count: number;
}

interface UserStats {
  user_id: string;
  login_count: number;
  total_online_minutes: number;
}

type RankingSubTab = "contribuicoes" | "conexoes" | "tempo";

interface License {
  id: string;
  user_id: string;
  company_name: string;
  plan_name: string;
  monthly_value: number;
  status: string;
  start_date: string;
  end_date: string;
  notes: string;
  created_at: string;
  email?: string;
  full_name?: string;
}

type AppRole = DB["public"]["Enums"]["app_role"];

const AdminPanel = () => {
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState<AdminTab>("banco");
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [presence, setPresence] = useState<(Presence & { email?: string; full_name?: string })[]>([]);
  const [logs, setLogs] = useState<(AuditLog & { email?: string })[]>([]);
  const [ranking, setRanking] = useState<RankingEntry[]>([]);
  const [statsRanking, setStatsRanking] = useState<(UserStats & { email: string; full_name: string })[]>([]);
  const [rankingSubTab, setRankingSubTab] = useState<RankingSubTab>("contribuicoes");
  const [licenses, setLicenses] = useState<License[]>([]);
  const [activeLicensesByUser, setActiveLicensesByUser] = useState<Record<string, License>>({});
  const [loading, setLoading] = useState(false);
  const [showAddLicense, setShowAddLicense] = useState(false);
  const [editingLicense, setEditingLicense] = useState<License | null>(null);
  const [newLicense, setNewLicense] = useState({ user_id: "", company_name: "", plan_name: "Mensal", monthly_value: "", end_date: "", notes: "" });
  const [editingProfile, setEditingProfile] = useState<string | null>(null);
  const [editProfileData, setEditProfileData] = useState({ full_name: "", email: "" });
  const [userRoles, setUserRoles] = useState<Record<string, AppRole>>({}); 
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<AppRole>("user");
  const [approvingUser, setApprovingUser] = useState<string | null>(null);
  const [approvalPlan, setApprovalPlan] = useState<string>("Mensal");
  const [changingPlanUser, setChangingPlanUser] = useState<string | null>(null);
  const [changePlanValue, setChangePlanValue] = useState<string>("Mensal");
  const [techDetail, setTechDetail] = useState<{ name: string; email: string } | null>(null);
  const [techRecords, setTechRecords] = useState<Array<{ id: string; created_at: string; date: string; equipment_type: string; manufacturer_name: string; model_name: string; problem: string }>>([]);
  const [techLoading, setTechLoading] = useState(false);

  const openTechDetail = async (r: RankingEntry) => {
    setTechDetail({ name: r.full_name || r.email, email: r.email });
    setTechLoading(true);
    const { data } = await supabase
      .from("service_records")
      .select("id, created_at, date, equipment_type, manufacturer_name, model_name, problem")
      .eq("user_id", r.user_id)
      .eq("active", true)
      .order("created_at", { ascending: false });
    setTechRecords((data as any) || []);
    setTechLoading(false);
  };

  useEffect(() => {
    if (tab === "banco") { loadProfiles(); loadUserRoles(); loadCurrentLicenses(); }
    else if (tab === "online") loadOnline();
    else if (tab === "log") loadLogs();
    else if (tab === "ranking") loadRanking();
    else if (tab === "licencas") { loadLicenses(); loadProfiles(); loadCurrentLicenses(); }
  }, [tab]);

  const loadProfiles = async () => {
    setLoading(true);
    const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
    setProfiles(data || []);
    setLoading(false);
  };

  const loadUserRoles = async () => {
    const { data } = await supabase.from("user_roles").select("user_id, role");
    const map: Record<string, AppRole> = {};
    (data || []).forEach(r => { map[r.user_id] = r.role; });
    setUserRoles(map);
  };

  const loadCurrentLicenses = async () => {
    const { data, error } = await supabase
      .from("licenses")
      .select("*")
      .eq("status", "active")
      .order("end_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Erro ao carregar planos ativos:", error);
      setActiveLicensesByUser({});
      return;
    }

    const map: Record<string, License> = {};
    (data || []).forEach((license: any) => {
      if (!map[license.user_id]) map[license.user_id] = license;
    });
    setActiveLicensesByUser(map);
  };

  const handleEditProfile = (p: Profile) => {
    setEditingProfile(p.id);
    setEditProfileData({ full_name: p.full_name, email: p.email });
  };

  const handleSaveProfile = async (id: string) => {
    await supabase.from("profiles").update({
      full_name: editProfileData.full_name,
      email: editProfileData.email,
    }).eq("id", id);
    setEditingProfile(null);
    loadProfiles();
  };

  const handleSaveRole = async (userId: string) => {
    const currentRole = userRoles[userId];
    if (currentRole) {
      if (selectedRole === currentRole) {
        setEditingRole(null);
        return;
      }
      await supabase.from("user_roles").update({ role: selectedRole }).eq("user_id", userId);
    } else {
      await supabase.from("user_roles").insert({ user_id: userId, role: selectedRole });
    }
    setEditingRole(null);
    loadUserRoles();
  };

  const [bannedUsers, setBannedUsers] = useState<Set<string>>(new Set());
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const handleDeleteUser = async (userId: string, email: string) => {
    if (!confirm(`Tem certeza que deseja EXCLUIR permanentemente a conta de ${email}? Esta ação não pode ser desfeita.`)) return;
    setActionLoading(userId);
    try {
      const res = await supabase.functions.invoke("manage-user", {
        body: { action: "delete", user_id: userId },
      });
      if (res.error) throw res.error;
      loadProfiles();
      loadUserRoles();
    } catch (err: any) {
      alert("Erro ao excluir: " + (err.message || err));
    }
    setActionLoading(null);
  };

  const handleToggleBan = async (userId: string, isBanned: boolean) => {
    const action = isBanned ? "unban" : "ban";
    const label = isBanned ? "desbloquear" : "bloquear";
    if (!confirm(`Deseja ${label} o acesso deste usuário?`)) return;
    setActionLoading(userId);
    try {
      const res = await supabase.functions.invoke("manage-user", {
        body: { action, user_id: userId },
      });
      if (res.error) throw res.error;
      setBannedUsers(prev => {
        const next = new Set(prev);
        if (isBanned) next.delete(userId);
        else next.add(userId);
        return next;
      });
    } catch (err: any) {
      alert("Erro: " + (err.message || err));
    }
    setActionLoading(null);
  };

  const getPlanEndDate = (plan: string, startDate: Date): Date => {
    const d = new Date(startDate);
    switch (plan) {
      case "Mensal": d.setMonth(d.getMonth() + 1); break;
      case "Trimestral": d.setMonth(d.getMonth() + 3); break;
      case "Semestral": d.setMonth(d.getMonth() + 6); break;
      case "Anual": d.setFullYear(d.getFullYear() + 1); break;
      case "Vitalício": d.setFullYear(d.getFullYear() + 100); break;
    }
    return d;
  };

  const handleApproveWithPlan = async (userId: string) => {
    setActionLoading(userId);
    try {
      const selectedPlan = approvalPlan;
      const now = new Date();
      const endDate = getPlanEndDate(selectedPlan, now);
      const profile = profiles.find(p => p.id === userId);

      // Approve user
      await supabase.from("profiles").update({ approved: true }).eq("id", userId);

      // Create license
      const { data: insertedLicense, error: insertErr } = await supabase.from("licenses").insert({
        user_id: userId,
        company_name: profile?.company_name || "",
        plan_name: selectedPlan,
        monthly_value: 0,
        start_date: now.toISOString(),
        end_date: endDate.toISOString(),
        status: "active",
        notes: "",
      }).select("*").single();
      if (insertErr) throw insertErr;
      if (insertedLicense) setActiveLicensesByUser(prev => ({ ...prev, [userId]: insertedLicense as License }));

      setApprovingUser(null);
      setApprovalPlan("Mensal");
      loadProfiles();
      loadCurrentLicenses();
    } catch (err: any) {
      alert("Erro: " + (err.message || err));
    }
    setActionLoading(null);
  };

  const handleChangePlan = async (userId: string) => {
    setActionLoading(userId);
    try {
      const selectedPlan = changePlanValue;
      const now = new Date();
      const endDate = getPlanEndDate(selectedPlan, now);
      const profile = profiles.find(p => p.id === userId);

      // Deactivate existing active licenses
      const { error: cancelErr } = await supabase
        .from("licenses")
        .update({ status: "canceled" })
        .eq("user_id", userId)
        .eq("status", "active");
      if (cancelErr) throw cancelErr;

      // Create new license with new plan
      const { data: insertedLicense, error: insertErr } = await supabase.from("licenses").insert({
        user_id: userId,
        company_name: profile?.company_name || "",
        plan_name: selectedPlan,
        monthly_value: 0,
        start_date: now.toISOString(),
        end_date: endDate.toISOString(),
        status: "active",
        notes: `Plano alterado para ${selectedPlan}`,
      }).select("*").single();
      if (insertErr) throw insertErr;
      if (insertedLicense) setActiveLicensesByUser(prev => ({ ...prev, [userId]: insertedLicense as License }));

      setChangingPlanUser(null);
      setChangePlanValue("Mensal");
      await loadProfiles();
      await loadCurrentLicenses();
      if (tab === "licencas") await loadLicenses();
      alert(`Plano alterado para ${selectedPlan} com sucesso.`);
    } catch (err: any) {
      alert("Erro ao alterar plano: " + (err.message || err));
    }
    setActionLoading(null);
  };

  const handleRevokeApproval = async (userId: string) => {
    if (!confirm("Deseja revogar aprovação deste usuário?")) return;
    setActionLoading(userId);
    try {
      await supabase.from("profiles").update({ approved: false }).eq("id", userId);
      loadProfiles();
    } catch (err: any) {
      alert("Erro: " + (err.message || err));
    }
    setActionLoading(null);
  };

  const loadOnline = async () => {
    setLoading(true);
    const { data: presenceData } = await supabase.from("user_presence").select("*");
    const { data: profilesData } = await supabase.from("profiles").select("id, email, full_name");
    
    const profileMap = new Map((profilesData || []).map(p => [p.id, p]));
    const merged = (presenceData || []).map(p => ({
      ...p,
      email: profileMap.get(p.user_id)?.email || "",
      full_name: profileMap.get(p.user_id)?.full_name || "",
    }));
    // Sort: online first, then by last_seen
    merged.sort((a, b) => {
      if (a.is_online !== b.is_online) return a.is_online ? -1 : 1;
      return new Date(b.last_seen_at).getTime() - new Date(a.last_seen_at).getTime();
    });
    setPresence(merged);
    setLoading(false);
  };

  const loadLogs = async () => {
    setLoading(true);
    const { data: logsData } = await supabase
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    const { data: profilesData } = await supabase.from("profiles").select("id, email");
    const profileMap = new Map((profilesData || []).map(p => [p.id, p.email]));
    const merged = (logsData || []).map(l => ({
      ...l,
      email: profileMap.get(l.user_id) || l.user_id,
    }));
    setLogs(merged);
    setLoading(false);
  };

  const loadRanking = async () => {
    setLoading(true);
    // Count service_records per user
    const { data: records } = await supabase
      .from("service_records")
      .select("user_id")
      .eq("active", true);
    const { data: profilesData } = await supabase.from("profiles").select("id, email, full_name");
    const { data: statsData } = await supabase.from("user_stats").select("*");
    
    const countMap = new Map<string, number>();
    (records || []).forEach(r => {
      if (r.user_id) countMap.set(r.user_id, (countMap.get(r.user_id) || 0) + 1);
    });

    const profileMap = new Map((profilesData || []).map(p => [p.id, p]));
    const entries: RankingEntry[] = Array.from(countMap.entries())
      .map(([uid, count]) => ({
        user_id: uid,
        email: profileMap.get(uid)?.email || uid,
        full_name: profileMap.get(uid)?.full_name || "",
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const statsMerged = (statsData || []).map((s: any) => ({
      ...s,
      email: profileMap.get(s.user_id)?.email || "",
      full_name: profileMap.get(s.user_id)?.full_name || "",
    }));

    setRanking(entries);
    setStatsRanking(statsMerged);
    setLoading(false);
  };

  const loadLicenses = async () => {
    setLoading(true);
    const { data: licensesData } = await supabase.from("licenses").select("*").order("end_date", { ascending: true });
    const { data: profilesData } = await supabase.from("profiles").select("id, email, full_name");
    const profileMap = new Map((profilesData || []).map(p => [p.id, p]));
    const merged = (licensesData || []).map((l: any) => ({
      ...l,
      email: profileMap.get(l.user_id)?.email || "",
      full_name: profileMap.get(l.user_id)?.full_name || "",
    }));
    setLicenses(merged);
    setLoading(false);
  };

  const handleAddLicense = async () => {
    if (!newLicense.user_id || !newLicense.end_date) return;
    await supabase.from("licenses").insert({
      user_id: newLicense.user_id,
      company_name: newLicense.company_name,
      plan_name: newLicense.plan_name,
      monthly_value: parseFloat(newLicense.monthly_value) || 0,
      end_date: new Date(newLicense.end_date).toISOString(),
      notes: newLicense.notes,
      status: "active",
    });
    setNewLicense({ user_id: "", company_name: "", plan_name: "Mensal", monthly_value: "", end_date: "", notes: "" });
    setShowAddLicense(false);
    loadLicenses();
  };

  const handleEditLicense = async () => {
    if (!editingLicense) return;
    try {
      const { error } = await supabase.from("licenses").update({
        company_name: editingLicense.company_name,
        plan_name: editingLicense.plan_name,
        monthly_value: editingLicense.monthly_value,
        end_date: new Date(editingLicense.end_date).toISOString(),
        notes: editingLicense.notes,
        status: editingLicense.status,
      }).eq("id", editingLicense.id);
      if (error) throw error;
      setEditingLicense(null);
      await loadLicenses();
      await loadCurrentLicenses();
    } catch (err: any) {
      alert("Erro ao salvar licença: " + (err.message || err));
    }
  };

  // Realtime for online tab
  useEffect(() => {
    if (tab !== "online") return;
    const channel = supabase
      .channel("admin-presence")
      .on("postgres_changes", { event: "*", schema: "public", table: "user_presence" }, () => {
        loadOnline();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [tab]);

  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: "banco", label: "Banco de Dados", icon: <Database size={14} /> },
    { id: "online", label: "Online", icon: <Wifi size={14} /> },
    { id: "log", label: "Log", icon: <AlertTriangle size={14} /> },
    { id: "ranking", label: "Ranking", icon: <Trophy size={14} /> },
    { id: "licencas", label: "Licenciamento", icon: <KeyRound size={14} /> },
  ];

  const formatDate = (d: string) => {
    try { return format(new Date(d), "dd/MM/yyyy HH:mm", { locale: ptBR }); }
    catch { return d; }
  };

  const formatDateShort = (d: string) => {
    try { return format(new Date(d), "dd/MM/yyyy", { locale: ptBR }); }
    catch { return d; }
  };

  const getLicenseStatus = (license: License) => {
    const now = new Date();
    const end = new Date(license.end_date);
    if (license.status === "canceled") return { label: "Cancelada", color: "bg-destructive/20 text-destructive" };
    if (isBefore(end, now)) return { label: "Vencida", color: "bg-destructive/20 text-destructive" };
    if (isBefore(end, addDays(now, 15))) return { label: "Vence em breve", color: "bg-yellow-500/20 text-yellow-700" };
    return { label: "Em dia", color: "bg-green-500/20 text-green-700" };
  };

  return (
    <div>
      <div className="flex gap-1 mb-4 overflow-x-auto">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-all ${
              tab === t.id
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground hover:bg-accent"
            }`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="text-center py-8 text-muted-foreground text-sm">Carregando...</div>
      ) : tab === "banco" ? (
        <div className="space-y-2">
          <p className="text-sm font-medium text-muted-foreground mb-2">
            {profiles.length} conta(s) cadastrada(s)
          </p>
          {profiles.map(p => {
            const role = userRoles[p.id] || "user";
            const roleLabel = role === "admin" ? "Admin" : role === "moderator" ? "Moderador" : "Usuário";
            const roleColor = role === "admin" ? "bg-primary/20 text-primary" : role === "moderator" ? "bg-yellow-500/20 text-yellow-700" : "bg-muted text-muted-foreground";
            const activeLicense = activeLicensesByUser[p.id];
            const activePlan = activeLicense?.plan_name || "Sem plano ativo";

            return (
              <div key={p.id} className="bg-card border border-border rounded-lg p-3 space-y-2">
                {editingProfile === p.id ? (
                  <div className="space-y-2">
                    <input
                      value={editProfileData.full_name}
                      onChange={e => setEditProfileData(d => ({ ...d, full_name: e.target.value }))}
                      placeholder="Nome completo"
                      className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
                    />
                    <input
                      value={editProfileData.email}
                      onChange={e => setEditProfileData(d => ({ ...d, email: e.target.value }))}
                      placeholder="Email"
                      className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
                    />
                    <div className="flex gap-2">
                      <button onClick={() => handleSaveProfile(p.id)} className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-primary text-primary-foreground font-semibold">
                        <Save size={12} /> Salvar
                      </button>
                      <button onClick={() => setEditingProfile(null)} className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-muted text-muted-foreground font-semibold">
                        <X size={12} /> Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground">
                        {p.full_name || "Sem nome"}
                        {!p.approved && (
                          <span className="ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-yellow-500/20 text-yellow-700">Pendente</span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">{p.email}</p>
                      {p.company_name && <p className="text-xs text-muted-foreground">Empresa: {p.company_name}</p>}
                      {p.approved && (
                        <p className="text-xs text-muted-foreground">
                          Plano atual: <span className="font-semibold text-foreground">{activePlan}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{formatDate(p.created_at)}</span>
                      <button
                        onClick={() => handleEditProfile(p)}
                        className="p-1.5 rounded-md bg-accent text-accent-foreground hover:opacity-80"
                        title="Editar cadastro"
                      >
                        <Pencil size={12} />
                      </button>
                    </div>
                  </div>
                )}

                {/* Role management */}
                <div className="flex items-center justify-between pt-1 border-t border-border">
                  {editingRole === p.id ? (
                    <div className="flex items-center gap-2 w-full">
                      <select
                        value={selectedRole}
                        onChange={e => setSelectedRole(e.target.value as AppRole)}
                        className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                      >
                        <option value="user">Usuário</option>
                        <option value="moderator">Moderador</option>
                        <option value="admin">Admin</option>
                      </select>
                      <button onClick={() => handleSaveRole(p.id)} className="p-1.5 rounded-md bg-primary text-primary-foreground">
                        <Save size={12} />
                      </button>
                      <button onClick={() => setEditingRole(null)} className="p-1.5 rounded-md bg-muted text-muted-foreground">
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 w-full justify-between">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${roleColor}`}>
                        {roleLabel}
                      </span>
                      <button
                        onClick={() => { setEditingRole(p.id); setSelectedRole(role as AppRole); }}
                        className="text-xs px-2 py-1 rounded-md bg-accent text-accent-foreground hover:opacity-80"
                      >
                        Alterar Permissão
                      </button>
                    </div>
                  )}
                </div>

                {/* Approve & Block & Delete buttons */}
                {p.id !== currentUser?.id && (
                  <div className="flex flex-col gap-2 pt-1 border-t border-border">
                    {/* Approve / Revoke */}
                    <div className="flex items-center gap-2">
                      {p.approved ? (
                        <button
                          onClick={() => handleRevokeApproval(p.id)}
                          disabled={actionLoading === p.id}
                          className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-yellow-500/20 text-yellow-700 font-semibold hover:opacity-80 disabled:opacity-50"
                        >
                          <XCircle size={12} /> Revogar Acesso
                        </button>
                      ) : approvingUser === p.id ? (
                        <div className="flex flex-col gap-2 w-full">
                          <p className="text-xs font-semibold text-foreground">Selecione o tipo de acesso:</p>
                          <div className="flex flex-wrap gap-1">
                            {["Vitalício", "Mensal", "Trimestral", "Semestral", "Anual"].map(plan => (
                              <button
                                key={plan}
                                type="button"
                                onClick={() => setApprovalPlan(plan)}
                                className={`text-xs px-2.5 py-1.5 rounded-md font-semibold transition-all ${
                                  approvalPlan === plan
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground hover:bg-accent"
                                }`}
                              >
                                {plan}
                              </button>
                            ))}
                          </div>
                          {approvalPlan !== "Vitalício" && (
                            <p className="text-[10px] text-muted-foreground">
                              Período: a partir de hoje até {format(getPlanEndDate(approvalPlan, new Date()), "dd/MM/yyyy", { locale: ptBR })}
                            </p>
                          )}
                          {approvalPlan === "Vitalício" && (
                            <p className="text-[10px] text-muted-foreground">Acesso vitalício sem data de expiração.</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleApproveWithPlan(p.id)}
                              disabled={actionLoading === p.id}
                              className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-green-500/20 text-green-700 font-semibold hover:opacity-80 disabled:opacity-50"
                            >
                              <CheckCircle size={12} /> Confirmar Aprovação
                            </button>
                            <button
                              onClick={() => { setApprovingUser(null); setApprovalPlan("Mensal"); }}
                              className="flex items-center gap-1 text-xs p-2 rounded-md bg-muted text-muted-foreground font-semibold hover:opacity-80"
                            >
                              <X size={12} /> Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => setApprovingUser(p.id)}
                          disabled={actionLoading === p.id}
                          className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-green-500/20 text-green-700 font-semibold hover:opacity-80 disabled:opacity-50"
                        >
                          <CheckCircle size={12} /> Aprovar Acesso
                        </button>
                      )}
                    </div>
                    {/* Change Plan for approved users */}
                    {p.approved && (
                      changingPlanUser === p.id ? (
                        <div className="flex flex-col gap-2">
                          <p className="text-xs font-semibold text-foreground">Alterar tipo de acesso:</p>
                          <div className="flex flex-wrap gap-1">
                            {["Vitalício", "Mensal", "Trimestral", "Semestral", "Anual"].map(plan => (
                              <button
                                key={plan}
                                type="button"
                                onClick={() => setChangePlanValue(plan)}
                                className={`text-xs px-2.5 py-1.5 rounded-md font-semibold transition-all ${
                                  changePlanValue === plan
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground hover:bg-accent"
                                }`}
                              >
                                {plan}
                              </button>
                            ))}
                          </div>
                          {changePlanValue !== "Vitalício" && (
                            <p className="text-[10px] text-muted-foreground">
                              Novo período: a partir de hoje até {format(getPlanEndDate(changePlanValue, new Date()), "dd/MM/yyyy", { locale: ptBR })}
                            </p>
                          )}
                          {changePlanValue === "Vitalício" && (
                            <p className="text-[10px] text-muted-foreground">Acesso vitalício sem data de expiração.</p>
                          )}
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleChangePlan(p.id)}
                              disabled={actionLoading === p.id}
                              className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-primary/20 text-primary font-semibold hover:opacity-80 disabled:opacity-50"
                            >
                              <Save size={12} /> Confirmar Alteração
                            </button>
                            <button
                              onClick={() => { setChangingPlanUser(null); setChangePlanValue("Mensal"); }}
                              className="flex items-center gap-1 text-xs p-2 rounded-md bg-muted text-muted-foreground font-semibold hover:opacity-80"
                            >
                              <X size={12} /> Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setChangePlanValue(activeLicensesByUser[p.id]?.plan_name || "Mensal");
                            setChangingPlanUser(p.id);
                          }}
                          disabled={actionLoading === p.id}
                          className="flex items-center gap-1 w-full justify-center text-xs p-2 rounded-md bg-accent text-accent-foreground font-semibold hover:opacity-80 disabled:opacity-50"
                        >
                          <Pencil size={12} /> Alterar Plano de Acesso
                        </button>
                      )
                    )}
                    {/* Block & Delete */}
                    <div className="flex items-center gap-2">
                      {bannedUsers.has(p.id) ? (
                        <button
                          onClick={() => handleToggleBan(p.id, true)}
                          disabled={actionLoading === p.id}
                          className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-green-500/20 text-green-700 font-semibold hover:opacity-80 disabled:opacity-50"
                        >
                          <ShieldCheck size={12} /> Desbloquear
                        </button>
                      ) : (
                        <button
                          onClick={() => handleToggleBan(p.id, false)}
                          disabled={actionLoading === p.id}
                          className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-yellow-500/20 text-yellow-700 font-semibold hover:opacity-80 disabled:opacity-50"
                        >
                          <Ban size={12} /> Bloquear Acesso
                        </button>
                      )}
                      <button
                        onClick={() => handleDeleteUser(p.id, p.email)}
                        disabled={actionLoading === p.id}
                        className="flex items-center gap-1 flex-1 justify-center text-xs p-2 rounded-md bg-destructive/20 text-destructive font-semibold hover:opacity-80 disabled:opacity-50"
                      >
                        <Trash2 size={12} /> Excluir
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : tab === "online" ? (
        <div className="space-y-2">
          {presence.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum registro de presença</p>
          ) : presence.map((p, i) => (
            <div key={i} className="bg-card border border-border rounded-lg p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`w-2.5 h-2.5 rounded-full ${p.is_online ? "bg-green-500 animate-pulse" : "bg-muted-foreground/40"}`} />
                <div>
                  <p className="text-sm font-semibold text-foreground">{p.full_name || p.email}</p>
                  <p className="text-xs text-muted-foreground">{p.email}</p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground">
                {p.is_online ? "Online agora" : `Visto: ${formatDate(p.last_seen_at)}`}
              </span>
            </div>
          ))}
        </div>
      ) : tab === "log" ? (
        <div className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum log encontrado</p>
          ) : logs.map(l => (
            <div key={l.id} className="bg-card border border-border rounded-lg p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-foreground">
                  {l.email}
                </span>
                <span className="text-xs text-muted-foreground">{formatDate(l.created_at)}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                <span className="font-medium text-primary">{l.action}</span> em <span className="font-medium">{l.table_name}</span>
                {l.record_id && <span> (ID: {l.record_id.slice(0, 8)}...)</span>}
              </p>
            </div>
          ))}
        </div>
      ) : tab === "ranking" ? (
        <div className="space-y-3">
          {/* Sub-tabs */}
          <div className="flex gap-1 overflow-x-auto">
            {([
              { id: "contribuicoes" as RankingSubTab, label: "Contribuições", icon: <Award size={13} /> },
              { id: "conexoes" as RankingSubTab, label: "Conexões", icon: <LogIn size={13} /> },
              { id: "tempo" as RankingSubTab, label: "Tempo Online", icon: <Clock size={13} /> },
            ]).map(st => (
              <button
                key={st.id}
                onClick={() => setRankingSubTab(st.id)}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                  rankingSubTab === st.id
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:bg-accent"
                }`}
              >
                {st.icon} {st.label}
              </button>
            ))}
          </div>

          {rankingSubTab === "contribuicoes" ? (
            <>
              <p className="text-xs text-muted-foreground">Técnicos que mais registraram atendimentos</p>
              {ranking.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Nenhum cadastro encontrado</p>
              ) : ranking.map((r, i) => (
                <button
                  type="button"
                  key={r.user_id}
                  onClick={() => openTechDetail(r)}
                  className="w-full text-left bg-card border border-border rounded-lg p-3 flex items-center justify-between hover:bg-accent/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                      i === 0 ? "bg-yellow-500 text-yellow-950" :
                      i === 1 ? "bg-gray-300 text-gray-800" :
                      i === 2 ? "bg-amber-700 text-amber-100" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      {i + 1}º
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-foreground">{r.full_name || r.email}</p>
                      <p className="text-xs text-muted-foreground">{r.email}</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary">{r.count} cadastros</span>
                </button>
              ))}
            </>
          ) : rankingSubTab === "conexoes" ? (
            <>
              <p className="text-xs text-muted-foreground">Usuários que mais acessaram a plataforma</p>
              {(() => {
                const sorted = [...statsRanking].sort((a, b) => b.login_count - a.login_count);
                return sorted.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Nenhum dado disponível ainda</p>
                ) : sorted.map((s, i) => (
                  <div key={s.user_id} className="bg-card border border-border rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        i === 0 ? "bg-yellow-500 text-yellow-950" :
                        i === 1 ? "bg-gray-300 text-gray-800" :
                        i === 2 ? "bg-amber-700 text-amber-100" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {i + 1}º
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{s.full_name || s.email}</p>
                        <p className="text-xs text-muted-foreground">{s.email}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-primary">{s.login_count} acessos</span>
                  </div>
                ));
              })()}
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">Usuários que mais tempo passaram na plataforma</p>
              {(() => {
                const sorted = [...statsRanking].sort((a, b) => Number(b.total_online_minutes) - Number(a.total_online_minutes));
                const formatTime = (mins: number) => {
                  if (mins < 60) return `${Math.round(mins)} min`;
                  const h = Math.floor(mins / 60);
                  const m = Math.round(mins % 60);
                  return m > 0 ? `${h}h ${m}min` : `${h}h`;
                };
                return sorted.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">Nenhum dado disponível ainda</p>
                ) : sorted.map((s, i) => (
                  <div key={s.user_id} className="bg-card border border-border rounded-lg p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                        i === 0 ? "bg-yellow-500 text-yellow-950" :
                        i === 1 ? "bg-gray-300 text-gray-800" :
                        i === 2 ? "bg-amber-700 text-amber-100" :
                        "bg-muted text-muted-foreground"
                      }`}>
                        {i + 1}º
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{s.full_name || s.email}</p>
                        <p className="text-xs text-muted-foreground">{s.email}</p>
                      </div>
                    </div>
                    <span className="text-sm font-bold text-primary">{formatTime(Number(s.total_online_minutes))}</span>
                  </div>
                ));
              })()}
            </>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-muted-foreground">
              {licenses.length} licença(s) cadastrada(s)
            </p>
            <button
              onClick={() => setShowAddLicense(!showAddLicense)}
              className="flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:opacity-90"
            >
              <Plus size={12} /> Nova Licença
            </button>
          </div>

          {showAddLicense && (
            <div className="bg-muted border border-border rounded-lg p-3 space-y-2 mb-3">
              <select
                value={newLicense.user_id}
                onChange={e => setNewLicense(p => ({ ...p, user_id: e.target.value }))}
                className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
              >
                <option value="">Selecione a conta...</option>
                {profiles.length === 0 && <option disabled>Carregando...</option>}
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>{p.full_name || p.email} ({p.email})</option>
                ))}
              </select>
              <input
                placeholder="Nome da empresa"
                value={newLicense.company_name}
                onChange={e => setNewLicense(p => ({ ...p, company_name: e.target.value }))}
                className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
              />
              <div className="flex gap-2">
                <input
                  placeholder="Valor mensal (R$)"
                  type="number"
                  value={newLicense.monthly_value}
                  onChange={e => setNewLicense(p => ({ ...p, monthly_value: e.target.value }))}
                  className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                />
                <input
                  type="date"
                  value={newLicense.end_date}
                  onChange={e => setNewLicense(p => ({ ...p, end_date: e.target.value }))}
                  className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                  title="Data de fim do contrato"
                />
              </div>
              <input
                placeholder="Observações"
                value={newLicense.notes}
                onChange={e => setNewLicense(p => ({ ...p, notes: e.target.value }))}
                className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
              />
              <button
                onClick={handleAddLicense}
                disabled={!newLicense.user_id || !newLicense.end_date}
                className="w-full text-xs p-2 rounded-md bg-primary text-primary-foreground font-semibold disabled:opacity-50"
              >
                Salvar Licença
              </button>
            </div>
          )}

          {licenses.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhuma licença cadastrada</p>
          ) : licenses.map(l => {
            const st = getLicenseStatus(l);
            return (
              <div key={l.id} className="bg-card border border-border rounded-lg p-3">
              {editingLicense?.id === l.id ? (
                <div className="space-y-2">
                  <input
                    value={editingLicense.company_name}
                    onChange={e => setEditingLicense({ ...editingLicense, company_name: e.target.value })}
                    placeholder="Nome da empresa"
                    className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={editingLicense.monthly_value}
                      onChange={e => setEditingLicense({ ...editingLicense, monthly_value: parseFloat(e.target.value) || 0 })}
                      placeholder="Valor mensal"
                      className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                    />
                    <input
                      type="date"
                      value={editingLicense.end_date.slice(0, 10)}
                      onChange={e => setEditingLicense({ ...editingLicense, end_date: e.target.value })}
                      className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select
                      value={editingLicense.plan_name}
                      onChange={e => {
                        const plan = e.target.value;
                        const newEnd = getPlanEndDate(plan, new Date());
                        setEditingLicense({ ...editingLicense, plan_name: plan, end_date: newEnd.toISOString() });
                      }}
                      className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                    >
                      {["Vitalício", "Mensal", "Trimestral", "Semestral", "Anual"].map(pl => (
                        <option key={pl} value={pl}>{pl}</option>
                      ))}
                    </select>
                    <select
                      value={editingLicense.status}
                      onChange={e => setEditingLicense({ ...editingLicense, status: e.target.value })}
                      className="flex-1 text-xs p-2 rounded-md bg-background border border-border text-foreground"
                    >
                      <option value="active">Ativa</option>
                      <option value="canceled">Cancelada</option>
                    </select>
                  </div>
                  <input
                    value={editingLicense.notes}
                    onChange={e => setEditingLicense({ ...editingLicense, notes: e.target.value })}
                    placeholder="Observações"
                    className="w-full text-xs p-2 rounded-md bg-background border border-border text-foreground"
                  />
                  <div className="flex gap-2">
                    <button onClick={handleEditLicense} className="flex-1 text-xs p-2 rounded-md bg-primary text-primary-foreground font-semibold">Salvar</button>
                    <button onClick={() => setEditingLicense(null)} className="flex-1 text-xs p-2 rounded-md bg-muted text-muted-foreground font-semibold">Cancelar</button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{l.company_name || l.full_name || l.email}</p>
                      <p className="text-xs text-muted-foreground">{l.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${st.color}`}>
                        {st.label}
                      </span>
                      <button
                        onClick={() => setEditingLicense(l)}
                        className="text-xs px-2 py-1 rounded-md bg-accent text-accent-foreground hover:opacity-80"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-muted-foreground">
                      R$ {l.monthly_value?.toFixed(2)}/mês
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Contrato até: <span className="font-medium text-foreground">{formatDateShort(l.end_date)}</span>
                    </span>
                  </div>
                  {l.notes && <p className="text-xs text-muted-foreground mt-1 italic">{l.notes}</p>}
                </>
              )}
              </div>
            );
          })}
        </div>
      )}

      <Dialog open={!!techDetail} onOpenChange={(o) => { if (!o) { setTechDetail(null); setTechRecords([]); } }}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Cadastros de {techDetail?.name}</DialogTitle>
            <p className="text-xs text-muted-foreground">{techDetail?.email}</p>
          </DialogHeader>
          {techLoading ? (
            <p className="text-sm text-muted-foreground text-center py-6">Carregando...</p>
          ) : techRecords.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhum cadastro encontrado</p>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">{techRecords.length} cadastro(s)</p>
              {techRecords.map(rec => (
                <div key={rec.id} className="border border-border rounded-lg p-3 bg-card">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground capitalize">
                        {rec.equipment_type} • {rec.manufacturer_name} {rec.model_name}
                      </p>
                      {rec.problem && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{rec.problem}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {format(new Date(rec.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
