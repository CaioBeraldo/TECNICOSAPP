import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Printer, RotateCcw, Usb, Network, Download, Wrench } from "lucide-react";
import { toast } from "@/hooks/use-toast";

const SCRIPT_REPAIR = `# ==============================
# PRINTER REPAIR TOOL - FIELD TECH
# ==============================

Write-Host ""
Write-Host "====================================="
Write-Host "PRINTER REPAIR TOOL"
Write-Host "Ferramenta para tecnicos"
Write-Host "====================================="
Write-Host ""

$admin = [Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()

if (!$admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Execute o script como ADMINISTRADOR"
    pause
    exit
}

Write-Host "Parando spooler..."
Stop-Service spooler -Force -ErrorAction SilentlyContinue

Write-Host "Limpando fila de impressao..."
Remove-Item "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue

Write-Host ""
Write-Host "Obtendo impressoras instaladas..."

$printers = Get-Printer
$usedPorts = $printers | Select-Object -ExpandProperty PortName

Write-Host ""
Write-Host "Portas em uso no sistema:"
$usedPorts

Write-Host ""
Write-Host "Verificando portas instaladas..."

$ports = Get-PrinterPort

foreach ($port in $ports) {
    $portName = $port.Name

    if ($usedPorts -contains $portName) {
        Write-Host "Mantendo porta em uso:" $portName
    }
    else {
        if (
            $portName -like "IP_*" -or
            $portName -like "WSD*" -or
            $portName -like "USB*" -or
            $portName -like "DOT4*"
        ) {
            Write-Host "Removendo porta nao utilizada:" $portName
            try {
                Remove-PrinterPort -Name $portName -ErrorAction Stop
                Write-Host "Porta removida com sucesso"
            }
            catch {
                Write-Host "Nao foi possivel remover:" $portName
            }
        }
    }
}

Write-Host ""
Write-Host "Reiniciando spooler..."
Start-Service spooler

Write-Host ""
Write-Host "====================================="
Write-Host "LIMPEZA FINALIZADA"
Write-Host "====================================="

Write-Host ""
Write-Host "Impressoras atuais:"
Get-Printer | Select Name,PortName

Write-Host ""
pause`;

const SCRIPT_SPOOLER = `# LIMPEZA DE SPOOLER
Write-Host "====================================="
Write-Host "LIMPEZA DE SPOOLER"
Write-Host "====================================="

$admin = [Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()
if (!$admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Execute como ADMINISTRADOR"
    pause
    exit
}

Write-Host "Parando spooler..."
Stop-Service spooler -Force -ErrorAction SilentlyContinue

Write-Host "Limpando fila de impressao..."
Remove-Item "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue

Write-Host "Reiniciando spooler..."
Start-Service spooler

Write-Host ""
Write-Host "Spooler limpo com sucesso!"
Write-Host ""
pause`;

const SCRIPT_USB_EPSON = `# RESET USB EPSON
Write-Host "====================================="
Write-Host "RESET USB - EPSON"
Write-Host "====================================="

$admin = [Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()
if (!$admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Execute como ADMINISTRADOR"
    pause
    exit
}

Write-Host "Parando spooler..."
Stop-Service spooler -Force -ErrorAction SilentlyContinue

Write-Host "Limpando fila..."
Remove-Item "$env:SystemRoot\\System32\\spool\\PRINTERS\\*" -Force -ErrorAction SilentlyContinue

Write-Host "Removendo impressoras USB Epson..."
Get-Printer | Where-Object { $_.PortName -like "USB*" -and $_.Name -like "*Epson*" } | ForEach-Object {
    try {
        Remove-Printer -Name $_.Name
        Write-Host "Removido:" $_.Name
    } catch {
        Write-Host "Erro ao remover:" $_.Name
    }
}

Write-Host "Removendo portas USB nao utilizadas..."
$usedPorts = (Get-Printer).PortName
Get-PrinterPort | Where-Object { $_.Name -like "USB*" -and $usedPorts -notcontains $_.Name } | ForEach-Object {
    try {
        Remove-PrinterPort -Name $_.Name
        Write-Host "Porta removida:" $_.Name
    } catch {}
}

Write-Host "Reiniciando spooler..."
Start-Service spooler

Write-Host "Atualizando dispositivos..."
pnputil /scan-devices | Out-Null

Write-Host ""
Write-Host "Reset USB Epson concluido!"
Write-Host "Reconecte o cabo USB da impressora."
Write-Host ""
pause`;

const SCRIPT_NETWORK = `# DIAGNOSTICO DE REDE - IMPRESSORAS
Write-Host "====================================="
Write-Host "DIAGNOSTICO DE REDE"
Write-Host "====================================="

$admin = [Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()
if (!$admin.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Write-Host "Execute como ADMINISTRADOR"
    pause
    exit
}

Write-Host ""
Write-Host "Configuracao de rede:"
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "127.*" } | Select InterfaceAlias, IPAddress, PrefixLength

Write-Host ""
Write-Host "Gateway padrao:"
Get-NetRoute -DestinationPrefix "0.0.0.0/0" | Select NextHop, InterfaceAlias

Write-Host ""
Write-Host "Impressoras de rede instaladas:"
Get-Printer | Where-Object { $_.PortName -like "IP_*" -or $_.PortName -like "WSD*" } | Select Name, PortName, PrinterStatus

Write-Host ""
Write-Host "Testando conectividade das portas IP..."
Get-PrinterPort | Where-Object { $_.Name -like "IP_*" } | ForEach-Object {
    $ip = $_.PrinterHostAddress
    if ($ip) {
        $result = Test-Connection -ComputerName $ip -Count 1 -Quiet -ErrorAction SilentlyContinue
        if ($result) {
            Write-Host "[OK]   $ip - $($_.Name)"
        } else {
            Write-Host "[FAIL] $ip - $($_.Name)"
        }
    }
}

Write-Host ""
Write-Host "Status do Spooler:"
Get-Service spooler | Select Status, DisplayName

Write-Host ""
Write-Host "Diagnostico concluido!"
Write-Host ""
pause`;

function downloadScript(content: string, filename: string) {
  const blob = new Blob([content], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast({ title: "Download iniciado", description: `Arquivo ${filename} baixado.` });
}

const buttons = [
  {
    title: "Reparo de Impressoras",
    description: "Limpa spooler, remove portas órfãs e repara o sistema de impressão.",
    icon: <Wrench size={28} className="text-primary" />,
    filename: "printer_repair_tool.ps1",
    script: SCRIPT_REPAIR,
  },
  {
    title: "Limpeza de Spooler",
    description: "Para o spooler, limpa a fila de impressão e reinicia o serviço.",
    icon: <Printer size={28} className="text-primary" />,
    filename: "limpeza_spooler.ps1",
    script: SCRIPT_SPOOLER,
  },
  {
    title: "Reset USB Epson",
    description: "Remove impressoras Epson USB, limpa portas e força reinstalação.",
    icon: <Usb size={28} className="text-primary" />,
    filename: "reset_usb_epson.ps1",
    script: SCRIPT_USB_EPSON,
  },
  {
    title: "Diagnóstico de Rede",
    description: "Verifica rede, testa IPs das impressoras e status do spooler.",
    icon: <Network size={28} className="text-primary" />,
    filename: "diagnostico_rede.ps1",
    script: SCRIPT_NETWORK,
  },
];

const PrinterRepairPanel = () => (
  <div className="space-y-4">
    <h2 className="text-lg font-bold">Reparo USB — Ferramentas para Técnicos</h2>
    <p className="text-xs text-muted-foreground">
      Baixe o script e execute como <strong>Administrador</strong> no PowerShell do computador do cliente.
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {buttons.map((b) => (
        <Card key={b.filename} className="flex flex-col">
          <CardHeader className="flex flex-row items-start gap-3 pb-2">
            <div className="p-2 rounded-lg bg-primary/10">{b.icon}</div>
            <div>
              <CardTitle className="text-base">{b.title}</CardTitle>
              <CardDescription className="text-xs mt-1">{b.description}</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="mt-auto pt-0">
            <Button
              size="sm"
              className="w-full gap-1.5"
              onClick={() => downloadScript(b.script, b.filename)}
            >
              <Download size={14} />
              Baixar {b.filename}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  </div>
);

export default PrinterRepairPanel;
