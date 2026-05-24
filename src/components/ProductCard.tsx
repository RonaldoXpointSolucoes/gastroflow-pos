import React from "react";
import { Plus, HelpCircle } from "lucide-react";
import { Product, TenantConfig } from "../types";

interface ProductCardProps {
  key?: React.Key;
  product: Product;
  selectedTenant: TenantConfig;
  darkMode: boolean;
  onAddProduct: (product: Product) => void;
}

export default function ProductCard({
  product,
  selectedTenant,
  darkMode,
  onAddProduct
}: ProductCardProps) {
  // Use custom colors or safe abstract colors
  const fallbackGradColor = product.catId === "burgers" || product.catId === "sushi" || product.catId === "pizzas"
    ? "from-amber-500/10 to-orange-500/15"
    : product.catId === "bebidas" || product.catId === "cervejas"
      ? "from-sky-500/10 to-blue-500/15"
      : "from-pink-500/10 to-rose-500/15";

  return (
    <div
      onClick={() => onAddProduct(product)}
      className={`group relative rounded-2xl p-4 overflow-hidden cursor-pointer select-none transition-all active:scale-[0.97] border flex flex-col justify-between h-44 ${
        darkMode
          ? "bg-zinc-900/70 hover:bg-zinc-900 border-zinc-800/80 hover:border-zinc-700"
          : "bg-white hover:bg-slate-50 border-slate-100 hover:border-slate-300 hover:shadow-md"
      }`}
    >
      {/* Product Image or Beautiful Abstract Gradient Icon */}
      {product.image ? (
        <div className="absolute right-0 top-0 w-24 h-24 overflow-hidden rounded-bl-3xl opacity-35 dark:opacity-20 group-hover:scale-105 transition-all">
          <img 
            src={product.image} 
            alt={product.name}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      ) : (
        <div className={`absolute right-4 top-4 w-12 h-12 rounded-full bg-gradient-to-tr ${fallbackGradColor} flex items-center justify-center`}>
          <HelpCircle className="w-5 h-5 opacity-40" />
        </div>
      )}

      {/* Product Info */}
      <div className="z-10 relative pr-10 flex flex-col gap-0.5">
        <span className="text-[9px] font-mono opacity-50 uppercase tracking-widest font-bold">
          CODE #{product.sku}
        </span>
        <h3 className={`font-bold text-sm tracking-tight leading-tight mt-0.5 group-hover:text-orange-500 ${
          darkMode ? "text-zinc-100" : "text-zinc-800"
        }`} style={{ color: undefined }}>
          {product.name}
        </h3>
        <p className={`text-[11px] opacity-45 leading-relaxed mt-1 line-clamp-2 max-w-[85%]`}>
          {product.description}
        </p>
      </div>

      {/* Price & Add Indicator */}
      <div className="flex items-center justify-between mt-auto z-10">
        <div className="flex flex-col">
          <span className="text-[8px] uppercase tracking-wider opacity-40">Valor</span>
          <span className="text-sm font-black font-mono tracking-tight" style={{ color: selectedTenant.primaryColor }}>
            {selectedTenant.currency} {product.price.toFixed(2)}
          </span>
        </div>

        {/* Plus button with hover animations */}
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center text-white scale-90 group-hover:scale-100 transition-all shadow-sm"
          style={{ backgroundColor: selectedTenant.primaryColor }}
        >
          <Plus className="w-4 h-4" />
        </div>
      </div>

      {/* Quick Launch Hotkey Banner */}
      {product.keyboardShortcut && (
        <div className={`absolute left-0 top-0 text-[8px] font-bold font-mono px-2 py-0.5 rounded-br-lg ${
          darkMode ? "bg-zinc-800/80 text-zinc-300" : "bg-slate-100 text-slate-500"
        }`}>
          {product.keyboardShortcut}
        </div>
      )}
    </div>
  );
}
