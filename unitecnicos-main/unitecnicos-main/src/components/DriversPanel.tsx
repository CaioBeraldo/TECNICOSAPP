import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Manufacturer } from "@/data/printers";
import { useAuth } from "@/hooks/useAuth";
import { useAdmin } from "@/hooks/useAdmin";
import { useProfileNames } from "@/hooks/useProfileNames";
import { Plus, Download, ChevronDown, ChevronUp, Trash2, HardDrive, Printer, CloudUpload, Loader2, Pencil, X, Cloud, Upload, WifiOff, User } from "lucide-react";
import { downloadAndCache } from "@/lib/offlineFileCache";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Driver {
  id: string;
  manufacturer_id: string;
  name: string;
  version: string;
  url: string;
  notes: string;
  created_by: string | null;
  driver_file_path?: string;
  created_at?: string;
}

interface Props {
  manufacturers: Manufacturer[];
}

export default function DriversPanel({ manufacturers }: Props) {
  const { user } = useAuth();
  const isAdmin = useAdmin();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const profileNames = useProfileNames(drivers.map(d => d.created_by));
  const [expandedMfr, setExpandedMfr] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", version: "", url: "", notes: "" });
  const [saving, setSaving] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", version: "", url: "", notes: "" });
  const [editSaving, setEditSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const [installDriverId, setInstallDriverId] = useState<string | null>(null);
  const [installIp, setInstallIp] = useState("");
  const [generatingBat, setGeneratingBat] = useState(false);
  const [deleteMfrId, setDeleteMfrId] = useState<string | null>(null);

  const fetchDrivers = useCallback(async () => {
    const { data } = await supabase.from("drivers").select("*").order("name");
    if (data) setDrivers(data as Driver[]);
  }, []);

  useEffect(() => {
    fetchDrivers();
  }, [fetchDrivers]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, isEdit = false) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) { toast.error("Arquivo muito grande. Máximo: 500MB."); return; }
    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase();
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("drivers").upload(path, file);
    if (error) { toast.error("Erro ao fazer upload: " + error.message); setUploading(false); return; }
    if (isEdit && editId) {
      // Update the driver record directly
      const { error: updateError } = await supabase.from("drivers").update({ driver_file_path: path }).eq("id", editId);
      if (updateError) { toast.error("Erro ao atualizar: " + updateError.message); }
      else { toast.success("Arquivo enviado e vinculado!"); fetchDrivers(); }
    } else {
      setUploadedFilePath(path);
      toast.success("Arquivo enviado!");
    }
    setUploading(false);
  };

  const handleAdd = async () => {
    if (!user || !showAdd || !form.name.trim()) {
      toast.error("Preencha ao menos o nome do driver.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.from("drivers").insert({
      manufacturer_id: showAdd,
      name: form.name.trim(),
      version: form.version.trim(),
      url: form.url.trim(),
      notes: form.notes.trim(),
      created_by: user.id,
      driver_file_path: uploadedFilePath || "",
    });

    if (error) {
      toast.error("Erro ao adicionar driver: " + error.message);
      setSaving(false);
      return;
    }

    toast.success("Driver adicionado!");
    setForm({ name: "", version: "", url: "", notes: "" });
    setUploadedFilePath(null);
    setShowAdd(null);
    setSaving(false);
    fetchDrivers();
  };

  const handleDelete = async () => {
    if (!deleteId || !user) return;
    const driver = drivers.find(d => d.id === deleteId);
    // Delete file from storage
    if (driver?.driver_file_path) {
      await supabase.storage.from("drivers").remove([driver.driver_file_path]);
    }
    const { error } = await supabase.from("drivers").delete().eq("id", deleteId);
    if (error) {
      toast.error("Erro ao excluir driver.");
      return;
    }
    toast.success("Driver excluído.");
    setDeleteId(null);
    fetchDrivers();
  };

  const handleDeleteManufacturer = async () => {
    if (!deleteMfrId || !user) return;
    const mfrDrivers = drivers.filter(d => d.manufacturer_id === deleteMfrId);
    for (const d of mfrDrivers) {
      if (d.driver_file_path) {
        await supabase.storage.from("drivers").remove([d.driver_file_path]);
      }
      await supabase.from("drivers").delete().eq("id", d.id);
    }
    const { error } = await supabase.from("manufacturers").delete().eq("id", deleteMfrId);
    if (error) {
      toast.error("Erro ao excluir fabricante: " + error.message);
      setDeleteMfrId(null);
      return;
    }
    toast.success("Fabricante excluído com sucesso!");
    setDeleteMfrId(null);
    fetchDrivers();
    window.dispatchEvent(new Event("manufacturers-updated"));
  };

  const handleInstall = async (driver: Driver, ip: string) => {
    const ipTrimmed = ip.trim();
    if (!ipTrimmed) {
      toast.error("Digite o IP da impressora.");
      return;
    }
    const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipRegex.test(ipTrimmed)) {
      toast.error("IP inválido. Use o formato: 192.168.1.100");
      return;
    }

    if (!driver.driver_file_path) {
      toast.error("Este driver não possui arquivo na nuvem. Faça o upload primeiro.");
      return;
    }

    setGeneratingBat(true);

    // Get signed URL from storage
    const { data: signedData, error: signedError } = await supabase.storage
      .from("drivers")
      .createSignedUrl(driver.driver_file_path, 7200);

    if (signedError || !signedData?.signedUrl) {
      toast.error("Erro ao gerar link de download.");
      setGeneratingBat(false);
      return;
    }

    // Pre-cache the driver file for offline access
    downloadAndCache(
      supabase, "drivers", driver.driver_file_path,
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/file-proxy`,
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      (await supabase.auth.getSession()).data.session?.access_token || undefined
    ).catch(() => {});

    const downloadUrl = signedData.signedUrl;
    const driverName = driver.name;
    const fileExt = driver.driver_file_path.split(".").pop()?.toLowerCase() || "zip";
    const isZip = ["zip", "rar", "7z"].includes(fileExt);
    const isExe = fileExt === "exe";
    const ts = Date.now();
    const driverNameSafe = driverName.replace(/'/g, "''");
    const driverFirstWord = driverName.split(' ')[0];

    const extractBlock = isZip
      ? `    Expand-Archive -Path $PackagePath -DestinationPath $ExtractDir -Force`
      : isExe
      ? `    Copy-Item -Path $PackagePath -Destination "$ExtractDir\\installer.exe" -Force`
      : `    Copy-Item -Path $PackagePath -Destination $ExtractDir -Force`;

    // Generate self-elevating .ps1 script
    const ps1Content = `# Unitech - Instalacao Automatica de Impressora
# Driver: ${driverName} | IP: ${ipTrimmed}

# Auto-elevate to admin
if (-not ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    $a = "& '" + $MyInvocation.MyCommand.Path + "'"
    Start-Process powershell.exe -ArgumentList "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command $a" -Verb RunAs
    exit
}

# Suppress all non-critical errors
$ErrorActionPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'SilentlyContinue'

$PrinterName = '${driverNameSafe}'
$PrinterIP = '${ipTrimmed}'
$PortName = 'IP_${ipTrimmed}'
$DownloadUrl = '${downloadUrl}'
$WorkDir = "$env:TEMP\\unitech_drv_${ts}"
$FileExt = '${fileExt}'
$Failed = $false

# Hide console window
Add-Type -Name Win -Namespace Native -MemberDefinition '
[DllImport("Kernel32.dll")] public static extern IntPtr GetConsoleWindow();
[DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, Int32 nCmdShow);
' -ErrorAction SilentlyContinue
$hWnd = [Native.Win]::GetConsoleWindow()
[Native.Win]::ShowWindow($hWnd, 0) | Out-Null

# Create GUI
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

$form = New-Object System.Windows.Forms.Form
$form.Text = 'Unitech - Instalacao de Impressora'
$form.Size = New-Object System.Drawing.Size(520, 200)
$form.StartPosition = 'CenterScreen'
$form.FormBorderStyle = 'FixedDialog'
$form.MaximizeBox = $false
$form.TopMost = $true
$form.BackColor = [System.Drawing.Color]::FromArgb(30, 30, 30)
$form.ForeColor = [System.Drawing.Color]::White

$lblTitle = New-Object System.Windows.Forms.Label
$lblTitle.Text = "Driver: $PrinterName    |    IP: $PrinterIP"
$lblTitle.Location = New-Object System.Drawing.Point(20, 15)
$lblTitle.Size = New-Object System.Drawing.Size(470, 22)
$lblTitle.Font = New-Object System.Drawing.Font('Segoe UI', 10, [System.Drawing.FontStyle]::Bold)
$lblTitle.ForeColor = [System.Drawing.Color]::FromArgb(0, 200, 255)

$lblStatus = New-Object System.Windows.Forms.Label
$lblStatus.Text = 'Iniciando...'
$lblStatus.Location = New-Object System.Drawing.Point(20, 50)
$lblStatus.Size = New-Object System.Drawing.Size(470, 22)
$lblStatus.Font = New-Object System.Drawing.Font('Segoe UI', 9)

$progressBar = New-Object System.Windows.Forms.ProgressBar
$progressBar.Location = New-Object System.Drawing.Point(20, 80)
$progressBar.Size = New-Object System.Drawing.Size(465, 28)
$progressBar.Style = 'Continuous'
$progressBar.Minimum = 0
$progressBar.Maximum = 100

$lblStep = New-Object System.Windows.Forms.Label
$lblStep.Text = ''
$lblStep.Location = New-Object System.Drawing.Point(20, 118)
$lblStep.Size = New-Object System.Drawing.Size(470, 20)
$lblStep.Font = New-Object System.Drawing.Font('Segoe UI', 8)
$lblStep.ForeColor = [System.Drawing.Color]::FromArgb(150, 150, 150)

$form.Controls.AddRange(@($lblTitle, $lblStatus, $progressBar, $lblStep))

function Update-GUI { param($status, $percent, $step)
    if ($status) { $lblStatus.Text = $status }
    $progressBar.Value = [Math]::Min([int]$percent, 100)
    if ($step) { $lblStep.Text = $step }
    $form.Refresh()
    [System.Windows.Forms.Application]::DoEvents()
}

$form.Show()
Update-GUI 'Preparando instalacao...' 2 ''

New-Item -ItemType Directory -Path $WorkDir -Force | Out-Null
$PackagePath = "$WorkDir\\driver_package.$FileExt"

# --- STEP 1: Download ---
Update-GUI 'Baixando driver da nuvem...' 5 'Etapa 1 de 5'
try {
    Invoke-WebRequest -Uri $DownloadUrl -OutFile $PackagePath -UseBasicParsing
    Update-GUI 'Download concluido.' 20 'Etapa 1 de 5 - Concluida'
} catch {
    [System.Windows.Forms.MessageBox]::Show("Falha no download: $($_.Exception.Message)", 'Erro - Unitech', 'OK', 'Error') | Out-Null
    $form.Close()
    exit 1
}

# --- STEP 2: Extract ---
Update-GUI 'Preparando arquivos do driver...' 22 'Etapa 2 de 5'
$ExtractDir = "$WorkDir\\extracted"
New-Item -ItemType Directory -Path $ExtractDir -Force | Out-Null
try {
${extractBlock}
    Update-GUI 'Arquivos preparados.' 30 'Etapa 2 de 5 - Concluida'
} catch {
    [System.Windows.Forms.MessageBox]::Show("Falha ao preparar arquivos: $($_.Exception.Message)", 'Erro - Unitech', 'OK', 'Error') | Out-Null
    $form.Close()
    exit 1
}

# --- STEP 3: Install driver ---
Update-GUI 'Instalando driver no Windows...' 35 'Etapa 3 de 5 - Isso pode levar alguns minutos'

# Snapshot ALL printer drivers BEFORE any installation (for delta detection in both exe and zip flows)
$driversBeforeInstall = @()
Get-PrinterDriver -ErrorAction SilentlyContinue | ForEach-Object { $driversBeforeInstall += $_.Name }

# Check if this is an .exe installer
$isExeInstaller = '${isExe}' -eq 'true'
$exeFile = Get-ChildItem -Path $ExtractDir -Filter '*.exe' -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1

if ($isExeInstaller -and $exeFile) {
    Write-Host '       Detectado instalador .exe - extraindo driver SEM instalar software...'
    Write-Host "       Arquivo: $($exeFile.FullName)"
    
    $exeExtractDir = "$WorkDir\\exe_extracted"
    New-Item -ItemType Directory -Path $exeExtractDir -Force | Out-Null
    $extracted = $false
    
    $installedDriver = $null
    
        # --- Method 1: ZIP self-extracting ---
        if (-not $extracted) {
            Write-Host '       Metodo 1: Tentando como ZIP auto-extraivel...'
            try {
                $zipCopy = "$exeExtractDir\\temp.zip"
                Copy-Item -Path $exeFile.FullName -Destination $zipCopy -Force
                Expand-Archive -Path $zipCopy -DestinationPath $exeExtractDir -Force -ErrorAction Stop
                Remove-Item $zipCopy -Force -ErrorAction SilentlyContinue
                $infFound = Get-ChildItem -Path $exeExtractDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                if ($infFound -and $infFound.Count -gt 0) {
                    Write-Host "       OK - ZIP extraido! $($infFound.Count) .inf encontrado(s)." -ForegroundColor Green
                    $extracted = $true
                }
            } catch {
                Write-Host '       ZIP falhou.' -ForegroundColor DarkGray
                Remove-Item "$exeExtractDir\\temp.zip" -Force -ErrorAction SilentlyContinue
            }
        }
        
        # --- Method 2: 7-Zip extraction ---
        if (-not $extracted) {
            $sevenZipPaths = @(
                'C:\\Program Files\\7-Zip\\7z.exe',
                'C:\\Program Files (x86)\\7-Zip\\7z.exe',
                (Get-Command 7z -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue)
            ) | Where-Object { $_ -and (Test-Path $_ -ErrorAction SilentlyContinue) }
            
            if ($sevenZipPaths) {
                $sevenZip = $sevenZipPaths | Select-Object -First 1
                Write-Host "       Metodo 2: Extraindo com 7-Zip ($sevenZip)..."
                try {
                    $7zDir = "$exeExtractDir\\7z_out"
                    New-Item -ItemType Directory -Path $7zDir -Force | Out-Null
                    $7zResult = & $sevenZip x "$($exeFile.FullName)" "-o$7zDir" -y -bso0 -bse0 2>&1
                    $infFound = Get-ChildItem -Path $7zDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                    if ($infFound -and $infFound.Count -gt 0) {
                        Copy-Item -Path "$7zDir\\*" -Destination $exeExtractDir -Recurse -Force
                        Write-Host "       OK - 7-Zip extraiu $($infFound.Count) .inf encontrado(s)." -ForegroundColor Green
                        $extracted = $true
                    } else {
                        Write-Host '       7-Zip: nenhum .inf direto. Tentando extrair camadas internas...' -ForegroundColor DarkGray
                        $innerArchives = Get-ChildItem -Path $7zDir -Recurse -Include '*.msi','*.cab','*.7z','*.zip' -ErrorAction SilentlyContinue
                        foreach ($inner in $innerArchives) {
                            $innerDir = "$7zDir\\inner_$($inner.BaseName)"
                            New-Item -ItemType Directory -Path $innerDir -Force | Out-Null
                            & $sevenZip x "$($inner.FullName)" "-o$innerDir" -y -bso0 -bse0 2>&1 | Out-Null
                        }
                        $infFound = Get-ChildItem -Path $7zDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                        if ($infFound -and $infFound.Count -gt 0) {
                            Copy-Item -Path "$7zDir\\*" -Destination $exeExtractDir -Recurse -Force
                            Write-Host "       OK - 7-Zip (camada interna) extraiu $($infFound.Count) .inf." -ForegroundColor Green
                            $extracted = $true
                        }
                    }
                } catch {
                    Write-Host "       7-Zip falhou: $_" -ForegroundColor DarkGray
                }
            } else {
                Write-Host '       Metodo 2: 7-Zip nao encontrado no sistema. Pulando...' -ForegroundColor DarkGray
            }
        }
        
        # --- Method 3: Common installer extraction flags ---
        if (-not $extracted) {
            Write-Host '       Metodo 3: Tentando flags de extracao silenciosa...'
            $extractAttempts = @(
                @("/extract:$exeExtractDir", '/quiet'),
                @("/extract", "/path:$exeExtractDir", '/quiet'),
                @("-o$exeExtractDir", '-y'),
                @("/D=$exeExtractDir", '/S'),
                @('/VERYSILENT', '/SUPPRESSMSGBOXES', '/NORESTART', "/DIR=$exeExtractDir"),
                @("/a", "/s", "/extract", "/p $exeExtractDir"),
                @("/b$exeExtractDir", '/s', '/v/qn'),
                @("/s", "/e", "/f $exeExtractDir")
            )
            foreach ($flags in $extractAttempts) {
                try {
                    $flagStr = $flags -join ' '
                    Write-Host "         Tentando: $flagStr" -ForegroundColor DarkGray
                    
                    $proc = Start-Process -FilePath $exeFile.FullName -ArgumentList $flags -PassThru -WindowStyle Hidden -ErrorAction Stop
                    $proc | Wait-Process -Timeout 15 -ErrorAction SilentlyContinue
                    if (-not $proc.HasExited) { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue }
                    
                    $exeName = [System.IO.Path]::GetFileNameWithoutExtension($exeFile.Name)
                    Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -like "*$exeName*" -or ($_.MainWindowTitle -ne '' -and $_.Path -and $_.Path -like "*$($exeFile.DirectoryName)*") } | ForEach-Object {
                        Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
                    }
                    
                    $infFound = Get-ChildItem -Path $exeExtractDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                    if ($infFound -and $infFound.Count -gt 0) {
                        Write-Host "       OK - Extraido com flags! $($infFound.Count) .inf encontrado(s)." -ForegroundColor Green
                        $extracted = $true
                        break
                    }
                } catch {
                    # Continue to next attempt
                }
            }
        }
        
        # --- Method 4: Monitor temp directories ---
        if (-not $extracted) {
            Write-Host '       Metodo 4: Capturando arquivos temporarios do instalador...'
            
            $tempDirs = @($env:TEMP, "$env:LOCALAPPDATA\\Temp", "$env:SystemRoot\\Temp", "$env:ProgramData")
            $beforeFiles = @{}
            foreach ($td in $tempDirs) {
                if (Test-Path $td) {
                    $beforeFiles[$td] = Get-ChildItem -Path $td -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
                }
            }
            
            $exeProc = Start-Process -FilePath $exeFile.FullName -PassThru -WindowStyle Hidden -ErrorAction SilentlyContinue
            $waitSeconds = 15
            for ($i = 0; $i -lt $waitSeconds; $i++) {
                Start-Sleep -Seconds 1
                if ($exeProc.HasExited) { break }
            }
            if (-not $exeProc.HasExited) {
                Stop-Process -Id $exeProc.Id -Force -ErrorAction SilentlyContinue
                Start-Sleep -Seconds 1
            }
            Get-Process | Where-Object { $_.MainWindowTitle -ne '' -and $_.StartTime -gt (Get-Date).AddSeconds(-($waitSeconds+5)) } | ForEach-Object {
                if ($_.Path -and $_.Path -like "*$($exeFile.DirectoryName)*") {
                    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
                }
            }
            
            foreach ($td in $tempDirs) {
                if (Test-Path $td) {
                    $afterInfs = Get-ChildItem -Path $td -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }
                    $newInfs = $afterInfs | Where-Object { $_ -notin $beforeFiles[$td] }
                    if ($newInfs -and $newInfs.Count -gt 0) {
                        foreach ($newInf in $newInfs) {
                            $infDir = Split-Path $newInf -Parent
                            Copy-Item -Path "$infDir\\*" -Destination $exeExtractDir -Recurse -Force -ErrorAction SilentlyContinue
                        }
                        $infFound = Get-ChildItem -Path $exeExtractDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                        if ($infFound -and $infFound.Count -gt 0) {
                            Write-Host "       OK - Capturado dos temporarios! $($infFound.Count) .inf encontrado(s)." -ForegroundColor Green
                            $extracted = $true
                            break
                        }
                    }
                }
            }
            
            if (-not $extracted) {
                $currentDrivers = Get-PrinterDriver -ErrorAction SilentlyContinue
                $newDrivers = $currentDrivers | Where-Object { $_.Name -notin $driversBeforeInstall }
                if ($newDrivers) {
                    $installedDriver = $newDrivers | Select-Object -First 1
                    Write-Host "       OK - Driver registrado pelo instalador (delta): $($installedDriver.Name)" -ForegroundColor Green
                }
            }
        }
        
        if ($extracted) {
            Write-Host '       Registrando driver via pnputil (sem instalar software)...'
            $pnpOutput = & pnputil /add-driver "$exeExtractDir\\*.inf" /install /subdirs 2>&1
            $pnpOutput | ForEach-Object { Write-Host "       $_" }
            
            $publishedInfs = @()
            foreach ($line in $pnpOutput) {
                if ($line -match 'oem\\d+\\.inf') {
                    $publishedInfs += $Matches[0]
                }
            }
            
            if ($LASTEXITCODE -ne 0) {
                $infFiles2 = Get-ChildItem -Path $exeExtractDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                foreach ($inf2 in $infFiles2) {
                    $r2 = & pnputil /add-driver "$($inf2.FullName)" /install 2>&1
                    $r2 | ForEach-Object { Write-Host "         $_" }
                    foreach ($line in $r2) {
                        if ($line -match 'oem\\d+\\.inf') { $publishedInfs += $Matches[0] }
                    }
                    if ($LASTEXITCODE -eq 0) { break }
                }
            }
            
            Start-Sleep -Seconds 2
            $installedDriver = $null
            
            # Strategy 0: Find driver by published OEM inf path
            if (-not $installedDriver -and $publishedInfs.Count -gt 0) {
                foreach ($oemInf in ($publishedInfs | Select-Object -Unique)) {
                    $found = Get-PrinterDriver -ErrorAction SilentlyContinue | Where-Object { $_.InfPath -like "*$oemInf*" }
                    if ($found) {
                        $installedDriver = $found | Select-Object -First 1
                        Write-Host "       OK - Driver encontrado via OEM inf ($oemInf): $($installedDriver.Name)" -ForegroundColor Green
                        break
                    }
                }
            }
            
            # Strategy 1: Parse .inf
            if (-not $installedDriver) {
                $exeInfFiles = Get-ChildItem -Path $exeExtractDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
                
                $infMap = @{}
                foreach ($oemInf in ($publishedInfs | Select-Object -Unique)) {
                    $oemInfPath = Join-Path $env:windir "INF\\$oemInf"
                    if (Test-Path $oemInfPath) { $infMap[$oemInf] = $oemInfPath }
                }
                
                foreach ($infFile in $exeInfFiles) {
                    $infContent = Get-Content $infFile.FullName -Encoding Default -ErrorAction SilentlyContinue
                    
                    $strings = @{}
                    $inStrings = $false
                    foreach ($ln in $infContent) {
                        $t = $ln.Trim()
                        if ($t -match '^\\[Strings\\]') { $inStrings = $true; continue }
                        if ($inStrings -and $t -match '^\\[') { $inStrings = $false; continue }
                        if ($inStrings -and $t -match '^([^;]+?)\s*=\s*"(.+?)"') {
                            $strings[$Matches[1].Trim()] = $Matches[2]
                        }
                    }
                    
                    $modelSectionNames = @()
                    $inMfr = $false
                    foreach ($ln in $infContent) {
                        $t = $ln.Trim()
                        if ($t -match '^\\[Manufacturer\\]') { $inMfr = $true; continue }
                        if ($inMfr -and $t -match '^\\[') { $inMfr = $false; continue }
                        if (-not $inMfr) { continue }
                        if ($t -match '^;' -or $t.Length -eq 0) { continue }
                        if ($t -match '=\s*(.+)') {
                            $parts = $Matches[1] -split ','
                            foreach ($p in $parts) {
                                $sec = $p.Trim()
                                if ($sec.Length -gt 1) { $modelSectionNames += $sec }
                            }
                        }
                    }
                    $modelSectionNames += 'Models'
                    $modelSectionNames = $modelSectionNames | Select-Object -Unique
                    
                    $modelNames = @()
                    $currentSection = ''
                    foreach ($ln in $infContent) {
                        $t = $ln.Trim()
                        if ($t -match '^\\[(.+)\\]') { $currentSection = $Matches[1]; continue }
                        $isModelSection = $false
                        foreach ($secName in $modelSectionNames) {
                            if ($currentSection -eq $secName -or $currentSection -like "$secName.*") {
                                $isModelSection = $true; break
                            }
                        }
                        if (-not $isModelSection) { continue }
                        if ($t -match '^;' -or $t.Length -eq 0) { continue }
                        
                        $entryName = $null
                        if ($t -match '^"(.+?)"\s*=') {
                            $entryName = $Matches[1]
                        } elseif ($t -match '^(%[^%]+%)\s*=') {
                            $varName = $Matches[1].Trim('%')
                            if ($strings.ContainsKey($varName)) { $entryName = $strings[$varName] }
                        } elseif ($t -match '^([^;=\[%].+?)\s*=') {
                            $parsed = $Matches[1].Trim().Trim('"')
                            if ($parsed.Length -gt 3) { $entryName = $parsed }
                        }
                        if ($entryName -and $entryName.Length -gt 3) { $modelNames += $entryName }
                    }
                    
                    $modelNames = $modelNames | Select-Object -Unique
                    
                    foreach ($parsedName in $modelNames) {
                        $tryDriver = Get-PrinterDriver -Name $parsedName -ErrorAction SilentlyContinue
                        if ($tryDriver) {
                            $installedDriver = $tryDriver
                            break
                        }
                        foreach ($oemInfPath in $infMap.Values) {
                            try {
                                Add-PrinterDriver -Name $parsedName -InfPath $oemInfPath -ErrorAction Stop
                                $installedDriver = Get-PrinterDriver -Name $parsedName -ErrorAction SilentlyContinue
                                if ($installedDriver) { break }
                            } catch { }
                        }
                        if ($installedDriver) { break }
                        try {
                            Add-PrinterDriver -Name $parsedName -InfPath $infFile.FullName -ErrorAction Stop
                            $installedDriver = Get-PrinterDriver -Name $parsedName -ErrorAction SilentlyContinue
                            if ($installedDriver) { break }
                        } catch { }
                    }
                    if ($installedDriver) { break }
                }
            }
            
            # Strategy 1.5: Get-WindowsDriver
            if (-not $installedDriver -and $publishedInfs.Count -gt 0) {
                foreach ($oemInf in ($publishedInfs | Select-Object -Unique)) {
                    $oemPath = Join-Path $env:windir "INF\\$oemInf"
                    if (Test-Path $oemPath) {
                        try {
                            $wdInfo = Get-WindowsDriver -Online -Driver $oemPath -ErrorAction SilentlyContinue
                            if ($wdInfo) {
                                $hwDescs = @($wdInfo | ForEach-Object { $_.HardwareDescription } | Where-Object { $_ -and $_.Length -gt 3 } | Select-Object -Unique)
                                foreach ($hwDesc in $hwDescs) {
                                    try {
                                        Add-PrinterDriver -Name $hwDesc -InfPath $oemPath -ErrorAction Stop
                                        $installedDriver = Get-PrinterDriver -Name $hwDesc -ErrorAction SilentlyContinue
                                        if ($installedDriver) { break }
                                    } catch { }
                                }
                            }
                        } catch { }
                    }
                    if ($installedDriver) { break }
                }
            }
            
            # Strategy 2: Delta
            if (-not $installedDriver) {
                $currentDrivers = Get-PrinterDriver -ErrorAction SilentlyContinue
                $newDrivers = $currentDrivers | Where-Object { $_.Name -notin $driversBeforeInstall }
                if ($newDrivers) {
                    $installedDriver = $newDrivers | Select-Object -First 1
                }
            }
        }
        
        if (-not $installedDriver) {
            $Failed = $true
    }
} else {

# --- INF/ZIP flow ---
$infFiles = Get-ChildItem -Path $ExtractDir -Filter '*.inf' -Recurse -ErrorAction SilentlyContinue
if (-not $infFiles -or $infFiles.Count -eq 0) {
    [System.Windows.Forms.MessageBox]::Show("Nenhum arquivo .inf encontrado no pacote.", 'Erro - Unitech', 'OK', 'Error') | Out-Null
    $form.Close()
    exit 1
}

$supportFiles = Get-ChildItem -Path $ExtractDir -Recurse -Include '*.dll','*.cat','*.gpd','*.xml','*.ppd' -ErrorAction SilentlyContinue

# Register ALL inf files
$pnpOutput = & pnputil /add-driver "$ExtractDir\\*.inf" /install /subdirs 2>&1
$pnpExitCode = $LASTEXITCODE

if ($pnpExitCode -ne 0) {
    foreach ($inf in $infFiles) {
        $r = & pnputil /add-driver "$($inf.FullName)" /install 2>&1
        if ($LASTEXITCODE -eq 0) { break }
    }
}

# Strategy C: try each subdirectory
if ($true) {
    $infDirs = $infFiles | ForEach-Object { $_.DirectoryName } | Sort-Object -Unique
    foreach ($dir in $infDirs) {
        if ($dir -eq $ExtractDir) { continue }
        $r = & pnputil /add-driver "$dir\\*.inf" /install /subdirs 2>&1
        if ($LASTEXITCODE -eq 0) { break }
    }
}

Start-Sleep -Seconds 2

$zipPublishedInfs = @()
if ($pnpOutput) {
    foreach ($line in $pnpOutput) {
        if ($line -match 'oem\\d+\\.inf') { $zipPublishedInfs += $Matches[0] }
    }
}

$installedDriver = $null

# Strategy 0: OEM inf
if ($zipPublishedInfs.Count -gt 0) {
    foreach ($oemInf in ($zipPublishedInfs | Select-Object -Unique)) {
        $found = Get-PrinterDriver -ErrorAction SilentlyContinue | Where-Object { $_.InfPath -like "*$oemInf*" }
        if ($found) {
            $installedDriver = $found | Select-Object -First 1
            break
        }
    }
}

# Strategy 1: Parse .inf
if (-not $installedDriver) {
    foreach ($infFile in $infFiles) {
        $infContent = Get-Content $infFile.FullName -Encoding Default -ErrorAction SilentlyContinue
        
        $strings = @{}
        $inStrings = $false
        foreach ($ln in $infContent) {
            $t = $ln.Trim()
            if ($t -match '^\\[Strings\\]') { $inStrings = $true; continue }
            if ($inStrings -and $t -match '^\\[') { $inStrings = $false; continue }
            if ($inStrings -and $t -match '^([^;]+?)\s*=\s*"(.+?)"') {
                $strings[$Matches[1].Trim()] = $Matches[2]
            }
        }
        
        $modelSectionNames = @()
        $inMfr = $false
        foreach ($ln in $infContent) {
            $t = $ln.Trim()
            if ($t -match '^\\[Manufacturer\\]') { $inMfr = $true; continue }
            if ($inMfr -and $t -match '^\\[') { $inMfr = $false; continue }
            if (-not $inMfr) { continue }
            if ($t -match '^;' -or $t.Length -eq 0) { continue }
            if ($t -match '=\s*(.+)') {
                $parts = $Matches[1] -split ','
                foreach ($p in $parts) {
                    $sec = $p.Trim()
                    if ($sec.Length -gt 1) { $modelSectionNames += $sec }
                }
            }
        }
        $modelSectionNames += 'Models'
        $modelSectionNames = $modelSectionNames | Select-Object -Unique
        
        $modelNames = @()
        $currentSection = ''
        foreach ($ln in $infContent) {
            $t = $ln.Trim()
            if ($t -match '^\\[(.+)\\]') { $currentSection = $Matches[1]; continue }
            $isModelSection = $false
            foreach ($secName in $modelSectionNames) {
                if ($currentSection -eq $secName -or $currentSection -like "$secName.*") {
                    $isModelSection = $true; break
                }
            }
            if (-not $isModelSection) { continue }
            if ($t -match '^;' -or $t.Length -eq 0) { continue }
            
            $entryName = $null
            if ($t -match '^"(.+?)"\s*=') {
                $entryName = $Matches[1]
            } elseif ($t -match '^(%[^%]+%)\s*=') {
                $varName = $Matches[1].Trim('%')
                if ($strings.ContainsKey($varName)) { $entryName = $strings[$varName] }
            } elseif ($t -match '^([^;=\[%].+?)\s*=') {
                $parsed = $Matches[1].Trim().Trim('"')
                if ($parsed.Length -gt 3) { $entryName = $parsed }
            }
            if ($entryName -and $entryName.Length -gt 3) { $modelNames += $entryName }
        }
        
        $uniqueModels = $modelNames | Select-Object -Unique
        
        foreach ($parsedName in $uniqueModels) {
            $tryDriver = Get-PrinterDriver -Name $parsedName -ErrorAction SilentlyContinue
            if ($tryDriver) {
                $installedDriver = $tryDriver
                break
            }
            
            foreach ($oemInf in ($zipPublishedInfs | Select-Object -Unique)) {
                $oemPath = Join-Path $env:windir "INF\\$oemInf"
                if (Test-Path $oemPath) {
                    try {
                        Add-PrinterDriver -Name $parsedName -InfPath $oemPath -ErrorAction Stop
                        $installedDriver = Get-PrinterDriver -Name $parsedName -ErrorAction SilentlyContinue
                        if ($installedDriver) { break }
                    } catch { }
                }
            }
            if ($installedDriver) { break }
            
            try {
                Add-PrinterDriver -Name $parsedName -InfPath $infFile.FullName -ErrorAction Stop
                $installedDriver = Get-PrinterDriver -Name $parsedName -ErrorAction SilentlyContinue
                if ($installedDriver) { break }
            } catch { }
        }
        if ($installedDriver) { break }
    }
}

# Strategy 1.5: Get-WindowsDriver
if (-not $installedDriver -and $zipPublishedInfs.Count -gt 0) {
    foreach ($oemInf in ($zipPublishedInfs | Select-Object -Unique)) {
        $oemPath = Join-Path $env:windir "INF\\$oemInf"
        if (Test-Path $oemPath) {
            try {
                $wdInfo = Get-WindowsDriver -Online -Driver $oemPath -ErrorAction SilentlyContinue
                if ($wdInfo) {
                    $hwDescs = @($wdInfo | ForEach-Object { $_.HardwareDescription } | Where-Object { $_ -and $_.Length -gt 3 } | Select-Object -Unique)
                    foreach ($hwDesc in $hwDescs) {
                        try {
                            Add-PrinterDriver -Name $hwDesc -InfPath $oemPath -ErrorAction Stop
                            $installedDriver = Get-PrinterDriver -Name $hwDesc -ErrorAction SilentlyContinue
                            if ($installedDriver) { break }
                        } catch { }
                    }
                }
            } catch { }
        }
        if ($installedDriver) { break }
    }
}

# Strategy 2: Delta
if (-not $installedDriver) {
    $currentDrivers = Get-PrinterDriver -ErrorAction SilentlyContinue
    $newDrivers = $currentDrivers | Where-Object { $_.Name -notin $driversBeforeInstall }
    if ($newDrivers) {
        $installedDriver = $newDrivers | Select-Object -First 1
    }
}

} # end of else (INF/ZIP flow)

if (-not $installedDriver) {
    $nl = [char]10
    $availDrivers = (Get-PrinterDriver -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Name) -join $nl
    [System.Windows.Forms.MessageBox]::Show("Nao foi possivel encontrar o driver no sistema." + $nl + $nl + "Drivers disponiveis:" + $nl + $availDrivers, 'Erro - Unitech', 'OK', 'Error') | Out-Null
    $form.Close()
    exit 1
}

$realName = $installedDriver.Name

# --- STEP 4: TCP/IP Port ---
Update-GUI 'Criando porta TCP/IP...' 75 'Etapa 4 de 5'
try {
    $existingPort = Get-PrinterPort -Name $PortName -ErrorAction SilentlyContinue
    if (-not $existingPort) {
        Add-PrinterPort -Name $PortName -PrinterHostAddress $PrinterIP
    }
} catch {
    [System.Windows.Forms.MessageBox]::Show("Falha ao criar porta: $($_.Exception.Message)", 'Erro - Unitech', 'OK', 'Error') | Out-Null
    $form.Close()
    exit 1
}

# --- STEP 5: Add Printer ---
Update-GUI 'Adicionando impressora...' 85 'Etapa 5 de 5'
try {
    $existingPrinter = Get-Printer -Name $PrinterName -ErrorAction SilentlyContinue
    if ($existingPrinter) {
        Set-Printer -Name $PrinterName -PortName $PortName -DriverName $realName
    } else {
        Add-Printer -DriverName $realName -Name $PrinterName -PortName $PortName -ErrorAction Stop
    }
} catch {
    $Failed = $true
}

Remove-Item -Path $WorkDir -Recurse -Force -ErrorAction SilentlyContinue

if ($Failed) {
    Update-GUI 'Instalacao falhou.' 100 ''
    [System.Windows.Forms.MessageBox]::Show("A instalacao da impressora falhou.", 'Erro - Unitech', 'OK', 'Error') | Out-Null
} else {
    Update-GUI 'Impressora instalada com sucesso!' 100 ''
    $progressBar.ForeColor = [System.Drawing.Color]::FromArgb(0, 200, 100)
    $lblStatus.ForeColor = [System.Drawing.Color]::FromArgb(0, 220, 100)
    $form.Refresh()
    [System.Windows.Forms.MessageBox]::Show("Impressora instalada com sucesso!$([char]10)$([char]10)Nome: $PrinterName$([char]10)IP: $PrinterIP$([char]10)Driver: $realName", 'Unitech', 'OK', 'Information') | Out-Null
}
$form.Close()
`;

    // Download .ps1 file
    const blob = new Blob([ps1Content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `instalar_${driverName.replace(/[^a-zA-Z0-9]/g, "_")}_${ipTrimmed}.ps1`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 5000);

    setGeneratingBat(false);
    toast.success("Arquivo baixado! Clique com botão direito no arquivo > 'Executar com PowerShell'.", { duration: 8000 });
  };

  const startEdit = (d: Driver) => {
    setEditId(d.id);
    setEditForm({ name: d.name, version: d.version, url: d.url, notes: d.notes });
  };

  const handleEditSave = async () => {
    if (!editId || !editForm.name.trim()) {
      toast.error("Nome é obrigatório.");
      return;
    }

    setEditSaving(true);

    const { error } = await supabase.from("drivers").update({
      name: editForm.name.trim(),
      version: editForm.version.trim(),
      url: editForm.url.trim(),
      notes: editForm.notes.trim(),
    }).eq("id", editId);
    setEditSaving(false);
    if (error) {
      toast.error("Erro ao atualizar: " + error.message);
      return;
    }
    toast.success("Driver atualizado!");
    setEditId(null);
    fetchDrivers();
  };

  const handleDeleteFile = async (driver: Driver) => {
    if (!driver.driver_file_path) return;
    await supabase.storage.from("drivers").remove([driver.driver_file_path]);
    await supabase.from("drivers").update({ driver_file_path: "" }).eq("id", driver.id);
    toast.success("Arquivo removido.");
    fetchDrivers();
  };

  const hasCloudFile = (d: Driver) => !!d.driver_file_path;

  return (
    <div className="space-y-3 pb-6 animate-fade-in">
      <p className="text-xs text-muted-foreground">
        {drivers.length} driver{drivers.length !== 1 ? "s" : ""} cadastrado{drivers.length !== 1 ? "s" : ""}
      </p>

      {manufacturers.map(mfr => {
        const mfrDrivers = drivers.filter(d => d.manufacturer_id === mfr.id);
        const expanded = expandedMfr === mfr.id;

        return (
          <div key={mfr.id} className="rounded-lg border-2 border-border bg-card overflow-hidden">
            <div className="w-full px-4 py-3 flex items-center gap-3">
              <button
                onClick={() => setExpandedMfr(expanded ? null : mfr.id)}
                className="flex-1 flex items-center gap-3 text-left active:bg-muted/50 transition-colors"
              >
                <HardDrive size={16} className="text-primary shrink-0" />
                <span className="flex-1 font-semibold text-sm text-card-foreground">{mfr.name}</span>
                <span className="text-xs text-muted-foreground mr-2">{mfrDrivers.length}</span>
                {expanded ? <ChevronUp size={18} className="text-muted-foreground" /> : <ChevronDown size={18} className="text-muted-foreground" />}
              </button>
              {isAdmin && (
                <button
                  onClick={(e) => { e.stopPropagation(); setDeleteMfrId(mfr.id); }}
                  className="p-1.5 rounded-md text-destructive hover:bg-destructive/10 transition-colors"
                  title="Excluir fabricante"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>

            {expanded && (
              <div className="px-4 pb-4 pt-1 space-y-2 border-t border-border animate-slide-up">
                {mfrDrivers.length === 0 && (
                  <p className="text-xs text-muted-foreground py-2">Nenhum driver cadastrado para este fabricante.</p>
                )}
                {mfrDrivers.map(d => (
                  <div key={d.id} className="bg-muted/30 rounded-md p-2.5 space-y-2">
                    {editId === d.id ? (
                      <div className="space-y-2">
                        <input
                          value={editForm.name}
                          onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))}
                          placeholder="Nome do driver *"
                          className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                        />
                        <input
                          value={editForm.version}
                          onChange={e => setEditForm(f => ({ ...f, version: e.target.value }))}
                          placeholder="Versão"
                          className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                        />
                        <input
                          value={editForm.url}
                          onChange={e => setEditForm(f => ({ ...f, url: e.target.value }))}
                          placeholder="URL de download externo"
                          className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                        />
                        <input
                          value={editForm.notes}
                          onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                          placeholder="Observações"
                          className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                        />
                        {/* Upload file for edit */}
                        <input
                          ref={editFileInputRef}
                          type="file"
                          accept=".zip,.rar,.7z,.exe,.inf,.cab"
                          onChange={e => handleFileUpload(e, true)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => editFileInputRef.current?.click()}
                          disabled={uploading}
                          className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/30 px-3 py-3 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                        >
                          {uploading ? (
                            <><Loader2 size={16} className="animate-spin" /> Enviando...</>
                          ) : hasCloudFile(d) ? (
                            <><Cloud size={16} className="text-primary" /> <span className="text-primary font-medium">Substituir arquivo na nuvem</span></>
                          ) : (
                            <><Upload size={16} /> Enviar arquivo do driver</>
                          )}
                        </button>
                        {hasCloudFile(d) && (
                          <button
                            onClick={() => handleDeleteFile(d)}
                            className="text-xs text-destructive hover:underline"
                          >
                            Remover arquivo da nuvem
                          </button>
                        )}
                        <div className="flex gap-2">
                          <button
                            onClick={handleEditSave}
                            disabled={editSaving}
                            className="flex-1 bg-primary text-primary-foreground rounded-lg py-2 text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                          >
                            {editSaving ? <><Loader2 size={14} className="animate-spin" /> Salvando...</> : "Salvar"}
                          </button>
                          <button onClick={() => setEditId(null)} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                    <div className="flex items-start gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-medium text-card-foreground truncate">{d.name}</p>
                          {hasCloudFile(d) && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">
                              <Cloud size={10} /> Nuvem
                            </span>
                          )}
                        </div>
                        {d.version && <p className="text-xs text-muted-foreground">v{d.version}</p>}
                        {d.notes && <p className="text-xs text-muted-foreground mt-0.5">{d.notes}</p>}
                        {d.url && (
                          <a href={d.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline mt-1">
                            <Download size={12} /> Download externo
                          </a>
                        )}
                        <p className="flex items-center gap-1 text-[10px] text-muted-foreground mt-1.5">
                          <User size={10} />
                          <span>Técnico: <strong className="text-card-foreground">{(d.created_by && profileNames[d.created_by]) || "—"}</strong></span>
                          {d.created_at && <span>· {new Date(d.created_at).toLocaleDateString("pt-BR")}</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {!hasCloudFile(d) && isAdmin && (
                          <>
                            <input
                              type="file"
                              accept=".zip,.rar,.7z,.exe,.inf,.cab"
                              onChange={e => {
                                const file = e.target.files?.[0];
                                if (!file || !user) return;
                                const doUpload = async () => {
                                  setUploading(true);
                                  const ext = file.name.split(".").pop()?.toLowerCase();
                                  const path = `${user.id}/${Date.now()}.${ext}`;
                                  const { error } = await supabase.storage.from("drivers").upload(path, file);
                                  if (error) { toast.error("Erro: " + error.message); setUploading(false); return; }
                                  await supabase.from("drivers").update({ driver_file_path: path }).eq("id", d.id);
                                  toast.success("Arquivo enviado!");
                                  setUploading(false);
                                  fetchDrivers();
                                };
                                doUpload();
                              }}
                              className="hidden"
                              id={`upload-${d.id}`}
                            />
                            <button
                              onClick={() => document.getElementById(`upload-${d.id}`)?.click()}
                              disabled={uploading}
                              className="p-1.5 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                              title="Enviar arquivo do driver"
                            >
                              <CloudUpload size={14} />
                            </button>
                          </>
                        )}
                        {hasCloudFile(d) && (
                          <button
                            onClick={() => {
                              setInstallDriverId(installDriverId === d.id ? null : d.id);
                              setInstallIp("");
                            }}
                            className={`p-1.5 rounded-md transition-colors ${
                              installDriverId === d.id
                                ? "bg-primary text-primary-foreground"
                                : "text-primary hover:bg-primary/10"
                            }`}
                            title="Instalar impressora"
                          >
                            <Printer size={14} />
                          </button>
                        )}
                        <button onClick={() => startEdit(d)} className="text-muted-foreground hover:text-primary p-1 transition-colors" title="Editar driver">
                          <Pencil size={14} />
                        </button>
                        {isAdmin && (
                          <button onClick={() => setDeleteId(d.id)} className="text-destructive hover:text-destructive/80 p-1">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    {installDriverId === d.id && hasCloudFile(d) && (
                      <div className="space-y-2 pt-2 border-t border-border">
                        <label className="text-xs font-semibold text-muted-foreground">IP da Impressora</label>
                        <input
                          value={installIp}
                          onChange={e => setInstallIp(e.target.value.replace(/[^0-9.]/g, ""))}
                          placeholder="192.168.1.100"
                          maxLength={15}
                          className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary font-mono tracking-wider"
                        />
                        <button
                          onClick={() => handleInstall(d, installIp)}
                          disabled={generatingBat}
                          className="w-full bg-primary text-primary-foreground rounded-lg py-2.5 text-sm font-semibold hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          {generatingBat ? (
                            <><Loader2 size={16} className="animate-spin" /> Gerando...</>
                          ) : (
                            <><Printer size={16} /> Instalar Impressora</>
                          )}
                        </button>
                        <p className="text-xs text-muted-foreground text-center">
                          Baixa 1 arquivo .ps1 que instala automaticamente.
                        </p>
                      </div>
                    )}
                      </>
                    )}
                  </div>
                ))}

                {showAdd === mfr.id ? (
                  <div className="space-y-2 pt-2 border-t border-border">
                    <input
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="Nome do driver *"
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                    />
                    <input
                      value={form.version}
                      onChange={e => setForm(f => ({ ...f, version: e.target.value }))}
                      placeholder="Versão (ex: 5.2.1)"
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                    />
                    <input
                      value={form.url}
                      onChange={e => setForm(f => ({ ...f, url: e.target.value }))}
                      placeholder="URL de download externo (opcional)"
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                    />
                    <input
                      value={form.notes}
                      onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                      placeholder="Observações (opcional)"
                      className="w-full rounded-lg border-2 border-border bg-card px-3 py-2 text-sm focus:outline-none focus:border-primary"
                    />

                    {/* File upload */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".zip,.rar,.7z,.exe,.inf,.cab"
                      onChange={e => handleFileUpload(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-muted/30 px-3 py-3 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors disabled:opacity-50"
                    >
                      {uploading ? (
                        <><Loader2 size={16} className="animate-spin" /> Enviando...</>
                      ) : uploadedFilePath ? (
                        <><Cloud size={16} className="text-primary" /> <span className="text-primary font-medium">Arquivo enviado ✓</span></>
                      ) : (
                        <><Upload size={16} /> Enviar arquivo do driver (ZIP, EXE, INF, etc.)</>
                      )}
                    </button>

                    <div className="flex gap-2">
                      <button
                        onClick={handleAdd}
                        disabled={saving}
                        className="flex-1 bg-primary text-primary-foreground rounded-lg py-2 text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                      >
                        {saving ? <><Loader2 size={14} className="animate-spin" /> Salvando...</> : "Salvar"}
                      </button>
                      <button onClick={() => { setShowAdd(null); setForm({ name: "", version: "", url: "", notes: "" }); setUploadedFilePath(null); }} className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground rounded-lg hover:bg-muted transition-colors">
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowAdd(mfr.id)}
                    className="flex items-center gap-1.5 text-xs text-primary font-semibold hover:text-primary/80 pt-1"
                  >
                    <Plus size={14} /> Adicionar driver
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {manufacturers.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <HardDrive size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">Nenhum fabricante cadastrado</p>
        </div>
      )}

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir driver</AlertDialogTitle>
            <AlertDialogDescription>Tem certeza que deseja excluir este driver permanentemente?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteMfrId} onOpenChange={(open) => !open && setDeleteMfrId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir fabricante</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza? Todos os drivers deste fabricante também serão excluídos permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDeleteManufacturer}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
