import React, { useState, useEffect } from "react";
import { 
  ChefHat, 
  Clock, 
  Check, 
  HelpCircle, 
  BellRing, 
  Flame, 
  Activity 
} from "lucide-react";
import { Table, OrderItem, OrderItemStatus } from "../types";

interface KDSViewProps {
  tables: Table[];
  darkMode: boolean;
  onUpdateItemStatusInKDS: (tableId: string, itemId: string, nextStatus: any) => void;
  onUpdateAllItemsInTable: (tableId: string, nextStatus: any) => void;
}

export default function KDSView({
  tables,
  darkMode,
  onUpdateItemStatusInKDS,
  onUpdateAllItemsInTable
}: KDSViewProps) {
  const [filter, setFilter] = useState<"ALL" | "COOKING" | "PENDING">("ALL");
  const [currentTime, setCurrentTime] = useState(Date.now());
  const [pushedNotification, setPushedNotification] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(Date.now());
    }, 10000); // refresh tickers every 10s
    return () => clearInterval(interval);
  }, []);

  // Filter tables that have pending/cooking items
  const activeKDSTables = tables.filter((table) => {
    return table.items.some((item) => {
      return item.status === "PENDING" as any || item.status === "COOKING" as any || (item.status as any) === 0 || (item.status as any) === 1;
    });
  });

  const getStatusLabelAndStyle = (status: any) => {
    // Status ranges: PENDING (0), COOKING (1), READY (2), DELIVERED (3)
    const statusVal = typeof status === "number" ? status : 
                      status === "PENDING" ? 0 : 
                      status === "COOKING" ? 1 : 
                      status === "READY" ? 2 : 3;

    if (statusVal === 0) {
      return { label: "Pendente", color: "text-red-500 bg-red-500/10 border-red-500/20" };
    } else if (statusVal === 1) {
      return { label: "Preparando", color: "text-amber-500 bg-amber-500/10 border-amber-500/20 animate-pulse" };
    } else if (statusVal === 2) {
      return { label: "Pronto", color: "text-green-500 bg-green-500/10 border-green-500/20" };
    } else {
      return { label: "Entregue", color: "text-slate-500 bg-slate-500/10 border-slate-500/20" };
    }
  };

  const getElapsedTimeInMinutes = (timestamp: number) => {
    const diffMs = currentTime - timestamp;
    return Math.floor(diffMs / 60000);
  };

  const triggerBell = (itemName: string, tableNum: string) => {
    const isNumeric = /^\d+$/.test(tableNum);
    const identifier = isNumeric ? `Mesa ${tableNum}` : tableNum;
    setPushedNotification(`Pedido Pronto: ${itemName} - ${identifier}!`);
    setTimeout(() => {
      setPushedNotification(null);
    }, 4000);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* KDS Header Banner */}
      <div className={`p-6 border-b shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
        darkMode ? "bg-zinc-950/40" : "bg-white"
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-orange-500 text-white shadow-sm">
            <ChefHat className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">KDS - Painel de Preparo</h2>
            <p className="text-xs opacity-50 mt-0.5">Siga as comandas de produção e sinalize quando estiverem prontas</p>
          </div>
        </div>

        {/* Filters and simulated warning badge */}
        <div className="flex items-center gap-3">
          <div className={`hidden lg:flex items-center gap-2 p-1.5 rounded-xl text-xs font-mono font-bold border ${
            darkMode ? "bg-zinc-900 border-zinc-800" : "bg-slate-50 border-slate-200"
          }`}>
            <Flame className="w-4 h-4 text-red-500 animate-bounce" />
            <span className="opacity-70">Monitor Térmico: OK</span>
          </div>

          <div className="flex bg-zinc-900/60 p-1 rounded-xl text-xs">
            <button
              onClick={() => setFilter("ALL")}
              className={`px-3 py-1.5 rounded-lg select-none font-semibold ${
                filter === "ALL" ? "bg-zinc-800 text-white" : "opacity-60"
              }`}
            >
              Todos ({activeKDSTables.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main interactive panel */}
      <div className="flex-1 p-6 overflow-y-auto pb-24 md:pb-6 space-y-6">
        {/* Pulsing notifications bell */}
        {pushedNotification && (
          <div className="p-4 rounded-xl bg-emerald-500 text-zinc-950 font-black text-xs flex items-center justify-between shadow-xl animate-bounce border-2 border-green-200 select-none">
            <div className="flex items-center gap-2.5">
              <BellRing className="w-4 h-4 animate-shake" />
              <span>{pushedNotification}</span>
            </div>
            <span className="text-[10px] bg-zinc-950 text-white px-2 py-0.5 rounded-md font-mono">
              Enviado ao Garçom
            </span>
          </div>
        )}

        {activeKDSTables.length === 0 ? (
          <div className="h-full py-20 text-center flex flex-col items-center justify-center opacity-30 italic text-xs gap-3">
            <ChefHat className="w-12 h-12 stroke-1" />
            <div>
              <p className="font-extrabold uppercase">Cozinha Vazia e sem fila</p>
              <p className="text-[10px] mt-1 text-slate-400">Excelente! Nenhum prato pendente para preparo no momento.</p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeKDSTables.map((table) => {
              // Group items into cooks
              const tableItems = table.items.filter(item => {
                const s = typeof item.status === "number" ? item.status : 
                        item.status === "PENDING" ? 0 : 
                        item.status === "COOKING" ? 1 : 2;
                return s === 0 || s === 1;
              });

              if (tableItems.length === 0) return null;

              return (
                <div 
                  key={table.id}
                  className={`rounded-2xl border flex flex-col justify-between overflow-hidden shadow-sm transition-all duration-300 ${
                    darkMode 
                      ? "bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700" 
                      : "bg-white border-slate-200 hover:shadow-md"
                  }`}
                >
                  {/* Card head: Table and Elapsed totals */}
                  <div className={`p-4 border-b flex justify-between items-center ${
                    darkMode ? "bg-zinc-950 border-zinc-800" : "bg-slate-50"
                  }`}>
                    <div>
                      <h3 className="font-extrabold text-sm uppercase flex items-center gap-1.5" style={{ color: table.id.startsWith("delivery_order_") || table.id === "delivery" || table.isDelivery ? "#f59e0b" : undefined }}>
                        {table.id.startsWith("delivery_order_") || table.id === "delivery" || table.isDelivery
                          ? "Pedido Delivery" 
                          : table.id.startsWith("direct_order_") || table.id === "direct" 
                            ? "Pedido Balcão" 
                            : `Mesa ${table.number}`}
                      </h3>
                      {table.id.startsWith("delivery_order_") || table.id === "delivery" || table.isDelivery ? (
                        <div className="text-[9.5px] text-zinc-400 mt-1 font-mono leading-tight space-y-0.5">
                          <p className="font-bold text-amber-500">Cli: {table.customerName}</p>
                          {table.customerPhone && <p>Tel: {table.customerPhone}</p>}
                          {table.customerAddress && <p className="text-zinc-300 font-sans leading-tight mt-1 bg-amber-500/10 p-1.5 rounded border border-amber-500/20 max-w-[240px] whitespace-normal break-words">End: {table.customerAddress}</p>}
                        </div>
                      ) : (
                        <p className="text-[10px] font-bold text-orange-400 mt-0.5">
                          {table.customerName ? `Cliente: ${table.customerName}` : `Atendente: ${table.waiterId || "Atendente"}`}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => {
                        onUpdateAllItemsInTable(table.id, 2); // set all table items to READY status
                        triggerBell("Todos os Itens", table.customerName || table.number);
                      }}
                      className="px-2.5 py-1.5 bg-green-500 hover:bg-green-600 text-zinc-950 font-extrabold text-[10px] rounded-lg cursor-pointer transition-colors"
                    >
                      Concluir Todos
                    </button>
                  </div>

                  {/* Plates queue detailed view */}
                  <div className="flex-1 p-4 divide-y dark:divide-zinc-800">
                    {tableItems.map((item) => {
                      const itemStatus = typeof item.status === "number" ? item.status : 
                                         item.status === "PENDING" ? 0 : 1;
                      const { label, color } = getStatusLabelAndStyle(item.status);
                      const elapsedMins = getElapsedTimeInMinutes(item.timestamp);
                      const isOvertime = elapsedMins >= (item.name.toLowerCase().includes("cola") || item.name.toLowerCase().includes("chopp") ? 3 : 15);

                      return (
                        <div key={item.id} className="py-3 flex flex-col gap-2.5 first:pt-0 last:pb-0">
                          <div className="flex justify-between items-start gap-1 relative">
                            {/* Warning over-delayed badge line */}
                            {isOvertime && (
                              <div className="absolute -left-4 top-2 w-1.5 h-8 rounded-r bg-red-500 animate-pulse"></div>
                            )}

                            <div className="max-w-[70%] text-left">
                              <p className="font-extrabold text-xs text-zinc-100 dark:text-zinc-200">
                                {item.qty}x {item.name}
                              </p>
                              {item.selectedComplements.length > 0 && (
                                <p className="text-[9px] opacity-60 text-orange-500 mt-0.5">
                                  + {item.selectedComplements.map(c => c.complementName).join(", ")}
                                </p>
                              )}
                              {item.notes && (
                                <p className="text-[9px] font-mono italic text-amber-500 mt-1 pl-1 bg-amber-500/10 rounded border border-amber-500/10">
                                  Obs: {item.notes}
                                </p>
                              )}
                            </div>

                            {/* Elapsed timer ticking */}
                            <div className="flex flex-col items-end shrink-0 gap-1 text-[10px] font-mono">
                              <div className="flex items-center gap-1 opacity-60">
                                <Clock className="w-3.5 h-3.5 shrink-0" />
                                <span>{elapsedMins}m</span>
                              </div>
                              {isOvertime && (
                                <span className="bg-red-500 text-white font-black text-[8px] uppercase px-1 py-0.2 rounded leading-none shrink-0 animate-pulse">
                                  Atrasado!
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Quick Interactive transitions */}
                          <div className="flex justify-between items-center bg-zinc-950/20 dark:bg-zinc-900/40 p-1.5 rounded-lg border dark:border-zinc-800/80">
                            <span className={`text-[9px] uppercase tracking-wider font-extrabold px-2 py-0.5 rounded-md border shrink-0 ${color}`}>
                              {label}
                            </span>

                            <div className="flex gap-1 shrink-0">
                              {itemStatus === 0 ? (
                                <button
                                  onClick={() => onUpdateItemStatusInKDS(table.id, item.id, 1)} // move PENDING -> COOKING
                                  className="text-[9px] font-bold bg-amber-500 text-zinc-950 px-2 py-1 rounded"
                                >
                                  Preparar
                                </button>
                              ) : (
                                <button
                                  onClick={() => {
                                    onUpdateItemStatusInKDS(table.id, item.id, 2); // move COOKING -> READY
                                    triggerBell(item.name, table.number);
                                  }}
                                  className="text-[9px] font-extrabold bg-green-500 text-zinc-950 px-2.5 py-1.5 rounded flex items-center gap-1 hover:bg-green-600 transition-colors"
                                >
                                  <Check className="w-3 h-3" />
                                  <span>Pronto</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
