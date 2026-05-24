import React, { useState } from "react";
import { 
  Palette, 
  Plus, 
  Settings, 
  Sliders, 
  Printer, 
  RefreshCw, 
  Layers, 
  Tag, 
  Coins, 
  FileText, 
  Server,
  Wifi,
  ChevronRight,
  Sparkles,
  Volume2
} from "lucide-react";
import { Product, TenantConfig, Category } from "../types";

interface ConfigViewProps {
  selectedTenant: TenantConfig;
  onUpdateTenantConfig: (updates: Partial<TenantConfig>) => void;
  categories: Category[];
  products: Product[];
  onAddCustomProduct: (product: Product) => void;
  tableCount: number;
  onUpdateTableCount: (count: number) => void;
  darkMode: boolean;
}

export default function ConfigView({
  selectedTenant,
  onUpdateTenantConfig,
  categories,
  products,
  onAddCustomProduct,
  tableCount,
  onUpdateTableCount,
  darkMode
}: ConfigViewProps) {
  // Pre-configured elegant palettes
  const CORE_PALETTES = [
    { name: "Laranja Gastro (Padrão)", hex: "#f97316" },
    { name: "Carmesim Sushi", hex: "#ef4444" },
    { name: "Pesto Verde", hex: "#10b981" },
    { name: "Teal Ciber-Mod", hex: "#06b6d4" },
    { name: "Roxo Burguer", hex: "#8b5cf6" },
    { name: "Chocolate Editorial", hex: "#a16207" }
  ];

  // Forms states
  const [customHex, setCustomHex] = useState(selectedTenant.primaryColor);
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodCat, setProdCat] = useState(categories[0]?.id || "");
  const [prodDesc, setProdDesc] = useState("");

  // Sincroniza a categoria selecionada padrão assim que a lista assíncrona do Firestore for carregada
  React.useEffect(() => {
    if (categories.length > 0 && !prodCat) {
      setProdCat(categories[0].id);
    }
  }, [categories, prodCat]);

  // Simulated Bluetooth diagnostics logs
  const [btStatus, setBtStatus] = useState<"disconnected" | "pairing" | "connected">("disconnected");
  const [btLogs, setBtLogs] = useState<string[]>(["[SISTEMA] ESC/POS driver inicializado.", "[SISTEMA] Aguardando emparelhamento 80mm..."]);

  const handleUpdateHex = (hex: string) => {
    onUpdateTenantConfig({ primaryColor: hex });
    setCustomHex(hex);
  };

  const handleProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const priceVal = parseFloat(prodPrice);
    const activeCat = prodCat || categories[0]?.id;
    if (!prodName || speaksNaN(priceVal) || priceVal <= 0 || !activeCat) return;

    const newSKU = (100 + Math.floor(Math.random() * 899)).toString();
    const newProd: Product = {
      id: "custom_" + Date.now().toString(),
      catId: activeCat,
      name: prodName,
      sku: newSKU,
      price: priceVal,
      costPrice: Number((priceVal * 0.35).toFixed(2)), // cost estimation 35%
      description: prodDesc || "Novo item criado via painel de configurações GastroFlow.",
      printerTarget: "cozinha",
      complements: []
    };


    onAddCustomProduct(newProd);
    
    // clear fields
    setProdName("");
    setProdPrice("");
    setProdDesc("");
    alert(`Sucesso! "${prodName}" cadastrado com SKU #${newSKU} na categoria selecionada.`);
  };

  function speaksNaN(val: number) {
    return isNaN(val);
  }

  const handlePairVirtualPrinter = () => {
    setBtStatus("pairing");
    setBtLogs(prev => [...prev, `[EMULADOR] Solicitando busca Bluetooth PWA (UUID 000018f0)...`]);
    setTimeout(() => {
      setBtStatus("connected");
      setBtLogs(prev => [
        ...prev, 
        `[EMULADOR] Impressora Bluetooth detectada 'POS-80m-Belt'`,
        `[EMULADOR] Conectado e calibrado com sucesso.`
      ]);
    }, 1500);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Config header */}
      <div className={`p-6 border-b shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        darkMode ? "bg-zinc-950/40" : "bg-white"
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl text-white shadow-sm" style={{ backgroundColor: selectedTenant.primaryColor }}>
            <Settings className="w-5 h-5 animate-spin-slow" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Configurações & Temas</h2>
            <p className="text-xs opacity-50 mt-0.5">Customize sua marca, adicione novos pratos e configure o salão de mesas</p>
          </div>
        </div>
      </div>

      {/* Main scrolling containers */}
      <div className="flex-1 p-6 overflow-y-auto pb-24 md:pb-6 space-y-8 select-none">
        
        {/* Layout grid configuration modules */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Module 1: Brand Styling Customizer */}
          <div className={`p-5 rounded-2xl border flex flex-col gap-4 text-left ${
            darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="border-b dark:border-zinc-855 pb-3">
              <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                <Palette className="w-4 h-4 text-orange-500" style={{ color: selectedTenant.primaryColor }} />
                Identidade Visual SaaS
              </h3>
              <p className="text-[10px] opacity-50 mt-0.5">Defina a cor primária que calcula todo o contraste operacional</p>
            </div>

            {/* Presets Grid */}
            <div className="space-y-3">
              <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Paletas Sugeridas</label>
              <div className="grid grid-cols-2 gap-2">
                {CORE_PALETTES.map((palette) => {
                  const isCurActive = selectedTenant.primaryColor.toLowerCase() === palette.hex.toLowerCase();
                  return (
                    <button
                      key={palette.hex}
                      onClick={() => handleUpdateHex(palette.hex)}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-xs font-semibold hover:opacity-90 transition-all ${
                        isCurActive 
                          ? "border-zinc-500 bg-zinc-950/50" 
                          : "border-slate-100 dark:border-zinc-850 bg-transparent"
                      }`}
                    >
                      <span className="w-4.5 h-4.5 rounded-full block border shadow-sm shrink-0" style={{ backgroundColor: palette.hex }}></span>
                      <span className="truncate">{palette.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Custom hex selector */}
            <div className="space-y-1.5 pt-2">
              <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Inserir cor Hexadecimal personalizada</label>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={customHex}
                  onChange={(e) => setCustomHex(e.target.value)}
                  placeholder="#000000"
                  className={`w-full max-w-[130px] p-2 outline-none font-mono rounded-xl border text-center text-xs ${
                    darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200"
                  }`}
                />
                <button
                  onClick={() => handleUpdateHex(customHex)}
                  className="px-4 py-2 text-white rounded-xl text-xs font-bold font-sans"
                  style={{ backgroundColor: selectedTenant.primaryColor }}
                >
                  Aplicar Cor
                </button>
              </div>
            </div>

            {/* Service tax toggle */}
            <div className="flex items-center justify-between p-3 rounded-xl dark:bg-zinc-950/40 border dark:border-zinc-850 mt-2">
              <div className="space-y-0.5 text-left">
                <span className="text-xs font-bold">Cobrar Taxa de Garçom</span>
                <p className="text-[10px] opacity-50">Ativa/desativa taxa de serviço percentual padrão de 10% no menu de pagamentos</p>
              </div>
              <input 
                type="checkbox" 
                checked={selectedTenant.hasServiceCharge}
                onChange={(e) => onUpdateTenantConfig({ hasServiceCharge: e.target.checked })}
                className="w-4 h-4 text-orange-500 rounded focus:ring-orange-500 cursor-pointer"
              />
            </div>
          </div>

          {/* Module 2: Seating Layout Matrix Setup */}
          <div className={`p-5 rounded-2xl border flex flex-col gap-4 text-left ${
            darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="border-b dark:border-zinc-855 pb-3">
              <h3 className="font-extrabold text-sm uppercase tracking-wider flex items-center gap-2">
                <Sliders className="w-4 h-4 text-orange-500" style={{ color: selectedTenant.primaryColor }} />
                Disposição do Salão (Mesas)
              </h3>
              <p className="text-[10px] opacity-50 mt-0.5">Ajuste instantaneamente a quantidade de mesas virtuais que o salão dispõe</p>
            </div>

            <div className="space-y-3 my-2">
              <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Quantidade de Mesas Ativas</label>
              <div className="flex items-center gap-4">
                <input 
                  type="range" 
                  min="4" 
                  max="24" 
                  step="2"
                  value={tableCount} 
                  onChange={(e) => onUpdateTableCount(parseInt(e.target.value))}
                  className="flex-1 accent-orange-500 cursor-pointer"
                  style={{ accentColor: selectedTenant.primaryColor }}
                />
                <span className="text-lg font-black font-mono bg-zinc-950 px-3 py-1.5 border dark:border-zinc-800 rounded-xl leading-none">
                  {tableCount} mesas
                </span>
              </div>
              <p className="text-[9.5px] opacity-45 italic">
                Aumentar/diminuir mesas aloca dinamicamente novos IDs persistindo comandas já existentes no localStorage local.
              </p>
            </div>

            {/* Predefined mock info stats */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="p-3 bg-zinc-950/20 border dark:border-zinc-850/60 rounded-xl space-y-1">
                <span className="text-[9px] opacity-40 uppercase tracking-wider font-bold">Total de Pratos Cadastrados</span>
                <p className="font-mono text-base font-black text-orange-500" style={{ color: selectedTenant.primaryColor }}>{products.length} itens</p>
              </div>
              <div className="p-3 bg-zinc-950/20 border dark:border-zinc-850/60 rounded-xl space-y-1">
                <span className="text-[9px] opacity-40 uppercase tracking-wider font-bold">Grupos / Categorias</span>
                <p className="font-mono text-base font-black">{categories.length} grupos</p>
              </div>
            </div>
          </div>

        </div>

        {/* Modules middle layout grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Module 3: Products Multi-Tenant registering form */}
          <form 
            onSubmit={handleProductSubmit}
            className={`p-5 rounded-2xl border flex flex-col gap-3.5 text-left ${
              darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
            }`}
          >
            <div className="border-b dark:border-zinc-855 pb-3 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider">Cadastrar Item no Cardápio</h3>
                <p className="text-[10px] opacity-50 mt-0.5">Adicione diretamente novos itens exclusivos para o checkout</p>
              </div>
              <Layers className="w-4 h-4 opacity-40" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5 col-span-2">
                <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Nome do Produto</label>
                <input 
                  type="text" 
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  placeholder="Ex: Hambúrguer Duplo Cheddar Bacon"
                  required
                  className={`w-full p-2.5 outline-none text-xs rounded-xl border ${
                    darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200"
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Preço de Venda (R$)</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="Ex: 34.90"
                  required
                  className={`w-full p-2.5 outline-none font-mono text-xs rounded-xl border ${
                    darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200"
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Categoria do Cardápio</label>
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  required
                  className={`w-full p-2.5 outline-none text-xs rounded-xl border ${
                    darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-200"
                  }`}
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-[10px] font-bold opacity-45 uppercase tracking-wider block">Descrição / Receita</label>
              <textarea 
                rows={2}
                value={prodDesc}
                onChange={(e) => setProdDesc(e.target.value)}
                placeholder="Insira os principais ingredientes e modificadores do prato..."
                className={`w-full p-2.5 outline-none text-xs rounded-xl border ${
                  darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200"
                }`}
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 mt-1 select-none"
              style={{ backgroundColor: selectedTenant.primaryColor }}
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Produto ao Cardápio</span>
            </button>
          </form>

          {/* Module 4: Live ESC/POS Thermal Bluetooth Pairing Diagnostics */}
          <div className={`p-5 rounded-2xl border flex flex-col gap-4 text-left ${
            darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="border-b dark:border-zinc-855 pb-3 flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider">Periféricos e Impressão Térmica</h3>
                <p className="text-[10px] opacity-50 mt-0.5">Emparelhe e audite a conexão operacional com as impressoras Bluetooth</p>
              </div>
              <Wifi className="w-4 h-4 opacity-40" />
            </div>

            <div className="flex gap-4 items-center">
              <div className={`w-3.5 h-3.5 rounded-full border-2 ${
                btStatus === "connected" 
                  ? "bg-green-500 border-green-200 animate-pulse" 
                  : btStatus === "pairing" 
                    ? "bg-amber-500 border-amber-200 animate-spin" 
                    : "bg-red-500 border-red-200"
              }`}></div>
              <div className="flex-1">
                <span className="text-xs font-bold font-mono">
                  {btStatus === "connected" ? "POS-80m-Belt (EMULADOR) Conectado" : btStatus === "pairing" ? "Buscando periférico..." : "Procurando impressoras ESC/POS..."}
                </span>
                <p className="text-[9.5px] opacity-55">UUID Universal: 000018f0 (ESC/POS Bluetooth standard)</p>
              </div>
            </div>

            {/* Diagnostic Logger panel */}
            <div className="p-3 bg-zinc-950 font-mono text-[9px] text-zinc-400 rounded-xl space-y-1 h-28 overflow-y-auto border dark:border-zinc-800">
              {btLogs.map((log, i) => (
                <p key={i} className="truncate select-text">{log}</p>
              ))}
            </div>

            {btStatus !== "connected" ? (
              <button
                type="button"
                onClick={handlePairVirtualPrinter}
                disabled={btStatus === "pairing"}
                className={`py-2 px-3 rounded-lg border text-xs font-bold transition-all text-center ${
                  darkMode ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-300" : "bg-slate-50 border-slate-200 hover:bg-slate-150"
                }`}
              >
                {btStatus === "pairing" ? "Emparelhando..." : "Conectar PWA Wireless Printer"}
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setBtStatus("disconnected");
                    setBtLogs(["[SISTEMA] Impressora desconectada manualmente."]);
                  }}
                  className="flex-1 py-1.5 rounded-lg border text-xs font-bold text-center border-red-500/10 hover:bg-red-500/10 text-red-500 text-[10px]"
                >
                  Desconectar
                </button>
                <button
                  onClick={() => {
                    setBtLogs(prev => [...prev, `[TESTE] Transmitindo beep acústico (\\x1B\\x1E)...`]);
                    // play acoustic simulated toast or volume
                    alert("Aviso: Teste de som / Beep acústico enviado com sucesso à carretilha térmica!");
                  }}
                  className="flex-1 py-1.5 rounded-lg border text-zinc-300 text-xs font-bold text-center border-zinc-800 hover:bg-zinc-900 text-[10px]"
                >
                  Disparar Beep
                </button>
              </div>
            )}
          </div>

        </div>

      </div>
    </div>
  );
}
