// ─── Printer Parts Database ─────────────────────────────────────
// Centralized database of printer components, part codes, and maintenance procedures

export interface PrinterComponent {
  id: string;
  label: string;
  code?: string;
  replacementTime?: string;
  description: string;
  x: number;
  y: number;
}

export interface MaintenanceStep {
  title: string;
  description: string;
  warning?: string;
  tip?: string;
  image?: string;
  imageLabel?: string;
}

export interface MaintenanceTask {
  id: string;
  title: string;
  icon: "toner" | "paper" | "fuser" | "roller" | "general";
  estimatedTime: string;
  difficulty: "fácil" | "médio" | "avançado";
  steps: MaintenanceStep[];
}

export interface PrinterProfile {
  id: string;
  model: string;
  manufacturer: string;
  qrCode: string;
  type: string;
  speed: string;
  components: PrinterComponent[];
  tasks: MaintenanceTask[];
}

// Image imports for Canon iR1643
import tonerUnbox from "@/assets/training/canon-ir1643-toner-unbox.jpg";
import openCover from "@/assets/training/canon-ir1643-open-cover.jpg";
import tonerRemove from "@/assets/training/canon-ir1643-toner-remove.jpg";
import tonerPrepare from "@/assets/training/canon-ir1643-toner-prepare.jpg";
import tonerInsert from "@/assets/training/canon-ir1643-toner-insert.jpg";
import fuserAccess from "@/assets/training/canon-ir1643-fuser-access.jpg";
import fuserRemove from "@/assets/training/canon-ir1643-fuser-remove.jpg";
import paperLoad from "@/assets/training/canon-ir1643-paper-load.jpg";

export const printerDatabase: PrinterProfile[] = [
  {
    id: "canon-ir1643",
    model: "iR 1643",
    manufacturer: "Canon",
    qrCode: "MODEL:CANONIR1643",
    type: "Laser Mono MFP",
    speed: "43 ppm",
    components: [
      { id: "toner", label: "Toner", code: "C-EXV 55", replacementTime: "3 min", description: "Cartucho de toner preto — rendimento ~23.000 páginas", x: 45, y: 55 },
      { id: "drum", label: "Cilindro OPC", code: "GPR-58", replacementTime: "10 min", description: "Unidade de imagem fotossensível — vida útil ~35.000 páginas", x: 30, y: 50 },
      { id: "fuser", label: "Unidade Fusora", code: "FM1-Y962", replacementTime: "15 min", description: "Conjunto de fusão com rolo aquecedor a 200°C", x: 55, y: 45 },
      { id: "pickup", label: "Rolo Pickup", code: "FL3-4044", replacementTime: "5 min", description: "Rolo de captação de papel da cassete principal", x: 40, y: 80 },
      { id: "adf", label: "ADF", description: "Alimentador automático de documentos — até 50 folhas", x: 50, y: 15 },
      { id: "panel", label: "Painel Touch", description: "Tela touchscreen colorida para operação", x: 75, y: 30 },
    ],
    tasks: [
      {
        id: "replace-toner", title: "Trocar Toner", icon: "toner", estimatedTime: "3 min", difficulty: "fácil",
        steps: [
          { title: "Abrir tampa frontal", description: "Puxe a alavanca na lateral direita e abra a tampa frontal completamente.", image: openCover, imageLabel: "Abertura da tampa frontal" },
          { title: "Remover toner usado", description: "Puxe o cartucho de toner pelo punho, girando levemente para destravar.", warning: "Cuidado para não tocar no cilindro verde (OPC).", image: tonerRemove, imageLabel: "Remoção do toner C-EXV 55" },
          { title: "Desembalar novo toner", description: "Retire o toner novo da embalagem. Remova o plástico protetor e a fita de vedação.", image: tonerUnbox, imageLabel: "Toner C-EXV 55 na embalagem" },
          { title: "Preparar novo toner", description: "Agite horizontalmente 5-6 vezes para distribuir o pó uniformemente.", image: tonerPrepare, imageLabel: "Agitando o toner" },
          { title: "Inserir novo toner", description: "Alinhe as guias laterais e empurre firmemente até ouvir o clique de travamento.", image: tonerInsert, imageLabel: "Inserindo toner na impressora" },
          { title: "Fechar tampa", description: "Feche a tampa frontal até ouvir o clique. A impressora fará calibração automática.", tip: "Imprima uma página de teste para verificar a qualidade." },
        ],
      },
      {
        id: "paper-load", title: "Abastecer Papel", icon: "paper", estimatedTime: "2 min", difficulty: "fácil",
        steps: [
          { title: "Puxar a cassete", description: "Puxe a cassete de papel (bandeja principal) completamente para fora da impressora." },
          { title: "Ajustar as guias", description: "Mova as guias laterais e traseira para o tamanho do papel desejado (A4, Carta, Ofício)." },
          { title: "Ventilar o papel", description: "Pegue a resma de papel e ventile as folhas para evitar que grudem entre si.", image: paperLoad, imageLabel: "Carregando papel A4 na cassete" },
          { title: "Colocar o papel", description: "Coloque o papel na cassete, alinhando com as guias. Não ultrapasse a marca de limite.", tip: "A face de impressão deve ficar voltada para baixo." },
          { title: "Recolocar a cassete", description: "Empurre a cassete de volta na impressora até encaixar completamente." },
        ],
      },
      {
        id: "replace-fuser", title: "Trocar Fusora", icon: "fuser", estimatedTime: "15 min", difficulty: "avançado",
        steps: [
          { title: "Desligar e esfriar", description: "Desligue a impressora e aguarde pelo menos 30 minutos para a fusora esfriar.", warning: "A fusora atinge 200°C durante operação. Risco de queimadura grave." },
          { title: "Acessar área interna", description: "Abra a tampa frontal e a tampa superior. Remova o cartucho de toner.", image: fuserAccess, imageLabel: "Acesso à fusora — alavancas roxas" },
          { title: "Liberar fusora", description: "Localize as duas alavancas roxas nas laterais da fusora. Gire ambas para a posição destravada." },
          { title: "Remover fusora", description: "Puxe a fusora para fora usando as alças laterais. Apoie em superfície plana.", tip: "Marque a orientação da fusora antes de remover.", image: fuserRemove, imageLabel: "Removendo a unidade fusora" },
          { title: "Instalar nova fusora", description: "Insira a nova fusora seguindo as guias. Trave as alavancas roxas." },
          { title: "Remontar", description: "Reinstale o toner, feche as tampas. Ligue e execute calibração pelo menu de serviço." },
        ],
      },
      {
        id: "clean-roller", title: "Limpar Rolo Pickup", icon: "roller", estimatedTime: "5 min", difficulty: "médio",
        steps: [
          { title: "Remover cassete", description: "Puxe a cassete de papel completamente para fora da impressora." },
          { title: "Localizar rolo", description: "O rolo pickup está visível na parte superior do compartimento da cassete, dentro da impressora." },
          { title: "Limpar rolo", description: "Use um pano levemente umedecido com água destilada. Gire o rolo e limpe toda a superfície.", warning: "Não use álcool — pode ressecar a borracha." },
          { title: "Secar e remontar", description: "Aguarde secar completamente (2-3 min) e reinsira a cassete.", tip: "Se o rolo estiver liso/brilhante, substitua-o." },
        ],
      },
    ],
  },
  {
    id: "hp-4103",
    model: "LaserJet 4103",
    manufacturer: "HP",
    qrCode: "MODEL:HP4103",
    type: "Laser Mono",
    speed: "40 ppm",
    components: [
      { id: "toner", label: "Toner", code: "HP 151A", replacementTime: "2 min", description: "Cartucho W1510A — rendimento ~3.050 páginas", x: 45, y: 50 },
      { id: "drum", label: "Tambor de Imagem", code: "HP 234A", replacementTime: "8 min", description: "Unidade de imagem CF234A — vida útil ~30.000 páginas", x: 30, y: 55 },
      { id: "fuser", label: "Kit Fusor", code: "RM2-5796", replacementTime: "15 min", description: "Conjunto de fusão para manutenção preventiva", x: 60, y: 45 },
      { id: "pickup", label: "Rolo Pickup", code: "RL2-0656", replacementTime: "5 min", description: "Rolo de separação da bandeja principal", x: 40, y: 80 },
    ],
    tasks: [
      {
        id: "replace-toner", title: "Trocar Toner", icon: "toner", estimatedTime: "2 min", difficulty: "fácil",
        steps: [
          { title: "Abrir tampa frontal", description: "Pressione o botão de liberação e abra a tampa frontal." },
          { title: "Remover toner", description: "Puxe o cartucho de toner para fora pela alça." },
          { title: "Instalar novo", description: "Remova a fita de vedação do novo cartucho. Agite 5x. Insira até travar.", tip: "Não toque no chip do cartucho." },
          { title: "Fechar", description: "Feche a tampa frontal. Impressora calibra automaticamente." },
        ],
      },
      {
        id: "paper-jam", title: "Remover Atolamento", icon: "paper", estimatedTime: "3 min", difficulty: "fácil",
        steps: [
          { title: "Verificar painel", description: "O painel indica a área do atolamento com animação." },
          { title: "Abrir área indicada", description: "Abra a tampa ou bandeja conforme indicação do painel." },
          { title: "Remover papel", description: "Puxe o papel com cuidado na direção da saída.", warning: "Área da fusora pode estar quente." },
          { title: "Verificar e fechar", description: "Confirme que não há resíduos e feche todas as tampas." },
        ],
      },
      {
        id: "replace-fuser", title: "Trocar Kit Fusor", icon: "fuser", estimatedTime: "15 min", difficulty: "avançado",
        steps: [
          { title: "Desligar impressora", description: "Desligue e aguarde 30 minutos para esfriar.", warning: "Risco de queimadura — fusora atinge 200°C." },
          { title: "Abrir tampa traseira", description: "Remova os 2 parafusos de fixação da tampa traseira." },
          { title: "Destravar fusora", description: "Gire as alavancas azuis para posição de liberação." },
          { title: "Remover fusora", description: "Puxe a fusora para fora pelas alças laterais." },
          { title: "Instalar nova", description: "Insira a nova fusora RM2-5796 alinhando com as guias até travar." },
          { title: "Remontar e testar", description: "Recoloque tampa traseira, ligue e imprima página de teste." },
        ],
      },
      {
        id: "clean-roller", title: "Limpar Rolo Pickup", icon: "roller", estimatedTime: "5 min", difficulty: "médio",
        steps: [
          { title: "Remover bandeja", description: "Puxe a bandeja de papel completamente." },
          { title: "Localizar rolo RL2-0656", description: "Visível na parte superior do compartimento interno." },
          { title: "Limpar", description: "Use pano úmido com água destilada, girando o rolo.", warning: "Não use álcool ou solventes." },
          { title: "Secar e remontar", description: "Aguarde secar e reinsira a bandeja." },
        ],
      },
    ],
  },
  {
    id: "hp-42540",
    model: "LaserJet 42540",
    manufacturer: "HP",
    qrCode: "MODEL:HP42540",
    type: "Laser Mono MFP",
    speed: "40 ppm",
    components: [
      { id: "toner", label: "Toner", code: "HP 335A", replacementTime: "2 min", description: "Cartucho W1335A — rendimento ~7.400 páginas", x: 45, y: 55 },
      { id: "drum", label: "Tambor", code: "HP 332A", replacementTime: "10 min", description: "Unidade de imagem — vida útil ~30.000 páginas", x: 30, y: 50 },
      { id: "adf", label: "ADF", code: "ADF-42540", replacementTime: "—", description: "Alimentador automático de documentos — 100 folhas", x: 50, y: 12 },
      { id: "fuser", label: "Fusor", code: "RM2-6435", replacementTime: "15 min", description: "Conjunto de fusão por calor e pressão", x: 55, y: 45 },
      { id: "pickup", label: "Rolo Pickup", code: "RL2-0658", replacementTime: "5 min", description: "Rolo de alimentação principal", x: 40, y: 80 },
    ],
    tasks: [
      {
        id: "replace-toner", title: "Trocar Toner", icon: "toner", estimatedTime: "2 min", difficulty: "fácil",
        steps: [
          { title: "Abrir tampa", description: "Abra a tampa frontal puxando pela alavanca central." },
          { title: "Trocar cartucho", description: "Remova o antigo e insira o novo após agitar 5 vezes." },
          { title: "Fechar e calibrar", description: "Feche a tampa. Aguarde calibração automática." },
        ],
      },
      {
        id: "replace-drum", title: "Trocar Tambor", icon: "general", estimatedTime: "10 min", difficulty: "médio",
        steps: [
          { title: "Abrir tampa frontal", description: "Abra a tampa frontal e remova o toner primeiro." },
          { title: "Remover tambor HP 332A", description: "Puxe a unidade de imagem pela alça superior.", warning: "Não exponha o tambor à luz por mais de 5 minutos." },
          { title: "Instalar novo tambor", description: "Insira o novo tambor HP 332A alinhando com as guias." },
          { title: "Reinstalar toner", description: "Recoloque o toner e feche a tampa." },
        ],
      },
      {
        id: "paper-jam", title: "Remover Atolamento", icon: "paper", estimatedTime: "4 min", difficulty: "fácil",
        steps: [
          { title: "Localizar atolamento", description: "Siga indicações no painel touchscreen." },
          { title: "Remover papel", description: "Abra a área indicada e remova o papel com cuidado." },
          { title: "Fechar e testar", description: "Feche tudo e envie página de teste." },
        ],
      },
    ],
  },
  {
    id: "hp-m432",
    model: "LaserJet M432",
    manufacturer: "HP",
    qrCode: "MODEL:HPM432",
    type: "Laser Mono MFP",
    speed: "40 ppm",
    components: [
      { id: "toner", label: "Toner", code: "HP 151X", replacementTime: "2 min", description: "Cartucho de alta capacidade — rendimento ~5.500 páginas", x: 45, y: 55 },
      { id: "drum", label: "Tambor", code: "HP 234A", replacementTime: "8 min", description: "Unidade de imagem separada do toner", x: 30, y: 50 },
      { id: "pickup", label: "Pickup Roller", code: "RL2-0656", replacementTime: "5 min", description: "Rolo de alimentação da cassete", x: 40, y: 80 },
      { id: "panel", label: "Painel LCD", description: "Display de 2 linhas com navegação por botões", x: 70, y: 30 },
      { id: "fuser", label: "Kit Fusor", code: "RM2-5796", replacementTime: "15 min", description: "Conjunto de fusão com rolo aquecedor", x: 55, y: 45 },
    ],
    tasks: [
      {
        id: "replace-toner", title: "Trocar Toner", icon: "toner", estimatedTime: "2 min", difficulty: "fácil",
        steps: [
          { title: "Abrir tampa", description: "Abra a tampa frontal." },
          { title: "Remover e inserir", description: "Remova cartucho usado, insira novo após agitar." },
          { title: "Fechar", description: "Feche a tampa e aguarde calibração." },
        ],
      },
      {
        id: "replace-drum", title: "Trocar Tambor", icon: "general", estimatedTime: "8 min", difficulty: "médio",
        steps: [
          { title: "Abrir e remover toner", description: "Abra a tampa frontal e retire o toner." },
          { title: "Remover tambor HP 234A", description: "Puxe a unidade de imagem pela alça.", warning: "Não toque na superfície verde do tambor." },
          { title: "Instalar novo", description: "Insira o novo tambor alinhando com as guias até travar." },
          { title: "Reinstalar toner e fechar", description: "Recoloque o toner, feche a tampa." },
        ],
      },
      {
        id: "replace-fuser", title: "Trocar Kit Fusor", icon: "fuser", estimatedTime: "15 min", difficulty: "avançado",
        steps: [
          { title: "Desligar e esfriar", description: "Desligue e aguarde 30 minutos.", warning: "Risco de queimadura grave." },
          { title: "Acessar fusora", description: "Abra tampa traseira, remova parafusos de fixação." },
          { title: "Remover fusora RM2-5796", description: "Destravar alavancas e puxar pelas alças." },
          { title: "Instalar nova e testar", description: "Insira nova fusora, trave, recoloque tampa e ligue." },
        ],
      },
    ],
  },
  {
    id: "ricoh-im370",
    model: "IM 370",
    manufacturer: "Ricoh",
    qrCode: "MODEL:RICOHIM370",
    type: "Laser Mono MFP",
    speed: "37 ppm",
    components: [
      { id: "toner", label: "Toner", code: "IM 350H", replacementTime: "3 min", description: "Cartucho de toner preto — rendimento ~14.000 páginas", x: 40, y: 50 },
      { id: "drum", label: "PCU", code: "SP 4520", replacementTime: "12 min", description: "Unidade fotocondutora — vida útil ~20.000 páginas", x: 30, y: 55 },
      { id: "fuser", label: "Fusor", code: "M026-4017", replacementTime: "15 min", description: "Unidade de fusão com rolo de aquecimento", x: 55, y: 45 },
      { id: "panel", label: "Smart Panel", description: "Painel touchscreen Android de 10.1\"", x: 70, y: 25 },
      { id: "pickup", label: "Rolo Pickup", code: "AF03-2090", replacementTime: "5 min", description: "Rolo de alimentação da bandeja principal", x: 40, y: 80 },
    ],
    tasks: [
      {
        id: "replace-toner", title: "Trocar Toner", icon: "toner", estimatedTime: "3 min", difficulty: "fácil",
        steps: [
          { title: "Abrir tampa frontal", description: "Puxe a alavanca e abra a tampa frontal." },
          { title: "Remover toner", description: "Puxe o cartucho para fora segurando pela alça central." },
          { title: "Instalar novo", description: "Insira o novo cartucho IM 350H alinhando com as guias laterais até travar." },
          { title: "Fechar e confirmar", description: "Feche a tampa. O painel exibirá confirmação." },
        ],
      },
      {
        id: "replace-drum", title: "Trocar PCU", icon: "general", estimatedTime: "12 min", difficulty: "médio",
        steps: [
          { title: "Abrir e remover toner", description: "Abra a tampa frontal e retire o toner primeiro." },
          { title: "Remover PCU SP 4520", description: "Destravar as alavancas e puxar a unidade.", warning: "Não exponha à luz direta por mais de 3 minutos." },
          { title: "Instalar nova PCU", description: "Insira a nova unidade fotocondutora alinhando com as guias." },
          { title: "Reinstalar toner e fechar", description: "Recoloque toner, feche a tampa, aguarde calibração." },
        ],
      },
      {
        id: "paper-jam", title: "Remover Atolamento", icon: "paper", estimatedTime: "4 min", difficulty: "fácil",
        steps: [
          { title: "Verificar painel", description: "O painel Smart mostra localização exata com imagem." },
          { title: "Abrir área indicada", description: "Siga as instruções animadas no painel." },
          { title: "Remover e fechar", description: "Remova o papel com cuidado e feche as tampas." },
        ],
      },
      {
        id: "replace-fuser", title: "Trocar Fusor", icon: "fuser", estimatedTime: "15 min", difficulty: "avançado",
        steps: [
          { title: "Desligar e esfriar", description: "Desligue e aguarde 30 minutos.", warning: "Fusor atinge 200°C. Risco de queimadura." },
          { title: "Abrir tampa traseira", description: "Remova os parafusos e abra o compartimento do fusor." },
          { title: "Remover fusor M026-4017", description: "Destravar e puxar a unidade pelas alças." },
          { title: "Instalar e testar", description: "Insira novo fusor, trave, feche e execute calibração." },
        ],
      },
    ],
  },
  {
    id: "epson-l3250",
    model: "L3250",
    manufacturer: "Epson",
    qrCode: "MODEL:EPSONL3250",
    type: "Jato de Tinta MFP",
    speed: "10 ppm",
    components: [
      { id: "ink-bk", label: "Tinta Preta", code: "544 BK", replacementTime: "1 min", description: "Frasco 65ml de tinta preta — rendimento ~4.500 páginas", x: 15, y: 45 },
      { id: "ink-c", label: "Tinta Ciano", code: "544 C", replacementTime: "1 min", description: "Frasco 65ml de tinta ciano", x: 15, y: 55 },
      { id: "ink-m", label: "Tinta Magenta", code: "544 M", replacementTime: "1 min", description: "Frasco 65ml de tinta magenta", x: 15, y: 65 },
      { id: "ink-y", label: "Tinta Amarela", code: "544 Y", replacementTime: "1 min", description: "Frasco 65ml de tinta amarela", x: 15, y: 75 },
      { id: "head", label: "Cabeça de Impressão", code: "PrecisionCore", replacementTime: "—", description: "Cabeça PrecisionCore integrada — micro-piezoelétrica", x: 50, y: 50 },
      { id: "waste", label: "Almofada Absorvente", code: "T04D1", replacementTime: "10 min", description: "Absorve tinta residual das limpezas — substituição por contador", x: 70, y: 70 },
    ],
    tasks: [
      {
        id: "refill-ink", title: "Reabastecer Tinta", icon: "toner", estimatedTime: "2 min", difficulty: "fácil",
        steps: [
          { title: "Abrir tampa do tanque", description: "Abra a tampa da unidade de tanques de tinta na lateral esquerda." },
          { title: "Abrir o tanque correto", description: "Cada tanque tem cor indicada. Abra a tampa do tanque a ser reabastecido.", warning: "Não misture cores. Cada frasco só encaixa no tanque correto." },
          { title: "Despejar tinta", description: "Vire o frasco no bocal do tanque. A tinta para de fluir automaticamente quando cheio.", tip: "Não aperte o frasco — deixe a gravidade trabalhar." },
          { title: "Fechar e verificar", description: "Feche o tanque e a tampa. Verifique o nível visual pela janela lateral." },
        ],
      },
      {
        id: "clean-head", title: "Limpar Cabeça", icon: "general", estimatedTime: "5 min", difficulty: "médio",
        steps: [
          { title: "Acessar menu", description: "No painel ou software Epson, acesse Manutenção > Limpeza de Cabeça." },
          { title: "Executar limpeza", description: "Selecione limpeza normal primeiro. Aguarde o ciclo completo (~2 min)." },
          { title: "Imprimir padrão", description: "Imprima o padrão de verificação de bicos para checar resultado." },
          { title: "Limpeza profunda", description: "Se ainda houver falhas, execute limpeza profunda (consome mais tinta).", warning: "Não execute mais de 3 limpezas consecutivas — aguarde 6 horas." },
        ],
      },
      {
        id: "replace-waste", title: "Trocar Almofada Absorvente", icon: "general", estimatedTime: "10 min", difficulty: "avançado",
        steps: [
          { title: "Verificar contador", description: "O software Epson indica quando a almofada está no fim da vida útil." },
          { title: "Abrir compartimento", description: "Remova os parafusos inferiores da impressora para acessar a almofada T04D1.", warning: "Use luvas — tinta residual mancha permanentemente." },
          { title: "Substituir almofada", description: "Remova a almofada saturada e insira a nova." },
          { title: "Resetar contador", description: "Use o software de reset para zerar o contador da almofada.", tip: "Sem o reset, a impressora continuará bloqueada." },
        ],
      },
    ],
  },
];

// Helper: find printer by QR code
export function findPrinterByQR(qrCode: string): PrinterProfile | undefined {
  return printerDatabase.find(p => p.qrCode.toUpperCase() === qrCode.trim().toUpperCase());
}

// Helper: find printer by model search term
export function searchPrinters(term: string): PrinterProfile[] {
  const lower = term.toLowerCase();
  return printerDatabase.filter(p =>
    `${p.manufacturer} ${p.model}`.toLowerCase().includes(lower)
  );
}

// Helper: get all components for a printer
export function getPrinterComponents(printerId: string): PrinterComponent[] {
  return printerDatabase.find(p => p.id === printerId)?.components ?? [];
}

// Helper: get all tasks for a printer
export function getPrinterTasks(printerId: string): MaintenanceTask[] {
  return printerDatabase.find(p => p.id === printerId)?.tasks ?? [];
}
