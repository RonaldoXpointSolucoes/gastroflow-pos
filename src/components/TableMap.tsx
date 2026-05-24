import React, { useState, useEffect } from "react";
import { 
  Users, 
  MapPin, 
  Clock, 
  ChevronRight, 
  Plus, 
  Shuffle, 
  AlertCircle 
} from "lucide-react";
import { Table, TableStatus, TenantConfig } from "../types";

interface TableMapProps {
  tables: Table[];
  onSelectTable: (tableId: string) => void;
  selectedTableId: string | null;
  selectedTenant: TenantConfig;
  darkMode: boolean;
  onTransferTable: (fromId: string, toId: string) => void;
}

export default function TableMap({
  tables,
  onSelectTable,
  selectedTableId,
  selectedTenant,
  darkMode,
  onTransferTable
}: TableMapProps) {
  const [filter, setFilter] = useState<"ALL" | "IDLE" | "OCCUPIED" | "BILLING">("ALL");
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferFrom, setTransferFrom] = useState("");
  const [transferTo, setTransferTo] = useState("");
  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(Date.now());
    }, 15000); // update timers every 15s
    return () => clearInterval(timer);
  }, []);

  // Calculate elapsed duration for active tables
  const getElapsedText = (openedAt?: number) => {
    if (!openedAt) return "";
    const diffMs = currentTime - openedAt;
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins} min`;
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hours}h ${mins}m`;
  };

  const getTableTotal = (table: Table) => {
    return table.items.reduce((acc, item) => {
      const complementsCost = item.selectedComplements.reduce((sum, c) => sum + c.price, 0);
      return acc + (item.price + complementsCost) * item.qty;
    }, 0);
  };

  const physicalTables = tables.filter((t) => t.id !== "direct" && !t.id.startsWith("direct_order_") && t.id !== "delivery" && !t.id.startsWith("delivery_order_"));

  const filteredTables = physicalTables.filter((t) => {
    if (filter === "ALL") return true;
    if (filter === "IDLE") return t.status === TableStatus.IDLE;
    if (filter === "OCCUPIED") return t.status === TableStatus.OCCUPIED;
    if (filter === "BILLING") return t.status === TableStatus.BILLING;
    return true;
  });

  const handleQuickTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferFrom || !transferTo || transferFrom === transferTo) return;
    onTransferTable(transferFrom, transferTo);
    setIsTransferring(false);
    setTransferFrom("");
    setTransferTo("");
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header section with status counters */}
      <div className={`p-6 border-b shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        darkMode ? "bg-zinc-950/40" : "bg-white"
      }`}>
        <div>
          <h2 className="text-xl font-extrabold tracking-tight">Mapa de Mesas</h2>
          <p className="text-xs opacity-50 mt-0.5">Clique nas mesas para gerenciar comandas ou lançar produtos</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setFilter("ALL")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold select-none transition-all ${
              filter === "ALL"
                ? "bg-zinc-800 text-white dark:bg-zinc-200 dark:text-zinc-950"
                : "border opacity-60 hover:opacity-100"
            }`}
          >
            Todas ({physicalTables.length})
          </button>
          <button
            onClick={() => setFilter("IDLE")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold select-none transition-all flex items-center gap-1.5 ${
              filter === "IDLE"
                ? "bg-slate-500 text-white"
                : "border opacity-60 hover:opacity-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Livres ({physicalTables.filter((t) => t.status === TableStatus.IDLE).length})
          </button>
          <button
            onClick={() => setFilter("OCCUPIED")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold select-none transition-all flex items-center gap-1.5 ${
              filter === "OCCUPIED"
                ? "text-white"
                : "border opacity-60 hover:opacity-100"
            }`}
            style={filter === "OCCUPIED" ? { backgroundColor: selectedTenant.primaryColor } : undefined}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
            Ocupadas ({physicalTables.filter((t) => t.status === TableStatus.OCCUPIED).length})
          </button>
          <button
            onClick={() => setFilter("BILLING")}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold select-none transition-all flex items-center gap-1.5 ${
              filter === "BILLING"
                ? "bg-amber-500 text-white"
                : "border opacity-60 hover:opacity-100"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-ping"></span>
            Em Fechamento ({physicalTables.filter((t) => t.status === TableStatus.BILLING).length})
          </button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto pb-24 md:pb-6 space-y-6">
        {/* Quick transfer notification or control */}
        {isTransferring ? (
          <form 
            onSubmit={handleQuickTransfer}
            className={`p-4 rounded-xl border flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm ${
              darkMode ? "bg-zinc-900 border-zinc-800" : "bg-amber-50/50 border-amber-200"
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <Shuffle className="w-4 h-4 text-amber-500" />
              <span>Transferir ou Unificar Consumo de Mesas:</span>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="opacity-50 text-xs">Mesa de Origem</span>
                <select
                  value={transferFrom}
                  onChange={(e) => setTransferFrom(e.target.value)}
                  required
                  className={`p-1.5 rounded border text-sm ${darkMode ? "bg-zinc-800 border-zinc-700" : "bg-white border-slate-300"}`}
                >
                  <option value="">Selecionar...</option>
                  {physicalTables.filter(t => t.status !== TableStatus.IDLE).map(t => (
                    <option key={t.id} value={t.id}>Mesa {t.number} ({selectedTenant.currency} {getTableTotal(t).toFixed(2)})</option>
                  ))}
                </select>
              </div>

              <span>➔</span>

              <div className="flex items-center gap-1.5">
                <span className="opacity-50 text-xs">Mesa de Destino</span>
                <select
                  value={transferTo}
                  onChange={(e) => setTransferTo(e.target.value)}
                  required
                  className={`p-1.5 rounded border text-sm ${darkMode ? "bg-zinc-800 border-zinc-700" : "bg-white border-slate-300"}`}
                >
                  <option value="">Selecionar...</option>
                  {physicalTables.map(t => (
                    <option key={t.id} value={t.id} disabled={t.id === transferFrom}>
                      Mesa {t.number} {t.status !== TableStatus.IDLE ? "(Unificar consumo)" : "(Livre)"}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsTransferring(false)}
                className="px-3 py-1.5 text-xs font-semibold hover:opacity-80"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-bold text-white rounded-lg select-none"
                style={{ backgroundColor: selectedTenant.primaryColor }}
              >
                Confirmar Transferência
              </button>
            </div>
          </form>
        ) : (
          <div className="flex justify-end shrink-0">
            <button
              onClick={() => setIsTransferring(true)}
              className={`text-xs font-semibold flex items-center gap-1.5 py-1.5 px-3 rounded-lg border hover:opacity-80 ${
                darkMode ? "border-zinc-800" : "border-slate-200 bg-white"
              }`}
            >
              <Shuffle className="w-3.5 h-3.5 text-slate-500" />
              Transferir / Unificar Mesa
            </button>
          </div>
        )}

        {/* Tables Card Grid */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(145px,1fr))] gap-4">
          {filteredTables.map((table) => {
            const tableTotal = getTableTotal(table);
            const isSelected = selectedTableId === table.id;
            
            // Design and theme helper rules based on status
            const isIdle = table.status === TableStatus.IDLE;
            const isOccupied = table.status === TableStatus.OCCUPIED;
            const isBilling = table.status === TableStatus.BILLING;

            return (
              <div
                key={table.id}
                onClick={() => onSelectTable(table.id)}
                className={`relative rounded-2xl p-3.5 cursor-pointer select-none transition-all flex flex-col justify-between h-36 border-[1.5px] active:scale-[0.97] ${
                  isSelected 
                    ? "border-amber-500 shadow-md" 
                    : darkMode 
                      ? "border-zinc-900 bg-zinc-900/40 hover:bg-zinc-900/80 hover:border-zinc-800" 
                      : "border-slate-100 bg-white hover:bg-slate-50 hover:border-slate-200 hover:shadow-sm"
                }`}
                style={
                  isSelected 
                    ? { borderColor: selectedTenant.primaryColor, boxShadow: `0 8px 24px ${selectedTenant.primaryColor}15` } 
                    : undefined
                }
              >
                {/* Status dot / timer */}
                <div className="flex items-center justify-between">
                  <span className={`text-base font-extrabold uppercase ${darkMode ? "text-zinc-200" : "text-zinc-800"}`}>
                    Mesa {table.number}
                  </span>
                  
                  {isIdle && (
                    <span className="w-2 h-2 rounded-full bg-slate-300"></span>
                  )}
                  {isOccupied && (
                    <span className="w-2.5 h-2.5 rounded-full animate-pulse" style={{ backgroundColor: selectedTenant.primaryColor }}></span>
                  )}
                  {isBilling && (
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
                  )}
                </div>

                {/* Table details middle info */}
                <div className="my-2 space-y-1">
                  {!isIdle ? (
                    <>
                      <div className="flex items-center gap-1 opacity-60 text-[11px] font-medium">
                        <Users className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[90px]">{table.waiterId || "Atendente"}</span>
                      </div>
                      <div className="flex items-center gap-1 opacity-60 text-[11px] font-medium">
                        <Clock className="w-3 h-3 shrink-0" />
                        <span className="whitespace-nowrap">{getElapsedText(table.openedAt)}</span>
                      </div>
                    </>
                  ) : (
                    <div className="text-[11px] opacity-40 italic flex items-center gap-1 py-1">
                      <Plus className="w-3.5 h-3.5 tracking-tight" />
                      <span>Abrir mesa</span>
                    </div>
                  )}
                </div>

                {/* Footer total consumable amount */}
                <div className="flex items-center justify-between pt-1 border-t border-dashed border-zinc-200 dark:border-zinc-800/80">
                  <span className="text-[10px] font-bold opacity-40 uppercase tracking-widest text-left whitespace-nowrap shrink-0">Consumo</span>
                  <span className={`text-xs font-black font-mono tracking-tight whitespace-nowrap shrink-0 ${
                    isIdle 
                      ? "opacity-30" 
                      : isBilling 
                        ? "text-amber-500 font-extrabold" 
                        : darkMode 
                          ? "text-zinc-100" 
                          : "text-zinc-900"
                  }`}>
                    {selectedTenant.currency} {tableTotal.toFixed(2)}
                  </span>
                </div>

                {/* Table badge indicators */}
                {isBilling && (
                  <div className="absolute -top-1.5 -right-1.5 bg-amber-500 text-white font-extrabold text-[8px] uppercase tracking-wider py-0.5 px-2 rounded-full shadow-sm animate-bounce">
                    Conta!
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
