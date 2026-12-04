import { useState, useCallback, useEffect } from "react";
import { ClipboardList, Printer, Wrench, MessageSquare, LogOut, HardDrive, BookOpen, RotateCcw, FileCheck, Scissors, ScanLine, Monitor, Barcode, Shield, Box, Package, Laptop, MonitorSmartphone, Tablet, ScanBarcode, AppWindow, Usb, FileBarChart2 } from "lucide-react";
import { loadManufacturers, addManufacturer, addModel, Manufacturer } from "@/data/printers";
import ServiceForm from "@/components/ServiceForm";
import ServiceHistory from "@/components/ServiceHistory";
import AIChatPanel from "@/components/AIChatPanel";
import DriversPanel from "@/components/DriversPanel";
import ManualsPanel from "@/components/ManualsPanel";
import ResetsPanel from "@/components/ResetsPanel";
import PrintTestsPanel from "@/components/PrintTestsPanel";
import AdminPanel from "@/components/AdminPanel";
import AddDialog from "@/components/AddDialog";
import TrainingPanel from "@/components/TrainingPanel";
import PartsPanel from "@/components/PartsPanel";
import PrinterRepairPanel from "@/components/PrinterRepairPanel";
import BoletinsPanel from "@/components/BoletinsPanel";
import OfflineSyncIndicator from "@/components/OfflineSyncIndicator";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { usePresence } from "@/hooks/usePresence";

type Tab = "novo" | "historico" | "fragmentadora" | "scanner" | "isd" | "zebra" | "notebook" | "desktop" | "tablet" | "coletor" | "software" | "reparo-usb" | "drivers" | "manuais" | "resets" | "testes" | "boletim" | "pecas" | "treinamento" | "chat" | "admin";

const Index = () => {
  const { user, signOut } = useAuth();
  const isAdmin = useAdmin();
  usePresence();
  const [tab, setTab] = useState<Tab>("novo");
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const [showAddManufacturer, setShowAddManufacturer] = useState(false);
  const [showAddModel, setShowAddModel] = useState(false);
  const [addModelForManufacturer, setAddModelForManufacturer] = useState<string | null>(null);

  const fetchManufacturers = useCallback(async () => {
    const data = await loadManufacturers();
    setManufacturers(data);
  }, []);

  useEffect(() => {
    fetchManufacturers();
    const handler = () => fetchManufacturers();
    window.addEventListener("manufacturers-updated", handler);
    return () => window.removeEventListener("manufacturers-updated", handler);
  }, [fetchManufacturers]);

  const handleAddManufacturer = useCallback(async (name: string) => {
    await addManufacturer(name);
    await fetchManufacturers();
  }, [fetchManufacturers]);

  const handleAddModel = useCallback(async (name: string) => {
    if (addModelForManufacturer) {
      await addModel(addModelForManufacturer, name);
      await fetchManufacturers();
    }
  }, [addModelForManufacturer, fetchManufacturers]);

  const allTabs: { id: Tab; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { id: "novo", label: "Novo", icon: <ClipboardList size={16} /> },
    { id: "admin", label: "Admin", icon: <Shield size={16} />, adminOnly: true },
    { id: "boletim", label: "Boletim", icon: <FileBarChart2 size={16} /> },
    { id: "chat", label: "Chat IA", icon: <MessageSquare size={16} /> },
    { id: "coletor", label: "Coletor", icon: <ScanBarcode size={16} /> },
    { id: "desktop", label: "Desktop", icon: <MonitorSmartphone size={16} /> },
    { id: "drivers", label: "Drivers", icon: <HardDrive size={16} /> },
    { id: "fragmentadora", label: "Fragmentadora", icon: <Scissors size={16} /> },
    { id: "historico", label: "Impressoras", icon: <Printer size={16} /> },
    { id: "isd", label: "ISD", icon: <Monitor size={16} /> },
    { id: "manuais", label: "Manuais", icon: <BookOpen size={16} /> },
    { id: "notebook", label: "Notebook", icon: <Laptop size={16} /> },
    { id: "pecas", label: "Peças", icon: <Package size={16} />, adminOnly: true },
    { id: "reparo-usb", label: "Reparo USB", icon: <Usb size={16} /> },
    { id: "resets", label: "Resets", icon: <RotateCcw size={16} /> },
    { id: "scanner", label: "Scanner", icon: <ScanLine size={16} /> },
    { id: "software", label: "Software", icon: <AppWindow size={16} /> },
    { id: "tablet", label: "Tablet", icon: <Tablet size={16} /> },
    { id: "testes", label: "Testes", icon: <FileCheck size={16} /> },
    { id: "treinamento", label: "Treinamento", icon: <Box size={16} />, adminOnly: true },
    { id: "zebra", label: "Zebra", icon: <Barcode size={16} /> },
  ];

  const tabs = allTabs.filter(t => !t.adminOnly || isAdmin);

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-7xl mx-auto w-full overflow-x-hidden">
      <div className="safe-top sticky top-0 z-40 bg-background">
        <header className="bg-primary text-primary-foreground px-4 pt-3 pb-3 shadow-lg">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary-foreground/15 flex items-center justify-center">
              <Wrench size={20} />
            </div>
            <div className="flex-1">
              <h1 className="text-base font-bold leading-tight">Gestão de Atendimentos Unitech</h1>
              <p className="text-xs opacity-75">Registro técnico de impressoras</p>
            </div>
            <div className="flex items-center gap-2">
              {user?.email && (
                <span className="text-xs opacity-75 max-w-[200px] truncate">{user.email}</span>
              )}
              <button onClick={signOut} className="p-2 rounded-lg hover:bg-primary-foreground/15 transition-colors" title="Sair">
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </header>

        <div className="bg-background border-b-2 border-border shadow-sm">
          <div className="overflow-x-auto scrollbar-hide px-2">
            <div className="flex gap-0.5 min-w-max">
              {tabs.map(t => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`touch-target flex flex-col items-center justify-center gap-1 px-2 sm:px-3 py-2 text-[10px] sm:text-[11px] font-semibold transition-all border-b-2 -mb-[2px] whitespace-nowrap ${
                    tab === t.id ? "border-primary text-primary" : "border-transparent text-muted-foreground"
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <main className="flex-1 px-2 pt-3 sm:px-4 md:px-6 lg:px-8 overflow-x-hidden">
        {tab === "novo" ? (
          <ServiceForm
            onSaved={() => setRefreshKey(k => k + 1)}
          />
        ) : tab === "historico" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="impressora" />
        ) : tab === "fragmentadora" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="fragmentadora" />
        ) : tab === "scanner" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="scanner" />
        ) : tab === "isd" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="isd" />
        ) : tab === "zebra" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="zebra" />
        ) : tab === "notebook" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="notebook" />
        ) : tab === "desktop" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="desktop" />
        ) : tab === "tablet" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="tablet" />
        ) : tab === "coletor" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="coletor" />
        ) : tab === "software" ? (
          <ServiceHistory manufacturers={manufacturers} refreshKey={refreshKey} onRefresh={() => setRefreshKey(k => k + 1)} equipmentType="software" />
        ) : tab === "reparo-usb" ? (
          <PrinterRepairPanel />
        ) : tab === "drivers" ? (
          <DriversPanel manufacturers={manufacturers} />
        ) : tab === "manuais" ? (
          <ManualsPanel manufacturers={manufacturers} onAddManufacturer={() => setShowAddManufacturer(true)} />
        ) : tab === "resets" ? (
          <ResetsPanel manufacturers={manufacturers} onAddManufacturer={() => setShowAddManufacturer(true)} />
        ) : tab === "testes" ? (
          <PrintTestsPanel />
        ) : tab === "boletim" ? (
          <BoletinsPanel />
        ) : tab === "pecas" ? (
          <PartsPanel />
        ) : tab === "treinamento" ? (
          <TrainingPanel />
        ) : tab === "admin" && isAdmin ? (
          <AdminPanel />
        ) : (
          <AIChatPanel />
        )}
      </main>

      <AddDialog open={showAddManufacturer} title="Novo Fabricante" placeholder="Nome do fabricante" onClose={() => setShowAddManufacturer(false)} onConfirm={handleAddManufacturer} />
      <AddDialog open={showAddModel} title="Novo Modelo" placeholder="Nome do modelo" onClose={() => setShowAddModel(false)} onConfirm={handleAddModel} />
      <OfflineSyncIndicator />
    </div>
  );
};

export default Index;
