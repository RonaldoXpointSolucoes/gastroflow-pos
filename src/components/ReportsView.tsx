import React, { useState } from "react";
import { 
  TrendingUp, 
  DollarSign, 
  Users, 
  Receipt, 
  Percent, 
  Calendar, 
  ArrowUpRight, 
  ChevronRight, 
  Tag, 
  ShoppingBag,
  CreditCard,
  QrCode,
  DollarSign as CashIcon,
  X
} from "lucide-react";
import { SaleRecord, TenantConfig } from "../types";

interface ReportsViewProps {
  sales: SaleRecord[];
  selectedTenant: TenantConfig;
  darkMode: boolean;
  onClearHistory: () => void;
}

export default function ReportsView({
  sales,
  selectedTenant,
  darkMode,
  onClearHistory
}: ReportsViewProps) {
  const [selectedReceipt, setSelectedReceipt] = useState<SaleRecord | null>(null);

  // Financial summaries
  const totalRevenue = sales.reduce((sum, s) => sum + s.total, 0);
  const averageTicket = sales.length > 0 ? totalRevenue / sales.length : 0;
  
  const paymentMethodsBreakdown = sales.reduce(
    (acc, sake) => {
      acc[sake.paymentMethod] = (acc[sake.paymentMethod] || 0) + sake.total;
      return acc;
    },
    { Dinheiro: 0, Cartão: 0, PIX: 0 } as Record<string, number>
  );

  // Best selling products counter
  const productSalesMap = sales.reduce((acc, sale) => {
    sale.items.forEach((item) => {
      acc[item.name] = (acc[item.name] || 0) + item.qty;
    });
    return acc;
  }, {} as Record<string, number>);

  const bestSellers = Object.entries(productSalesMap)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 5);

  const maxQtySold = bestSellers.length > 0 ? Math.max(...bestSellers.map(b => b.qty)) : 1;

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Reports Header */}
      <div className={`p-6 border-b shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        darkMode ? "bg-zinc-950/40" : "bg-white"
      }`}>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">Relatórios de Caixa</h2>
          <p className="text-xs opacity-50 mt-0.5">Visão geral do faturamento consolidado de hoje e fluxo de caixa</p>
        </div>

        <button
          onClick={() => {
            if (window.confirm("Deseja realmente limpar permanentemente o histórico de vendas de hoje?")) {
              onClearHistory();
            }
          }}
          className="text-xs font-bold text-red-500 hover:text-red-600 transition-colors py-1 py-1.5 px-3 rounded-lg border border-red-500/10 hover:bg-red-500/5 select-none"
        >
          Zerar Caixa (Z-Mesa)
        </button>
      </div>

      <div className="flex-1 p-6 overflow-y-auto pb-24 md:pb-6 space-y-6">
        {/* Metric Cards Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Daily faturamento */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${
            darkMode ? "bg-zinc-900/60 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="space-y-1 text-left">
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-40">Faturamento Hoje</span>
              <p className="text-xl font-black font-mono tracking-tight text-emerald-500">
                {selectedTenant.currency} {totalRevenue.toFixed(2)}
              </p>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-xl">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>

          {/* Average Ticket */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${
            darkMode ? "bg-zinc-900/60 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="space-y-1 text-left">
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-40">Ticket Médio</span>
              <p className="text-xl font-black font-mono tracking-tight" style={{ color: selectedTenant.primaryColor }}>
                {selectedTenant.currency} {averageTicket.toFixed(2)}
              </p>
            </div>
            <div className="p-3 text-orange-500 rounded-xl" style={{ backgroundColor: `${selectedTenant.primaryColor}10`, color: selectedTenant.primaryColor }}>
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>

          {/* Number of completed receipts */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${
            darkMode ? "bg-zinc-900/60 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="space-y-1 text-left">
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-40">Vendas Concluídas</span>
              <p className="text-xl font-black font-mono tracking-tight">
                {sales.length} comandas
              </p>
            </div>
            <div className="p-3 bg-blue-500/10 text-blue-500 rounded-xl">
              <Receipt className="w-5 h-5" />
            </div>
          </div>

          {/* Pix total ratio */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between ${
            darkMode ? "bg-zinc-900/60 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="space-y-1 text-left">
              <span className="text-[10px] uppercase font-bold tracking-wider opacity-40">Entradas Autogestão Pix</span>
              <p className="text-xl font-black font-mono tracking-tight text-teal-500">
                {selectedTenant.currency} {paymentMethodsBreakdown.PIX.toFixed(2)}
              </p>
            </div>
            <div className="p-3 bg-teal-500/10 text-teal-500 rounded-xl">
              <QrCode className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Breakdown section grids */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1: Best sellers customized progress bars */}
          <div className={`p-5 rounded-2xl border flex flex-col justify-between ${
            darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="text-left pb-4 border-b dark:border-zinc-800 mb-4">
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Produtos Mais Vendidos</h3>
              <p className="text-[10px] opacity-50 mt-0.5">Curva ABC de vendas (quantidade em unidades)</p>
            </div>

            {bestSellers.length === 0 ? (
              <div className="py-12 text-center text-xs opacity-35 italic flex-1 flex flex-col items-center justify-center">
                <ShoppingBag className="w-6 h-6 mx-auto opacity-40 mb-2" />
                <span>Nenhum dado de venda.</span>
              </div>
            ) : (
              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {bestSellers.map((item, idx) => {
                  const percentageWidth = (item.qty / maxQtySold) * 100;
                  return (
                    <div key={idx} className="space-y-1 font-sans text-left">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold truncate max-w-[150px]">{item.name}</span>
                        <span className="font-mono opacity-60 text-[10px]">{item.qty} un</span>
                      </div>
                      <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full transition-all duration-500"
                          style={{ 
                            width: `${percentageWidth}%`, 
                            backgroundColor: selectedTenant.primaryColor 
                          }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Column 2: Payment options rates */}
          <div className={`p-5 rounded-2xl border flex flex-col justify-between ${
            darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="text-left pb-4 border-b dark:border-zinc-800 mb-4">
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Formas de Recebimento</h3>
              <p className="text-[10px] opacity-50 mt-0.5">Volume financeiro por tipo de transação</p>
            </div>

            {totalRevenue === 0 ? (
              <div className="py-12 text-center text-xs opacity-35 italic flex-1 flex flex-col items-center justify-center">
                <DollarSign className="w-6 h-6 mx-auto opacity-40 mb-2" />
                <span>Aguardando auditoria de caixa</span>
              </div>
            ) : (
              <div className="space-y-3.5 flex-1 flex flex-col justify-center">
                {/* Cash */}
                <div className={`p-3 rounded-xl border flex items-center justify-between ${
                  darkMode ? "bg-zinc-950/40 border-zinc-800/80" : "bg-slate-50 border-slate-100"
                }`}>
                  <div className="flex items-center gap-2.5">
                    <CashIcon className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-bold">Dinheiro</span>
                  </div>
                  <span className="font-mono text-xs font-black">
                    {selectedTenant.currency} {paymentMethodsBreakdown.Dinheiro.toFixed(2)}
                  </span>
                </div>

                {/* Card */}
                <div className={`p-3 rounded-xl border flex items-center justify-between ${
                  darkMode ? "bg-zinc-950/40 border-zinc-800/80" : "bg-slate-50 border-slate-100"
                }`}>
                  <div className="flex items-center gap-2.5">
                    <CreditCard className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-bold">Cartão (Déb/Créd)</span>
                  </div>
                  <span className="font-mono text-xs font-black">
                    {selectedTenant.currency} {paymentMethodsBreakdown.Cartão.toFixed(2)}
                  </span>
                </div>

                {/* Pix */}
                <div className={`p-3 rounded-xl border flex items-center justify-between ${
                  darkMode ? "bg-zinc-950/40 border-zinc-800/80" : "bg-slate-50 border-slate-100"
                }`}>
                  <div className="flex items-center gap-2.5">
                    <QrCode className="w-4 h-4 text-teal-400 animate-pulse" />
                    <span className="text-xs font-bold">Pix Instantâneo</span>
                  </div>
                  <span className="font-mono text-xs font-black text-teal-400">
                    {selectedTenant.currency} {paymentMethodsBreakdown.PIX.toFixed(2)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Column 3: Completed Receipts list timeline */}
          <div className={`p-5 rounded-2xl border flex flex-col h-[320px] ${
            darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-white border-slate-200"
          }`}>
            <div className="text-left pb-4 border-b dark:border-zinc-800 mb-3 shrink-0">
              <h3 className="font-extrabold text-sm uppercase tracking-wider">Histórico de Hoje</h3>
              <p className="text-[10px] opacity-50 mt-0.5">Últimos Cupons emitidos (clique para detalhes)</p>
            </div>

            {sales.length === 0 ? (
              <div className="py-12 text-center text-xs opacity-35 italic flex-1 flex flex-col items-center justify-center">
                <Receipt className="w-6 h-6 mx-auto opacity-40 mb-2" />
                <span>Nenhum cupom gerado hoje.</span>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {sales.map((sale) => (
                  <div
                    key={sale.id}
                    onClick={() => setSelectedReceipt(sale)}
                    className={`p-2.5 rounded-xl border cursor-pointer select-none transition-all flex justify-between items-center text-xs ${
                      darkMode 
                        ? "bg-zinc-950/40 hover:bg-zinc-900 border-zinc-800/60" 
                        : "bg-slate-50 hover:bg-white border-slate-150 hover:shadow-xs"
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-extrabold font-mono text-[10.5px]">Mesa {sale.tableNumber}</p>
                      <p className="text-[9px] opacity-55 font-mono">
                        {new Date(sale.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {sale.paymentMethod}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono font-black text-orange-500" style={{ color: selectedTenant.primaryColor }}>
                        {selectedTenant.currency} {sale.total.toFixed(2)}
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 opacity-40 shrink-0" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* DETAILED RECEIPT MODAL DRAWER OVERLAY */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-sm rounded-2xl border p-5 flex flex-col gap-4 ${
            darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
          }`}>
            <div className="flex justify-between items-center pb-2 border-b dark:border-zinc-800">
              <div>
                <h4 className="font-black text-sm uppercase tracking-wide">Comanda Fiscal</h4>
                <p className="text-[9px] font-mono opacity-50 mt-0.5">ID Venda: #{selectedReceipt.id.slice(-6).toUpperCase()}</p>
              </div>
              <button 
                onClick={() => setSelectedReceipt(null)}
                className="p-1 rounded-full dark:hover:bg-zinc-900 hover:bg-slate-100"
              >
                <X className="w-5 h-5 opacity-60" />
              </button>
            </div>

            {/* Item lists */}
            <div className="font-mono text-[11px] space-y-2 text-left py-2 border-b dark:border-zinc-850/60 border-dashed">
              <div className="flex justify-between font-bold opacity-60 text-[9px] uppercase">
                <span>Produto</span>
                <span>Qtd × Unit</span>
              </div>
              {selectedReceipt.items.map((it, i) => (
                <div key={i} className="flex justify-between text-zinc-300 dark:text-zinc-200">
                  <span className="truncate max-w-[190px]">{it.name}</span>
                  <span>{it.qty}x {selectedTenant.currency} {it.price.toFixed(2)}</span>
                </div>
              ))}
            </div>

            {/* Calculations summaries detailed */}
            <div className="font-mono text-[11px] space-y-1.5 text-right">
              <div className="flex justify-between">
                <span className="opacity-50 text-left">Subtotal Consumido:</span>
                <span>{selectedTenant.currency} {selectedReceipt.subtotal.toFixed(2)}</span>
              </div>
              {selectedReceipt.serviceCharge > 0 && (
                <div className="flex justify-between text-emerald-500">
                  <span className="opacity-50 text-left">Taxa Serviço:</span>
                  <span>+{selectedTenant.currency} {selectedReceipt.serviceCharge.toFixed(2)}</span>
                </div>
              )}
              {selectedReceipt.discount > 0 && (
                <div className="flex justify-between text-red-500">
                  <span className="opacity-50 text-left">Desconto:</span>
                  <span>-{selectedTenant.currency} {selectedReceipt.discount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between font-black text-xs pt-2 border-t dark:border-zinc-800">
                <span className="text-left text-[11px] font-bold uppercase tracking-wider opacity-60">Pago via {selectedReceipt.paymentMethod}</span>
                <span style={{ color: selectedTenant.primaryColor }}>
                  {selectedTenant.currency} {selectedReceipt.total.toFixed(2)}
                </span>
              </div>
            </div>

            <button
              onClick={() => setSelectedReceipt(null)}
              className="w-full py-2.5 bg-zinc-800 hover:bg-zinc-700 text-white rounded-xl text-xs font-bold font-sans mt-3"
            >
              Concluído
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
