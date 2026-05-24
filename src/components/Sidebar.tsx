import React from "react";
import { 
  LayoutDashboard, 
  ChefHat, 
  TrendingUp, 
  Settings, 
  Sun, 
  Moon, 
  Database, 
  Wifi, 
  ShoppingBag,
  Store,
  LogOut,
  Boxes,
  Package
} from "lucide-react";
import { TenantConfig } from "../types";

interface SidebarProps {
  currentView: "tables" | "pos" | "kds" | "reports" | "config" | "inventory";
  setView: (view: "tables" | "pos" | "kds" | "reports" | "config" | "inventory") => void;
  darkMode: boolean;
  setDarkMode: (dark: boolean) => void;
  tenants: TenantConfig[];
  selectedTenant: TenantConfig;
  setSelectedTenant: (tenant: TenantConfig) => void;
  isConnected: boolean;
  user?: any;
  onLogout?: () => void;
}

export default function Sidebar({
  currentView,
  setView,
  darkMode,
  setDarkMode,
  tenants,
  selectedTenant,
  setSelectedTenant,
  isConnected,
  user,
  onLogout
}: SidebarProps) {
  return (
    <aside className={`hidden md:flex md:w-20 lg:w-64 flex-col border-r shrink-0 transition-all ${
      darkMode ? "border-zinc-800 bg-zinc-950 text-zinc-100" : "border-slate-200 bg-white text-slate-800"
    }`}>
      {/* Brand Logo & SaaS Tenant Selector */}
      <div className="p-4 lg:p-6 border-b shrink-0 flex flex-col gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold transition-all shadow-md select-none"
               style={{ backgroundColor: selectedTenant.primaryColor, boxShadow: `0 4px 12px ${selectedTenant.primaryColor}40` }}>
            GF
          </div>
          <div className="hidden lg:block">
            <h1 className="font-extrabold text-base tracking-tight leading-tight">GastroFlow</h1>
            <span className="text-[10px] font-mono opacity-50 uppercase tracking-widest">SaaS Engine v1.8</span>
          </div>
        </div>

        {/* Tenant Config Display Estático (Segurança SaaS) */}
        <div className="mt-2 hidden lg:block">
          <label className="text-[9px] font-black uppercase opacity-40 tracking-wider mb-1 block">
            Estabelecimento Ativo
          </label>
          <div className={`flex items-center gap-2.5 p-2 rounded-xl border ${
            darkMode ? "bg-zinc-900/40 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
          }`}>
            <Store className="w-4.5 h-4.5 opacity-70 shrink-0" style={{ color: selectedTenant.primaryColor }} />
            <div className="flex-1 truncate">
              <p className="text-xs font-bold truncate leading-none">{selectedTenant.brandName}</p>
              <span className="text-[8.5px] font-mono opacity-50 uppercase tracking-widest">SaaS ID: {selectedTenant.id.substring(0, 8)}...</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation menu */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {/* Seating / Table Map View */}
        <button
          onClick={() => setView("tables")}
          className={`w-full rounded-xl p-3 flex flex-col lg:flex-row items-center gap-3 transition-all select-none ${
            currentView === "tables"
              ? "bg-zinc-800/10 text-orange-500 font-semibold"
              : `hover:${darkMode ? "bg-zinc-900 text-white" : "bg-slate-100/80 text-slate-900"}`
          }`}
          style={currentView === "tables" ? { color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
          title="Salão de Mesas"
        >
          <LayoutDashboard className="w-5 h-5 shrink-0" />
          <span className="text-[10px] lg:text-sm font-medium tracking-wide">Mapa de Mesas</span>
        </button>

        {/* PDV Launch View */}
        <button
          onClick={() => setView("pos")}
          className={`w-full rounded-xl p-3 flex flex-col lg:flex-row items-center gap-3 transition-all select-none ${
            currentView === "pos"
              ? "bg-zinc-800/10 text-orange-500 font-semibold"
              : `hover:${darkMode ? "bg-zinc-900 text-white" : "bg-slate-100/80 text-slate-900"}`
          }`}
          style={currentView === "pos" ? { color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
          title="Terminal de Vendas POS"
        >
          <ShoppingBag className="w-5 h-5 shrink-0" />
          <span className="text-[10px] lg:text-sm font-medium tracking-wide">PDV Lançamentos</span>
        </button>

        {/* KDS (Kitchen Display System) */}
        <button
          onClick={() => setView("kds")}
          className={`w-full rounded-xl p-3 flex flex-col lg:flex-row items-center gap-3 transition-all select-none ${
            currentView === "kds"
              ? "bg-zinc-800/10 text-orange-500 font-semibold"
              : `hover:${darkMode ? "bg-zinc-900 text-white" : "bg-slate-100/80 text-slate-900"}`
          }`}
          style={currentView === "kds" ? { color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
          title="Cozinha (KDS)"
        >
          <ChefHat className="w-5 h-5 shrink-0" />
          <span className="text-[10px] lg:text-sm font-medium tracking-wide">Cozinha (KDS)</span>
        </button>

        {/* Módulo de Estoque e Produção (GastroFlow Pro) */}
        <button
          onClick={() => setView("inventory")}
          className={`w-full rounded-xl p-3 flex flex-col lg:flex-row items-center gap-3 transition-all select-none ${
            currentView === "inventory"
              ? "bg-zinc-800/10 text-orange-500 font-semibold"
              : `hover:${darkMode ? "bg-zinc-900 text-white" : "bg-slate-100/80 text-slate-900"}`
          }`}
          style={currentView === "inventory" ? { color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
          title="Gestão de Estoque e Ficha Técnica"
        >
          <Boxes className="w-5 h-5 shrink-0" />
          <span className="text-[10px] lg:text-sm font-medium tracking-wide">Estoque & Ficha</span>
        </button>

        {/* Analytics / Reports View */}
        <button
          onClick={() => setView("reports")}
          className={`w-full rounded-xl p-3 flex flex-col lg:flex-row items-center gap-3 transition-all select-none ${
            currentView === "reports"
              ? "bg-zinc-800/10 text-orange-500 font-semibold"
              : `hover:${darkMode ? "bg-zinc-900 text-white" : "bg-slate-100/80 text-slate-900"}`
          }`}
          style={currentView === "reports" ? { color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
          title="Relatórios Financeiros"
        >
          <TrendingUp className="w-5 h-5 shrink-0" />
          <span className="text-[10px] lg:text-sm font-medium tracking-wide">Relatórios</span>
        </button>

        {/* Config Settings View */}
        <button
          onClick={() => setView("config")}
          className={`w-full rounded-xl p-3 flex flex-col lg:flex-row items-center gap-3 transition-all select-none ${
            currentView === "config"
              ? "bg-zinc-800/10 text-orange-500 font-semibold"
              : `hover:${darkMode ? "bg-zinc-900 text-white" : "bg-slate-100/80 text-slate-900"}`
          }`}
          style={currentView === "config" ? { color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
          title="Configurações e Temas"
        >
          <Settings className="w-5 h-5 shrink-0" />
          <span className="text-[10px] lg:text-sm font-medium tracking-wide">Configurações</span>
        </button>
      </nav>

      {/* Bottom utilities & Connection Ticker status */}
      <div className="p-3 border-t shrink-0 flex flex-col gap-2.5">
        {/* Connection status card */}
        <div className={`p-2 rounded-lg hidden lg:flex items-center gap-2.5 text-xs font-mono select-none ${
          darkMode ? "bg-zinc-900/60" : "bg-slate-50"
        }`}>
          <div className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              isConnected ? "bg-green-400" : "bg-red-400"
            }`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${
              isConnected ? "bg-green-500" : "bg-red-500"
            }`}></span>
          </div>
          <div className="flex-1 truncate">
            <div className="flex justify-between">
              <span className="opacity-60 text-[9px] uppercase tracking-wider">Servidor Local</span>
              <span className="opacity-90 font-semibold text-[9px]">9100/TCP</span>
            </div>
            <p className="opacity-50 text-[9px] truncate">
              {isConnected ? "Sincronizado" : "Desconectado"}
            </p>
          </div>
        </div>

        {/* Botão de Logout Corporativo */}
        {onLogout && (
          <button
            onClick={onLogout}
            className={`w-full rounded-xl p-2.5 flex items-center justify-center lg:justify-start gap-3 transition-all select-none border border-transparent hover:border-red-500/20 hover:bg-red-500/5 text-zinc-400 hover:text-red-500`}
            title="Sair do Terminal"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span className="text-[10px] lg:text-sm font-semibold tracking-wide hidden lg:block">Sair do Terminal</span>
          </button>
        )}

        {/* Theme Toggler Buttons */}
        <div className={`p-1 rounded-xl flex items-center gap-1 ${
          darkMode ? "bg-zinc-900" : "bg-slate-100"
        }`}>
          <button
            onClick={() => setDarkMode(false)}
            className={`flex-1 py-1.5 flex items-center justify-center rounded-lg transition-all ${
              !darkMode ? "bg-white text-orange-500 shadow-sm" : "text-zinc-400 hover:text-white"
            }`}
            title="Tema Claro"
          >
            <Sun className="w-4 h-4" />
          </button>
          <button
            onClick={() => setDarkMode(true)}
            className={`flex-1 py-1.5 flex items-center justify-center rounded-lg transition-all ${
              darkMode ? "bg-zinc-800 text-orange-500 shadow-sm" : "text-slate-500 hover:text-slate-800"
            }`}
            title="Tema Escuro"
          >
            <Moon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
