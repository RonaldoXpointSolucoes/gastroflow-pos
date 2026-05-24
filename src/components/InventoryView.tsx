import React, { useState } from "react";
import { 
  Boxes, 
  Plus, 
  TrendingDown, 
  TrendingUp, 
  AlertCircle, 
  Trash2, 
  ArrowRightLeft, 
  Search, 
  FolderPlus, 
  ChevronRight, 
  ChevronDown, 
  FileText, 
  DollarSign, 
  Layers,
  ArrowRight,
  Sparkles,
  ClipboardList
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  db, 
  setDoc, 
  doc, 
  usingMock
} from "../firebase";
import { 
  Insumo, 
  StockTransaction, 
  Product, 
  Category, 
  TenantConfig 
} from "../types";

interface InventoryViewProps {
  darkMode: boolean;
  selectedTenant: TenantConfig;
  insumos: Insumo[];
  stockTransactions: StockTransaction[];
  categories: Category[];
  products: Product[];
  user?: any;
}

export default function InventoryView({
  darkMode,
  selectedTenant,
  insumos,
  stockTransactions,
  categories,
  products,
  user
}: InventoryViewProps) {
  const [activeTab, setActiveTab] = useState<"dashboard" | "insumos" | "ledger" | "categories" | "ficha">("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);


  // States para Cadastro de Insumos
  const [showInsumoModal, setShowInsumoModal] = useState(false);
  const [editingInsumo, setEditingInsumo] = useState<Insumo | null>(null);
  const [insumoName, setInsumoName] = useState("");
  const [insumoCost, setInsumoCost] = useState("");
  const [insumoUnit, setInsumoUnit] = useState("g");
  const [insumoBuyUnit, setInsumoBuyUnit] = useState("kg");
  const [insumoConversion, setInsumoConversion] = useState("1000");
  const [insumoMinStock, setInsumoMinStock] = useState("");

  // States para Ajuste Manual de Estoque (Ledger)
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [selectedInsumoId, setSelectedInsumoId] = useState("");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [adjustType, setAdjustType] = useState<"ENTRADA" | "SAIDA" | "PERDA" | "AJUSTE">("ENTRADA");
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  // States para Ficha Técnica
  const [selectedFichaProduct, setSelectedFichaProduct] = useState<Product | null>(null);
  const [technicalSheetItems, setTechnicalSheetItems] = useState<{ insumoId: string; qty: number; unit: string }[]>([]);
  const [selectedIngredientId, setSelectedIngredientId] = useState("");
  const [ingredientQty, setIngredientQty] = useState("");

  // States para Árvore de Categorias Notion
  const [expandedCats, setExpandedCats] = useState<{ [key: string]: boolean }>({});
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatParentId, setNewCatParentId] = useState<string | null>(null);
  const [newCatDescription, setNewCatDescription] = useState("");
  const [newCatIcon, setNewCatIcon] = useState("📁");

  // ==========================================
  // 📈 CÁLCULOS E INTEGRAÇÃO DE ESTOQUE LEDGER
  // ==========================================

  // Função auxiliar para calcular o estoque atual de um Insumo baseado no histórico imutável (Ledger)
  const getInsumoStock = (insumoId: string): number => {
    const transactions = stockTransactions.filter(tx => tx.insumoId === insumoId);
    return transactions.reduce((total, tx) => {
      if (tx.type === "ENTRADA" || tx.type === "PRODUCAO") {
        return total + tx.qty;
      } else {
        return total - tx.qty;
      }
    }, 0);
  };

  // Custo total do inventário em tempo real
  const totalInventoryCost = insumos.reduce((total, insumo) => {
    const stock = getInsumoStock(insumo.id);
    return total + (stock > 0 ? (stock * (insumo.cost / insumo.conversionFactor)) : 0);
  }, 0);

  // Filtro de insumos baixos ou alertas
  const lowStockInsumos = insumos.filter(insumo => {
    const current = getInsumoStock(insumo.id);
    return current <= insumo.minStock;
  });

  // ==========================================
  // ⚙️ EVENT HANDLERS (AÇÕES NATIVAS EM NUVEM)
  // ==========================================

  // 1. Gravar Insumo
  const handleSaveInsumo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!insumoName || !insumoCost || !insumoConversion) {
      console.warn("⚠️ [Validação] Tentativa de gravar insumo com campos obrigatórios vazios (Nome, Custo ou Fator de Conversão).");
      setError("Todos os campos obrigatórios devem ser preenchidos.");
      return;
    }

    setLoading(true);
    const id = editingInsumo?.id || "insumo_" + Date.now();
    const newInsumo: Insumo = {
      id,
      name: insumoName,
      cost: parseFloat(insumoCost) || 0,
      unit: insumoUnit,
      buyUnit: insumoBuyUnit,
      conversionFactor: parseFloat(insumoConversion) || 1,
      minStock: parseFloat(insumoMinStock) || 0
    };

    console.log(`📡 [Firebase Firestore] Gravando insumo em nuvem: insumos_${selectedTenant.id}/${id}`, newInsumo);

    try {
      await setDoc(doc(db, `insumos_${selectedTenant.id}`, id), newInsumo);
      console.log(`✅ [Firebase Firestore] Insumo gravado com sucesso! ID: ${id}`);
      setShowInsumoModal(false);
      // Limpa os campos
      setInsumoName("");
      setInsumoCost("");
      setInsumoMinStock("");
      setEditingInsumo(null);
    } catch (err: any) {
      console.error("❌ [Erro Firebase] Falha ao persistir insumo na nuvem:", err);
      setError(err.message || "Erro ao salvar insumo.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Gravar Transação Manual (Ledger Auditoria)
  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustQty || !adjustReason) {
      console.warn("⚠️ [Validação] Lançamento de ajuste de estoque rejeitado: quantidade ou motivo não preenchido.");
      setError("Quantidade e motivo são obrigatórios.");
      return;
    }
    if (!selectedInsumoId && !selectedProductId) {
      console.warn("⚠️ [Validação] Lançamento de ajuste de estoque rejeitado: nenhum insumo ou produto selecionado.");
      setError("Selecione um insumo ou produto para o ajuste.");
      return;
    }

    setLoading(true);
    const id = "tx_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5);
    const transaction: StockTransaction = {
      id,
      insumoId: selectedInsumoId || undefined,
      productId: selectedProductId || undefined,
      type: adjustType,
      qty: parseFloat(adjustQty) || 0,
      reason: adjustReason,
      userId: user?.uid || "admin",
      userName: user?.email || "Administrador",
      timestamp: Date.now()
    };

    console.log(`📡 [Firebase Firestore] Registrando transação de estoque no livro-razão: stock_transactions_${selectedTenant.id}/${id}`, transaction);

    try {
      await setDoc(doc(db, `stock_transactions_${selectedTenant.id}`, id), transaction);
      console.log(`✅ [Firebase Firestore] Transação de estoque gravada com sucesso! ID: ${id}`);
      setShowAdjustModal(false);
      setAdjustQty("");
      setAdjustReason("");
      setSelectedInsumoId("");
      setSelectedProductId("");
    } catch (err: any) {
      console.error("❌ [Erro Firebase] Falha ao registrar transação de estoque no Ledger:", err);
      setError(err.message || "Erro ao registrar transação de estoque.");
    } finally {
      setLoading(false);
    }
  };

  // 3. Atualizar Ficha Técnica do Produto
  const handleSaveFicha = async () => {
    if (!selectedFichaProduct) {
      console.warn("⚠️ [Ficha Técnica] Tentativa de salvar ficha técnica sem produto selecionado.");
      return;
    }
    setLoading(true);

    const updatedProduct = {
      ...selectedFichaProduct,
      type: "manufactured" as const,
      technicalSheet: technicalSheetItems
    };

    console.log(`📡 [Firebase Firestore] Atualizando ficha técnica do produto: products_${selectedTenant.id}/${selectedFichaProduct.id}`, updatedProduct);

    try {
      await setDoc(doc(db, `products_${selectedTenant.id}`, selectedFichaProduct.id), updatedProduct);
      console.log(`✅ [Firebase Firestore] Ficha técnica de "${selectedFichaProduct.name}" gravada com sucesso!`);
      setSelectedFichaProduct(updatedProduct);
      alert(`Ficha técnica de "${selectedFichaProduct.name}" atualizada com sucesso!`);
    } catch (err: any) {
      console.error("❌ [Erro Firebase] Falha ao atualizar ficha técnica do produto na nuvem:", err);
      alert(`Erro ao salvar ficha técnica no Firebase: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };


  // Adicionar ingrediente na receita em memória
  const handleAddIngredient = () => {
    if (!selectedIngredientId || !ingredientQty) return;
    const insumo = insumos.find(i => i.id === selectedIngredientId);
    if (!insumo) return;

    const exists = technicalSheetItems.some(item => item.insumoId === selectedIngredientId);
    if (exists) {
      alert("Este ingrediente já consta na ficha técnica.");
      return;
    }

    setTechnicalSheetItems(prev => [
      ...prev,
      {
        insumoId: selectedIngredientId,
        qty: parseFloat(ingredientQty) || 0,
        unit: insumo.unit
      }
    ]);
    setIngredientQty("");
    setSelectedIngredientId("");
  };

  // 4. Criar Categoria Notion
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName) {
      console.error("❌ [Erro de Validação] Falha ao cadastrar categoria: O campo obrigatório 'Nome da Categoria' não foi preenchido pelo usuário!");
      setError("O nome da categoria é obrigatório.");
      alert("Erro: O Nome da Categoria é obrigatório!");
      return;
    }

    setLoading(true);
    const id = "cat_" + Date.now();
    const order = categories.length + 1;
    const color = categories[Math.floor(Math.random() * categories.length)]?.color || "bg-zinc-800";
    
    const newCategory: Category = {
      id,
      name: newCatName,
      parentId: newCatParentId,
      icon: newCatIcon,
      color,
      order,
      description: newCatDescription
    };

    console.log(`📡 [Firebase Firestore] Gravando nova categoria Notion-style: categories_${selectedTenant.id}/${id}`, newCategory);

    try {
      await setDoc(doc(db, `categories_${selectedTenant.id}`, id), newCategory);
      console.log(`✅ [Firebase Firestore] Categoria "${newCatName}" persistida com sucesso na nuvem! ID: ${id}`);
      setShowCatModal(false);
      setNewCatName("");
      setNewCatDescription("");
      setNewCatIcon("📁");
      setNewCatParentId(null);
    } catch (err: any) {
      console.error("❌ [Erro Firebase] Falha catastrófica ao tentar salvar nova categoria na nuvem do Google:", err);
      setError(err.message || "Erro ao criar categoria.");
    } finally {
      setLoading(false);
    }
  };


  // ==========================================
  // 🌲 VISUALIZADOR RECURSIVO DE ÁRVORE NOTION
  // ==========================================

  const toggleCatExpand = (catId: string) => {
    setExpandedCats(prev => ({
      ...prev,
      [catId]: !prev[catId]
    }));
  };

  const renderCategoryTree = (parentId: string | null, depth = 0) => {
    const levelCats = categories.filter(c => c.parentId === parentId);
    
    if (levelCats.length === 0) return null;

    return (
      <div className={`space-y-1.5 ${depth > 0 ? "pl-5 border-l border-zinc-800/40 dark:border-zinc-800/60 ml-2.5 mt-1" : ""}`}>
        {levelCats.map(cat => {
          const isExpanded = !!expandedCats[cat.id];
          const hasChildren = categories.some(c => c.parentId === cat.id);

          return (
            <div key={cat.id} className="space-y-1">
              <div className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                darkMode 
                  ? "bg-zinc-900/30 hover:bg-zinc-800/40 border-zinc-900" 
                  : "bg-white hover:bg-slate-50 border-slate-200"
              }`}>
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  {hasChildren ? (
                    <button 
                      onClick={() => toggleCatExpand(cat.id)}
                      className="p-1 rounded hover:bg-zinc-800/20 text-zinc-500 hover:text-zinc-300"
                    >
                      {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                    </button>
                  ) : (
                    <div className="w-6 h-6 flex items-center justify-center text-zinc-600 text-xs select-none">
                      •
                    </div>
                  )}
                  <span className="text-base select-none shrink-0">{cat.icon}</span>
                  <div className="truncate flex flex-col">
                    <span className="text-xs font-bold truncate leading-tight select-none">{cat.name}</span>
                    {cat.description && (
                      <span className="text-[10px] opacity-50 truncate leading-none mt-0.5">{cat.description}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      setNewCatParentId(cat.id);
                      setShowCatModal(true);
                    }}
                    className={`p-1.5 rounded-lg border transition-all flex items-center gap-1 text-[9px] font-black uppercase tracking-wider ${
                      darkMode 
                        ? "bg-zinc-800/30 hover:bg-zinc-800 border-zinc-800 text-zinc-300" 
                        : "bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600"
                    }`}
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span className="hidden lg:inline">Subpasta</span>
                  </button>
                </div>
              </div>
              
              {isExpanded && renderCategoryTree(cat.id, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col p-4 lg:p-6 overflow-y-auto space-y-6">
      
      {/* Módulo Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Boxes className="w-7 h-7" style={{ color: selectedTenant.primaryColor }} />
            <h1 className="text-2xl font-black tracking-tight select-none">Estoque & Produção</h1>
            <span className="text-[9px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800/50 text-zinc-400 select-none">
              Pro Ledger
            </span>
          </div>
          <p className="text-xs opacity-50 mt-0.5">Livro-razão fiscal imutável, custos de pratos e árvore de categorias infinita.</p>
        </div>

        {/* Abas Premium */}
        <div className={`p-1 rounded-2xl flex items-center gap-1 shrink-0 ${
          darkMode ? "bg-zinc-900/60" : "bg-slate-200/50"
        }`}>
          {(["dashboard", "insumos", "ficha", "ledger", "categories"] as const).map(tab => {
            const labelMap = {
              dashboard: "Métricas",
              insumos: "Insumos",
              ficha: "Fichas Técnicas",
              ledger: "Livro-Razão",
              categories: "Categorias Tree"
            };

            return (
              <button
                key={tab}
                onClick={() => {
                  setError(null);
                  setActiveTab(tab);
                }}
                className={`px-3 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all ${
                  activeTab === tab
                    ? "text-white shadow-md"
                    : "text-zinc-500 hover:text-zinc-300"
                }`}
                style={activeTab === tab ? { backgroundColor: selectedTenant.primaryColor } : undefined}
              >
                {labelMap[tab]}
              </button>
            );
          })}
        </div>
      </div>

      {/* ==========================================
          📊 TAB 1: METRICAS E CONSUMO
          ========================================== */}
      {activeTab === "dashboard" && (
        <div className="space-y-6 animate-fadeIn">
          {/* Cards premium de métricas */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className={`p-5 rounded-[24px] border backdrop-blur-2xl relative overflow-hidden flex items-center gap-4 ${
              darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                <DollarSign className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase opacity-40 tracking-wider">Custo do Inventário</span>
                <h3 className="text-xl font-black mt-0.5">R$ {totalInventoryCost.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</h3>
                <p className="text-[9px] text-emerald-500 font-bold mt-0.5">Valor em matéria-prima</p>
              </div>
            </div>

            <div className={`p-5 rounded-[24px] border backdrop-blur-2xl relative overflow-hidden flex items-center gap-4 ${
              darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${
                lowStockInsumos.length > 0 
                  ? "bg-rose-500/10 border-rose-500/20 text-rose-500 animate-pulse" 
                  : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
              }`}>
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase opacity-40 tracking-wider">Estoque Crítico</span>
                <h3 className={`text-xl font-black mt-0.5 ${lowStockInsumos.length > 0 ? "text-rose-500" : ""}`}>
                  {lowStockInsumos.length} Insumos
                </h3>
                <p className="text-[9px] opacity-50 mt-0.5">Abaixo do estoque mínimo</p>
              </div>
            </div>

            <div className={`p-5 rounded-[24px] border backdrop-blur-2xl relative overflow-hidden flex items-center gap-4 ${
              darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-amber-500/10 border border-amber-500/20 text-amber-500">
                <ClipboardList className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase opacity-40 tracking-wider">Transações Realizadas</span>
                <h3 className="text-xl font-black mt-0.5">{stockTransactions.length} Lançamentos</h3>
                <p className="text-[9px] opacity-50 mt-0.5">Livro-razão fiscal (Ledger)</p>
              </div>
            </div>
          </div>

          {/* Gráfico Dinâmico SVG & Consumo Crítico */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Histograma / Pizza de Consumo Insumos */}
            <div className={`lg:col-span-2 p-6 rounded-[28px] border backdrop-blur-2xl flex flex-col justify-between gap-5 ${
              darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <div>
                <h3 className="text-base font-extrabold tracking-tight flex items-center gap-2">
                  <TrendingDown className="w-4.5 h-4.5 text-rose-500" />
                  Estimativa Visual de Consumo Recente
                </h3>
                <p className="text-[10px] opacity-50 mt-0.5">Proporção volumétrica dos insumos mais movimentados em nuvem.</p>
              </div>

              {insumos.length === 0 ? (
                <div className="h-44 flex items-center justify-center text-xs opacity-40 italic">
                  Nenhum ingrediente em estoque cadastrado para geração de consumo.
                </div>
              ) : (
                <div className="space-y-3.5">
                  {insumos.slice(0, 4).map((insumo, idx) => {
                    const stock = getInsumoStock(insumo.id);
                    const percentage = Math.min(100, Math.max(5, (stock / (insumo.minStock * 4 || 100)) * 100));
                    
                    const barColors = ["bg-amber-500", "bg-emerald-500", "bg-blue-500", "bg-rose-500"];
                    const color = barColors[idx % barColors.length];

                    return (
                      <div key={insumo.id} className="space-y-1">
                        <div className="flex justify-between text-xs font-bold">
                          <span>{insumo.name}</span>
                          <span className="opacity-60">{stock.toFixed(0)} {insumo.unit} / {insumo.minStock * 2} {insumo.unit}</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-zinc-800/40 dark:bg-zinc-800/60 overflow-hidden">
                          <div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Insumos estoque baixo */}
            <div className={`p-6 rounded-[28px] border backdrop-blur-2xl flex flex-col gap-4 ${
              darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <div>
                <h3 className="text-base font-extrabold tracking-tight text-rose-500 flex items-center gap-1.5">
                  <AlertCircle className="w-4.5 h-4.5" />
                  Alertas de Compra
                </h3>
                <p className="text-[10px] opacity-50 mt-0.5">Matérias-primas abaixo do estoque crítico.</p>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[220px] pr-1">
                {lowStockInsumos.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs opacity-40 italic">
                    ✓ Tudo ok! Estoque abastecido.
                  </div>
                ) : (
                  lowStockInsumos.map(insumo => {
                    const current = getInsumoStock(insumo.id);
                    return (
                      <div key={insumo.id} className={`p-2.5 rounded-xl border flex items-center justify-between text-xs ${
                        darkMode ? "bg-rose-950/10 border-rose-950/30 text-rose-300" : "bg-rose-50 border-rose-100 text-rose-700"
                      }`}>
                        <div className="font-bold truncate max-w-[120px]">{insumo.name}</div>
                        <div className="font-mono font-bold">
                          {current.toFixed(1)} {insumo.unit} <span className="opacity-50 text-[10px]">(mín: {insumo.minStock})</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ==========================================
          🥦 TAB 2: GESTÃO DE INSUMOS
          ========================================== */}
      {activeTab === "insumos" && (
        <div className="space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between gap-3">
            {/* Pesquisa */}
            <div className={`flex items-center px-3.5 py-2.5 rounded-2xl border transition-all flex-1 max-w-sm ${
              darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-slate-50 border-slate-200"
            }`}>
              <Search className="w-4.5 h-4.5 opacity-40 mr-2.5" />
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar insumo..."
                className="bg-transparent border-none text-xs outline-none w-full font-bold"
              />
            </div>

            {/* Ações */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setEditingInsumo(null);
                  setInsumoName("");
                  setInsumoCost("");
                  setInsumoMinStock("");
                  setShowInsumoModal(true);
                }}
                className="px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] transition-all flex items-center gap-2 shadow-md"
                style={{ 
                  backgroundColor: selectedTenant.primaryColor,
                  boxShadow: `0 4px 12px ${selectedTenant.primaryColor}30`
                }}
              >
                <Plus className="w-4 h-4" />
                <span>Novo Insumo</span>
              </button>

              <button
                onClick={() => {
                  setAdjustType("ENTRADA");
                  setSelectedProductId("");
                  setShowAdjustModal(true);
                }}
                className={`px-4 py-2.5 rounded-2xl text-xs font-black uppercase tracking-wider border active:scale-[0.98] transition-all flex items-center gap-2 ${
                  darkMode 
                    ? "bg-zinc-900/40 border-zinc-800 hover:bg-zinc-800 text-white" 
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                }`}
              >
                <ArrowRightLeft className="w-4 h-4 text-emerald-500" />
                <span>Movimentar Livro</span>
              </button>
            </div>
          </div>

          {/* Tabela de Insumos */}
          <div className={`rounded-[28px] border overflow-hidden ${
            darkMode ? "bg-zinc-950/40 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
          }`}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b font-black uppercase tracking-wider text-[10px] opacity-60 ${
                  darkMode ? "bg-zinc-900/20 border-zinc-900" : "bg-slate-50/50 border-slate-200"
                }`}>
                  <th className="p-4 pl-6">Nome do Insumo</th>
                  <th className="p-4">Estoque Atual</th>
                  <th className="p-4">Custo Un. Base</th>
                  <th className="p-4">Unidade Base</th>
                  <th className="p-4">conversão</th>
                  <th className="p-4">Mínimo</th>
                  <th className="p-4 pr-6 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {insumos
                  .filter(i => i.name.toLowerCase().includes(searchQuery.toLowerCase()))
                  .map(insumo => {
                    const stock = getInsumoStock(insumo.id);
                    const isCrit = stock <= insumo.minStock;

                    return (
                      <tr key={insumo.id} className={`hover:bg-zinc-800/10 transition-colors ${
                        isCrit ? (darkMode ? "bg-rose-500/5" : "bg-rose-50/40") : ""
                      }`}>
                        <td className="p-4 pl-6 font-bold">{insumo.name}</td>
                        <td className={`p-4 font-mono font-bold ${isCrit ? "text-rose-500 animate-pulse" : ""}`}>
                          {stock.toFixed(2)} {insumo.unit}
                        </td>
                        <td className="p-4 font-bold">R$ {insumo.cost.toFixed(2)} / {insumo.buyUnit}</td>
                        <td className="p-4 opacity-75">{insumo.unit}</td>
                        <td className="p-4 font-mono opacity-50">1 {insumo.buyUnit} = {insumo.conversionFactor} {insumo.unit}</td>
                        <td className="p-4 font-mono opacity-75">{insumo.minStock} {insumo.unit}</td>
                        <td className="p-4 pr-6 text-right">
                          <button
                            onClick={() => {
                              setEditingInsumo(insumo);
                              setInsumoName(insumo.name);
                              setInsumoCost(insumo.cost.toString());
                              setInsumoUnit(insumo.unit);
                              setInsumoBuyUnit(insumo.buyUnit);
                              setInsumoConversion(insumo.conversionFactor.toString());
                              setInsumoMinStock(insumo.minStock.toString());
                              setShowInsumoModal(true);
                            }}
                            className="text-xs font-bold text-orange-500 hover:underline mr-3"
                          >
                            Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==========================================
          📝 TAB 3: FICHA TÉCNICA E CUSTOS
          ========================================== */}
      {activeTab === "ficha" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Seletor de produtos */}
          <div className={`p-5 rounded-[28px] border backdrop-blur-2xl flex flex-col gap-4 ${
            darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
          }`}>
            <div>
              <h3 className="text-base font-extrabold tracking-tight flex items-center gap-1.5">
                <FileText className="w-5 h-5 text-orange-500" />
                Produtos Fabricados
              </h3>
              <p className="text-[10px] opacity-50 mt-0.5">Selecione para configurar a receita (ficha técnica).</p>
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[380px] pr-1">
              {products.map(prod => {
                const isSelected = selectedFichaProduct?.id === prod.id;
                const isMfg = prod.type === "manufactured";

                return (
                  <button
                    key={prod.id}
                    onClick={() => {
                      setSelectedFichaProduct(prod);
                      setTechnicalSheetItems(prod.technicalSheet || []);
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      isSelected 
                        ? "border-orange-500 bg-orange-500/5 text-orange-500" 
                        : darkMode 
                          ? "bg-zinc-900/20 border-zinc-800 hover:bg-zinc-900" 
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-bold truncate max-w-[150px]">{prod.name}</div>
                      <div className="text-[9px] opacity-50 mt-0.5 font-mono">SKU: {prod.sku}</div>
                    </div>
                    <span className={`text-[8.5px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${
                      isMfg 
                        ? "bg-amber-500/10 border border-amber-500/20 text-amber-500" 
                        : "bg-zinc-500/10 border border-zinc-500/20 text-zinc-500"
                    }`}>
                      {isMfg ? "Fabricado" : "Revenda"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ficha técnica em si */}
          <div className="lg:col-span-2 space-y-4">
            {selectedFichaProduct ? (
              <div className={`p-6 rounded-[28px] border backdrop-blur-2xl flex flex-col gap-6 ${
                darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
              }`}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold tracking-tight">Ficha Técnica: {selectedFichaProduct.name}</h3>
                    <p className="text-[10px] opacity-50 mt-0.5">Preço de Venda: R$ {selectedFichaProduct.price.toFixed(2)}</p>
                  </div>

                  <span className="text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                    Cálculo Real
                  </span>
                </div>

                {/* Composição da Receita */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 items-end">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Ingrediente / Insumo</label>
                      <select
                        value={selectedIngredientId}
                        onChange={(e) => setSelectedIngredientId(e.target.value)}
                        className={`w-full px-3 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                          darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                        }`}
                      >
                        <option value="">Selecione o ingrediente...</option>
                        {insumos.map(i => (
                          <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Qtd Necessária</label>
                      <input 
                        type="number" 
                        value={ingredientQty}
                        onChange={(e) => setIngredientQty(e.target.value)}
                        placeholder="Ex: 200"
                        className={`w-full px-3 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                          darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                        }`}
                      />
                    </div>

                    <button
                      onClick={handleAddIngredient}
                      className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                      style={{ backgroundColor: selectedTenant.primaryColor }}
                    >
                      <Plus className="w-4.5 h-4.5" />
                      <span>Inserir na Receita</span>
                    </button>
                  </div>

                  {/* Ingredientes adicionados */}
                  <div className={`rounded-2xl border overflow-hidden ${
                    darkMode ? "bg-zinc-950/20 border-zinc-900" : "bg-slate-50/50 border-slate-200"
                  }`}>
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b dark:border-zinc-900 opacity-60 text-[9px] uppercase font-bold tracking-wider">
                          <th className="p-3">Ingrediente</th>
                          <th className="p-3">Quantidade</th>
                          <th className="p-3">Custo Proporcional</th>
                          <th className="p-3 text-right">Ação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-900">
                        {technicalSheetItems.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="p-4 text-center opacity-40 italic">
                              Nenhum ingrediente na receita ainda. Monte a ficha técnica!
                            </td>
                          </tr>
                        ) : (
                          technicalSheetItems.map(item => {
                            const insumo = insumos.find(i => i.id === item.insumoId);
                            if (!insumo) return null;

                            // Cálculo proporcional do custo do ingrediente
                            const costProp = item.qty * (insumo.cost / insumo.conversionFactor);

                            return (
                              <tr key={item.insumoId}>
                                <td className="p-3 font-bold">{insumo.name}</td>
                                <td className="p-3 font-mono">{item.qty} {item.unit}</td>
                                <td className="p-3 font-bold">R$ {costProp.toFixed(2)}</td>
                                <td className="p-3 text-right">
                                  <button
                                    onClick={() => {
                                      setTechnicalSheetItems(prev => prev.filter(i => i.insumoId !== item.insumoId));
                                    }}
                                    className="text-rose-500 hover:text-rose-400 p-1"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Análise de Custo e Margem */}
                  {technicalSheetItems.length > 0 && (
                    <div className={`p-4 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      darkMode ? "bg-zinc-950/40 border-zinc-900" : "bg-slate-50 border-slate-200"
                    }`}>
                      <div>
                        {/* Custo total do prato */}
                        {(() => {
                          const costTotal = technicalSheetItems.reduce((total, item) => {
                            const insumo = insumos.find(i => i.id === item.insumoId);
                            return total + (insumo ? (item.qty * (insumo.cost / insumo.conversionFactor)) : 0);
                          }, 0);
                          const marginVal = selectedFichaProduct.price - costTotal;
                          const marginPercent = selectedFichaProduct.price > 0 ? ((marginVal / selectedFichaProduct.price) * 100) : 0;

                          return (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                              <div>
                                <span className="text-[9px] font-black uppercase opacity-40 tracking-wider">Custo de Produção</span>
                                <h4 className="text-sm font-black mt-0.5 text-orange-500">R$ {costTotal.toFixed(2)}</h4>
                              </div>
                              <div>
                                <span className="text-[9px] font-black uppercase opacity-40 tracking-wider">Lucro Operacional</span>
                                <h4 className="text-sm font-black mt-0.5 text-emerald-500">R$ {marginVal.toFixed(2)}</h4>
                              </div>
                              <div>
                                <span className="text-[9px] font-black uppercase opacity-40 tracking-wider">Margem de Lucro</span>
                                <h4 className="text-sm font-black mt-0.5 text-blue-500">{marginPercent.toFixed(1)}%</h4>
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      <button
                        onClick={handleSaveFicha}
                        className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-white hover:brightness-110 transition-all flex items-center justify-center gap-1.5 shadow-lg shrink-0"
                        style={{ 
                          backgroundColor: selectedTenant.primaryColor,
                          boxShadow: `0 4px 12px ${selectedTenant.primaryColor}30`
                        }}
                      >
                        <Sparkles className="w-4 h-4 animate-spin-slow" />
                        <span>Salvar Ficha Técnica</span>
                      </button>
                    </div>
                  )}

                </div>
              </div>
            ) : (
              <div className={`p-8 rounded-[28px] border backdrop-blur-2xl flex items-center justify-center text-xs opacity-40 italic h-48 ${
                darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200"
              }`}>
                Favor selecionar um produto fabricado para gerenciar a receita e analisar margens de custos.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==========================================
          🕵️ TAB 4: LIVRO-RAZÃO (LEDGER)
          ========================================== */}
      {activeTab === "ledger" && (
        <div className="space-y-4 animate-fadeIn">
          <div>
            <h3 className="text-base font-extrabold tracking-tight flex items-center gap-1.5">
              <ClipboardList className="w-5 h-5 text-emerald-500" />
              Livro-Razão Imutável (Estoque Ledger Log)
            </h3>
            <p className="text-[10px] opacity-50 mt-0.5">Toda transação realizada e auditada em nuvem, garantindo segurança fiscal.</p>
          </div>

          <div className={`rounded-[28px] border overflow-hidden ${
            darkMode ? "bg-zinc-950/40 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
          }`}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={`border-b font-black uppercase tracking-wider text-[10px] opacity-60 ${
                  darkMode ? "bg-zinc-900/20 border-zinc-900" : "bg-slate-50/50 border-slate-200"
                }`}>
                  <th className="p-4 pl-6">Data / Hora</th>
                  <th className="p-4">Item Movimentado</th>
                  <th className="p-4">Tipo</th>
                  <th className="p-4">Quantidade</th>
                  <th className="p-4">Motivo / Auditoria</th>
                  <th className="p-4 pr-6 text-right">Usuário</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {stockTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center opacity-40 italic">
                      Nenhuma transação de estoque auditada no livro-razão ainda.
                    </td>
                  </tr>
                ) : (
                  stockTransactions.map(tx => {
                    const insumo = insumos.find(i => i.id === tx.insumoId);
                    const product = products.find(p => p.id === tx.productId);
                    const itemName = insumo ? insumo.name : (product ? product.name : "Item Desconhecido");
                    const unitName = insumo ? insumo.unit : "un";

                    const typeColors = {
                      ENTRADA: "text-emerald-500 bg-emerald-500/10 border border-emerald-500/20",
                      SAIDA: "text-rose-500 bg-rose-500/10 border border-rose-500/20",
                      PERDA: "text-amber-500 bg-amber-500/10 border border-amber-500/20",
                      AJUSTE: "text-blue-500 bg-blue-500/10 border border-blue-500/20",
                      PRODUCAO: "text-purple-500 bg-purple-500/10 border border-purple-500/20"
                    };

                    return (
                      <tr key={tx.id} className="hover:bg-zinc-800/10 transition-colors">
                        <td className="p-4 pl-6 font-mono opacity-60">
                          {new Date(tx.timestamp).toLocaleString("pt-BR")}
                        </td>
                        <td className="p-4 font-bold">{itemName}</td>
                        <td className="p-4">
                          <span className={`text-[8.5px] font-black uppercase tracking-widest px-2 py-0.5 rounded ${typeColors[tx.type]}`}>
                            {tx.type}
                          </span>
                        </td>
                        <td className="p-4 font-mono font-bold">
                          {tx.qty} {unitName}
                        </td>
                        <td className="p-4 opacity-75">{tx.reason}</td>
                        <td className="p-4 pr-6 text-right font-bold truncate max-w-[120px]" title={tx.userName}>
                          {tx.userName.split("@")[0]}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==========================================
          🌲 TAB 5: CATEGORIAS NOTION (TREE)
          ========================================== */}
      {activeTab === "categories" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fadeIn">
          {/* Formulário de Criação rápida */}
          <div className={`p-6 rounded-[28px] border backdrop-blur-2xl flex flex-col gap-5 ${
            darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
          }`}>
            <div>
              <h3 className="text-base font-extrabold tracking-tight flex items-center gap-1.5">
                <FolderPlus className="w-5 h-5 text-orange-500" />
                Criar Categoria
              </h3>
              <p className="text-[10px] opacity-50 mt-0.5">Cadastre pastas ou subpastas recursivas estilo Notion.</p>
            </div>

            <form onSubmit={handleSaveCategory} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Ícone / Emoji</label>
                <input 
                  type="text" 
                  value={newCatIcon}
                  onChange={(e) => setNewCatIcon(e.target.value)}
                  placeholder="Ex: 🍔"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none max-w-[60px] text-center ${
                    darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Nome da Categoria</label>
                <input 
                  type="text" 
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ex: Pratos Quentes"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                    darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Subpasta de (Parent ID)</label>
                <select
                  value={newCatParentId || ""}
                  onChange={(e) => setNewCatParentId(e.target.value || null)}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                    darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                >
                  <option value="">Nenhum (Raiz do Salão)</option>
                  {categories.map(c => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Descrição Curta</label>
                <input 
                  type="text" 
                  value={newCatDescription}
                  onChange={(e) => setNewCatDescription(e.target.value)}
                  placeholder="Ex: Assados e grelhados do chef"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                    darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                  }`}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 shadow-md"
                style={{ backgroundColor: selectedTenant.primaryColor }}
              >
                <span>{loading ? "Criando..." : "Criar Pasta"}</span>
                <Plus className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Visualizador da árvore */}
          <div className="lg:col-span-2 space-y-4">
            <div className={`p-6 rounded-[28px] border backdrop-blur-2xl flex flex-col gap-4 ${
              darkMode ? "bg-zinc-900/30 border-zinc-900" : "bg-white border-slate-200 shadow-sm"
            }`}>
              <div>
                <h3 className="text-base font-extrabold tracking-tight flex items-center gap-1.5">
                  <Layers className="w-5 h-5 text-orange-500" />
                  Árvore Infinita Notion-Style
                </h3>
                <p className="text-[10px] opacity-50 mt-0.5">Expanda subpastas infinitas contendo descrições e ícones customizados.</p>
              </div>

              {categories.length === 0 ? (
                <div className="p-8 text-center text-xs opacity-40 italic">
                  Nenhuma categoria cadastrada. Crie uma pasta raiz!
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {renderCategoryTree(null)}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==========================================
          📦 MODAL 1: CADASTRO / EDIÇÃO INSUMOS
          ========================================== */}
      <AnimatePresence>
        {showInsumoModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowInsumoModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md p-6 rounded-[28px] border shadow-2xl relative z-10 backdrop-blur-2xl ${
                darkMode ? "bg-zinc-950/90 border-zinc-900" : "bg-white/95 border-slate-200 text-slate-800"
              }`}
            >
              <div className="mb-4">
                <h3 className="text-lg font-black tracking-tight flex items-center gap-1.5">
                  <Sparkles className="w-5 h-5 text-amber-500" />
                  {editingInsumo ? "Editar Insumo" : "Novo Insumo Corporativo"}
                </h3>
                <p className="text-[10px] opacity-50 mt-0.5">Defina as unidades de medida para conversão inteligente de custos.</p>
              </div>

              <form onSubmit={handleSaveInsumo} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Nome do Insumo *</label>
                  <input 
                    type="text" 
                    value={insumoName}
                    onChange={(e) => setInsumoName(e.target.value)}
                    placeholder="Ex: Carne Hamburguer Blend 150g"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                      darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">U.M de Compra (ex: kg) *</label>
                    <input 
                      type="text" 
                      value={insumoBuyUnit}
                      onChange={(e) => setInsumoBuyUnit(e.target.value)}
                      placeholder="Ex: kg, l, saco"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                        darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Custo Unitário Compra (R$) *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={insumoCost}
                      onChange={(e) => setInsumoCost(e.target.value)}
                      placeholder="Ex: 40.00"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                        darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">U.M Base/Consumo (ex: g) *</label>
                    <input 
                      type="text" 
                      value={insumoUnit}
                      onChange={(e) => setInsumoUnit(e.target.value)}
                      placeholder="Ex: g, ml, un"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                        darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Fator de Conversão *</label>
                    <input 
                      type="number" 
                      value={insumoConversion}
                      onChange={(e) => setInsumoConversion(e.target.value)}
                      placeholder="Ex: 1000 (1kg = 1000g)"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                        darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Estoque Mínimo (Alerta de Compra) *</label>
                  <input 
                    type="number" 
                    value={insumoMinStock}
                    onChange={(e) => setInsumoMinStock(e.target.value)}
                    placeholder="Ex: 1000"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                      darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowInsumoModal(false)}
                    className={`flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl border transition-all ${
                      darkMode 
                        ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-white" 
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    style={{ backgroundColor: selectedTenant.primaryColor }}
                  >
                    <span>{loading ? "Gravando..." : "Gravar Insumo"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ==========================================
          💸 MODAL 2: AJUSTE MANUAL / MOVIMENTAÇÃO
          ========================================== */}
      <AnimatePresence>
        {showAdjustModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay */}
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAdjustModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm" 
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`w-full max-w-md p-6 rounded-[28px] border shadow-2xl relative z-10 backdrop-blur-2xl ${
                darkMode ? "bg-zinc-950/90 border-zinc-900" : "bg-white/95 border-slate-200 text-slate-800"
              }`}
            >
              <div className="mb-4">
                <h3 className="text-lg font-black tracking-tight flex items-center gap-1.5">
                  <ArrowRightLeft className="w-5 h-5 text-emerald-500 animate-spin-slow" />
                  Lançamento no Livro-Razão (Ledger)
                </h3>
                <p className="text-[10px] opacity-50 mt-0.5">Gere uma transação auditada. Nenhuma alteração é direta.</p>
              </div>

              <form onSubmit={handleSaveTransaction} className="space-y-4">
                <div className="space-y-1">
                  <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Insumo a Movimentar *</label>
                  <select
                    value={selectedInsumoId}
                    onChange={(e) => setSelectedInsumoId(e.target.value)}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                      darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                    required
                  >
                    <option value="">Selecione o insumo...</option>
                    {insumos.map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Tipo Movimentação *</label>
                    <select
                      value={adjustType}
                      onChange={(e) => setAdjustType(e.target.value as any)}
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                        darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                      required
                    >
                      <option value="ENTRADA">ENTRADA (Compra)</option>
                      <option value="SAIDA">SAIDA (Explosão/Venda)</option>
                      <option value="PERDA">PERDA (Desperdício)</option>
                      <option value="AJUSTE">AJUSTE (Auditoria)</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Quantidade *</label>
                    <input 
                      type="number" 
                      step="0.01"
                      value={adjustQty}
                      onChange={(e) => setAdjustQty(e.target.value)}
                      placeholder="Ex: 500"
                      className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none ${
                        darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                      }`}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Motivo da Transação (Auditoria) *</label>
                  <textarea 
                    value={adjustReason}
                    onChange={(e) => setAdjustReason(e.target.value)}
                    placeholder="Ex: Entrada de insumos NF 1205 ou perda por vencimento do produto."
                    rows={3}
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-bold outline-none resize-none ${
                      darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                    }`}
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setShowAdjustModal(false)}
                    className={`flex-1 py-3 text-xs font-black uppercase tracking-wider rounded-xl border transition-all ${
                      darkMode 
                        ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-white" 
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    Cancelar
                  </button>

                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-3 text-xs font-black uppercase tracking-wider text-white hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    style={{ backgroundColor: selectedTenant.primaryColor }}
                  >
                    <span>{loading ? "Registrando..." : "Registrar Lançamento"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
