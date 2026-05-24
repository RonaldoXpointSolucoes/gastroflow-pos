import React, { useState } from "react";
import { 
  Trash2, 
  Plus, 
  Minus, 
  Printer, 
  CreditCard, 
  UserPlus, 
  Tag, 
  Check, 
  ShoppingBag, 
  Percent, 
  Wallet,
  X,
  QrCode,
  Truck
} from "lucide-react";
import { 
  Table, 
  Product, 
  OrderItem, 
  OrderItemStatus, 
  TenantConfig 
} from "../types";

interface ActiveComandaProps {
  table: Table | null;
  selectedTenant: TenantConfig;
  darkMode: boolean;
  onUpdateQty: (itemId: string, diff: number) => void;
  onRemoveItem: (itemId: string) => void;
  onCloseAccount: (paymentMethod: "Dinheiro" | "Cartão" | "PIX", discount: number, serviceCharge: number) => void;
  onRequestBillingState: () => void;
  showMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export default function ActiveComanda({
  table,
  selectedTenant,
  darkMode,
  onUpdateQty,
  onRemoveItem,
  onCloseAccount,
  onRequestBillingState,
  showMobileOpen,
  onCloseMobile
}: ActiveComandaProps) {
  const [discountInput, setDiscountInput] = useState<string>("");
  const [customDiscount, setCustomDiscount] = useState<number>(0);
  const [toggleService, setToggleService] = useState<boolean>(true);
  
  // Checkout modal controls
  const [showCheckout, setShowCheckout] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<"Dinheiro" | "Cartão" | "PIX">("Dinheiro");
  const [receivedAmount, setReceivedAmount] = useState<string>("");
  const [splitCount, setSplitCount] = useState<number>(1);
  const [checkoutStep, setCheckoutStep] = useState<"options" | "pix_qr" | "completed">("options");

  // Receipt Modal Control
  const [showPrinter, setShowPrinter] = useState(false);
  const [isPrinting, setIsPrinting] = useState(false);

  if (!table) {
    return (
      <aside className={`hidden lg:flex w-80 lg:w-96 shrink-0 border-l flex-col justify-center items-center p-6 text-center select-none ${
        darkMode ? "border-zinc-800 bg-zinc-950/70 text-zinc-100" : "border-slate-200 bg-white text-slate-800"
      }`}>
        <div className="flex flex-col items-center gap-3 opacity-30">
          <ShoppingBag className="w-12 h-12 stroke-1" />
          <div>
            <h3 className="font-extrabold text-sm uppercase tracking-wider">Nenhuma Mesa Selecionada</h3>
            <p className="text-xs max-w-[200px] mt-1 italic leading-relaxed">
              Clique em qualquer mesa no salão para gerenciar comandas e pagamentos.
            </p>
          </div>
        </div>
      </aside>
    );
  }

  // Calculate Subtotal (base items with selected complements)
  const calculateSubtotal = () => {
    return table.items.reduce((total, item) => {
      const complementsCost = item.selectedComplements.reduce((sum, c) => sum + c.price, 0);
      return total + (item.price + complementsCost) * item.qty;
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const isDelivery = table.id === "delivery" || table.isDelivery;
  const deliveryFee = isDelivery ? (table.customerDeliveryFee || 0) : 0;
  
  // No service charge for delivery orders
  const servicePercent = (!isDelivery && selectedTenant.hasServiceCharge && toggleService) ? selectedTenant.serviceChargePercent : 0;
  const serviceChargeValue = (subtotal * servicePercent) / 100;
  const grandTotal = Math.max(0, subtotal + serviceChargeValue + deliveryFee - customDiscount);

  // Apply discount input
  const handleApplyDiscount = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(discountInput);
    if (!isNaN(val) && val >= 0) {
      setCustomDiscount(val);
    }
  };

  // Action: Print Receipt thermal simulation
  const handlePrintMockReceipt = () => {
    setShowPrinter(true);
    setIsPrinting(true);
    setTimeout(() => {
      setIsPrinting(false);
    }, 1500);
  };

  // Action: Confirm checkout and clear items
  const handleConfirmCheckout = () => {
    onCloseAccount(paymentMethod, customDiscount, isDelivery ? deliveryFee : serviceChargeValue);
    setShowCheckout(false);
    setCustomDiscount(0);
    setDiscountInput("");
    setReceivedAmount("");
    setSplitCount(1);
    setCheckoutStep("options");
  };

  const roundedSplitAmount = grandTotal / Math.max(1, splitCount);
  const calculatedChange = receivedAmount ? Math.max(0, parseFloat(receivedAmount) - grandTotal) : 0;

  return (
    <>
      {/* Mobile Overlay Backdrop */}
      {showMobileOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300" 
          onClick={onCloseMobile}
        />
      )}

      <aside className={`
        ${showMobileOpen ? "fixed inset-y-0 right-0 z-50 w-[85%] max-w-sm shadow-2xl flex" : "hidden lg:flex"}
        lg:relative lg:inset-auto lg:w-80 lg:w-96 lg:z-auto lg:shadow-none lg:border-l
        shrink-0 flex flex-col justify-between overflow-hidden transition-all duration-300 ${
          darkMode ? "border-zinc-800 bg-zinc-950 text-zinc-100" : "border-slate-200 bg-white text-slate-800"
        }
      `}>
        {/* Header Comanda Details */}
        <div className="p-4 border-b shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
            <div>
              <h2 className="font-black text-sm uppercase tracking-wider">
                {table.id === "direct" ? "Venda Direta" : table.id === "delivery" || table.isDelivery ? "Delivery (Entrega)" : `Mesa ${table.number}`}
              </h2>
              {table.id === "direct" ? (
                <p className="text-[10.5px] font-extrabold text-orange-500 tracking-wide uppercase">
                  {table.customerName ? `Cliente: ${table.customerName}` : "Cliente não identificado"}
                </p>
              ) : table.id === "delivery" || table.isDelivery ? (
                <div className="space-y-0.5">
                  <p className="text-[10.5px] font-extrabold text-amber-500 tracking-wide uppercase">
                    {table.customerName ? `Cliente: ${table.customerName}` : "Sem cliente selecionado"}
                  </p>
                  {table.customerPhone && (
                    <p className="text-[9.5px] font-mono opacity-60 block">Tel: {table.customerPhone}</p>
                  )}
                  {table.customerAddress && (
                    <p className="text-[9.5px] font-mono opacity-60 leading-tight block truncate max-w-[200px]">
                      End: {table.customerAddress}
                    </p>
                  )}
                </div>
              ) : table.customerName ? (
                <p className="text-[10.5px] font-extrabold text-orange-500 tracking-wide uppercase">
                  Cliente: {table.customerName}
                </p>
              ) : (
                <p className="text-[10px] opacity-50 font-mono">Atendente: {table.waiterId || "Atendente POS"}</p>
              )}
            </div>
          </div>

          {/* Change Account State Trigger / Close controls */}
          <div className="flex items-center gap-2">
            {table.id !== "direct" && table.id !== "delivery" && table.status !== "BILLING" && table.items.length > 0 && (
              <button 
                onClick={onRequestBillingState}
                className={`text-[10px] font-extrabold uppercase px-2.5 py-1.5 rounded-lg border hover:opacity-85 transition-all outline-none select-none ${
                  darkMode ? "border-zinc-800 hover:bg-zinc-900" : "border-slate-200 hover:bg-slate-50 bg-white"
                }`}
              >
                Pedir Conta
              </button>
            )}
            {onCloseMobile && (
              <button
                onClick={onCloseMobile}
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-900 lg:hidden"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

      {/* Comanda Items List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
        {table.items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-35 italic text-xs py-12 gap-2 select-none">
            <ShoppingBag className="w-8 h-8 opacity-40 mx-auto" />
            <p>Comanda vazia.</p>
            <p className="text-[10px]">Lançe itens selecionando os produtos centrais.</p>
          </div>
        ) : (
          table.items.map((item) => {
            const complementsCost = item.selectedComplements.reduce((sum, c) => sum + c.price, 0);
            const finalItemPrice = item.price + complementsCost;

            return (
              <div 
                key={item.id}
                className={`p-3 rounded-xl border flex flex-col justify-between gap-1.5 transition-all ${
                  darkMode ? "bg-zinc-900/45 border-zinc-900 hover:bg-zinc-900/70" : "bg-slate-50 border-slate-100 hover:bg-slate-100/50"
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="space-y-0.5">
                    <p className="font-bold text-xs tracking-tight leading-tight">{item.name}</p>
                    {item.selectedComplements.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.selectedComplements.map((c, i) => (
                          <span 
                            key={i} 
                            className="text-[8px] px-1.5 py-0.5 rounded-full font-semibold font-mono border dark:border-zinc-800 bg-opacity-10 truncate"
                            style={{ color: selectedTenant.primaryColor, borderColor: `${selectedTenant.primaryColor}20` }}
                          >
                            +{c.complementName} (+{selectedTenant.currency} {c.price.toFixed(2)})
                          </span>
                        ))}
                      </div>
                    )}
                    {item.notes && (
                      <p className="text-[10px] text-amber-500 font-mono italic mt-1 bg-amber-500/10 dark:bg-amber-500/5 py-0.5 px-1.5 rounded-md border border-amber-500/10">
                        Obs: {item.notes}
                      </p>
                    )}
                  </div>
                  
                  {/* Cancel Item trash */}
                  <button 
                    onClick={() => onRemoveItem(item.id)}
                    className="opacity-40 hover:opacity-100 text-red-500 transition-all pt-0.5"
                    title="Remover Item"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex justify-between items-center pt-2 border-t dark:border-zinc-800/80 border-dashed">
                  <span className="text-[10px] font-mono opacity-50">
                    {selectedTenant.currency} {finalItemPrice.toFixed(2)} / un
                  </span>

                  {/* Qty controller adjustments */}
                  <div className={`flex items-center gap-2 rounded-lg p-0.5 ${
                    darkMode ? "bg-zinc-950" : "bg-white border shadow-sm"
                  }`}>
                    <button 
                      onClick={() => onUpdateQty(item.id, -1)}
                      className="p-1 rounded hover:bg-red-500 hover:text-white transition-colors"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-[11px] font-extrabold w-4 text-center">{item.qty}</span>
                    <button 
                      onClick={() => onUpdateQty(item.id, 1)}
                      className="p-1 rounded hover:bg-green-500 hover:text-white transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bill summary calculator & actions */}
      <div className={`p-4 space-y-3.5 border-t shrink-0 ${
        darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-slate-50 border-slate-200"
      }`}>
        <div className="space-y-1.5 text-xs text-left">
          {/* Subtotal */}
          <div className="flex justify-between text-xs font-medium opacity-60">
            <span>Subtotal Consumido</span>
            <span className="font-mono">{selectedTenant.currency} {subtotal.toFixed(2)}</span>
          </div>

          {/* Service Charge setup */}
          {!isDelivery && selectedTenant.hasServiceCharge && (
            <div className="flex justify-between items-center opacity-70">
              <div className="flex items-center gap-1.5">
                <Percent className="w-3.5 h-3.5 opacity-60 text-emerald-500" />
                <span className="font-medium">Taxa Serviço {selectedTenant.serviceChargePercent}%</span>
                <input 
                  type="checkbox" 
                  checked={toggleService} 
                  onChange={(e) => setToggleService(e.target.checked)} 
                  className="cursor-pointer ml-1 text-orange-500 rounded focus:ring-orange-500"
                />
              </div>
              <span className="font-mono text-emerald-500 font-bold">
                {selectedTenant.currency} {serviceChargeValue.toFixed(2)}
              </span>
            </div>
          )}

          {/* Delivery Fee setup */}
          {isDelivery && (
            <div className="flex justify-between items-center opacity-70">
              <div className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-amber-500 animation-pulse" />
                <span className="font-bold text-amber-500">Taxa de Entrega</span>
              </div>
              <span className="font-mono text-amber-500 font-bold">
                {selectedTenant.currency} {deliveryFee.toFixed(2)}
              </span>
            </div>
          )}

          {/* Custom Discount Applier */}
          <div className="flex justify-between items-center py-1">
            <div className="flex items-center gap-1 select-none">
              <Tag className="w-3.5 h-3.5 text-amber-500" />
              <span className="font-medium opacity-70">Desconto manual</span>
            </div>
            {customDiscount > 0 ? (
              <div className="flex items-center gap-2">
                <span className="text-red-500 font-bold font-mono">
                  -{selectedTenant.currency} {customDiscount.toFixed(2)}
                </span>
                <button 
                  onClick={() => setCustomDiscount(0)}
                  className="w-4 h-4 rounded-full bg-red-400 text-white flex items-center justify-center text-[10px]"
                >
                  ×
                </button>
              </div>
            ) : (
              <form onSubmit={handleApplyDiscount} className="flex items-center gap-1.5 max-w-[130px]">
                <input 
                  type="text" 
                  placeholder="R$ Desc" 
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                  className={`w-full py-0.5 px-1.5 outline-none rounded text-[10px] font-mono text-right border ${
                    darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200"
                  }`}
                />
                <button 
                  type="submit" 
                  className="px-2 py-0.5 bg-zinc-800 text-white text-[10px] font-bold rounded-md"
                >
                  OK
                </button>
              </form>
            )}
          </div>

          {/* grandTotal */}
          <div className="flex justify-between items-end pt-2 border-t dark:border-zinc-800 border-dashed">
            <span className="text-xs font-bold uppercase tracking-wider opacity-60">Total Líquido</span>
            <span className="text-xl font-black font-mono tracking-tight" style={{ color: selectedTenant.primaryColor }}>
              {selectedTenant.currency} {grandTotal.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Quick printable receipt triggers & closure checkout buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={handlePrintMockReceipt}
            disabled={table.items.length === 0}
            className={`py-2 px-3 rounded-lg flex items-center justify-center gap-2 text-xs font-bold border transition-all select-none ${
              darkMode 
                ? "border-zinc-800 hover:bg-zinc-900 text-zinc-200" 
                : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
            } disabled:opacity-40 disabled:pointer-events-none`}
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir Conta</span>
          </button>

          <button 
            disabled={table.items.length === 0}
            onClick={() => setShowCheckout(true)}
            className="py-2.5 px-3 rounded-xl flex items-center justify-center gap-2 text-xs font-black text-white select-none transition-all active:scale-95 disabled:opacity-30 disabled:pointer-events-none"
            style={{ backgroundColor: selectedTenant.primaryColor }}
          >
            <CreditCard className="w-4 h-4" />
            <span>Confirmar Pgto</span>
          </button>
        </div>
      </div>

      {/* MODAL 1: Checkout & payments wizard */}
      {showCheckout && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`w-full max-w-md rounded-2xl border p-6 flex flex-col gap-5 ${
            darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200 text-slate-900"
          }`}>
            <div className="flex justify-between items-center">
              <h3 className="font-extrabold text-base tracking-tight select-none">Fechamento de Conta</h3>
              <button 
                onClick={() => setShowCheckout(false)} 
                className="p-1 rounded-full dark:hover:bg-zinc-900 hover:bg-slate-100"
              >
                <X className="w-5 h-5 opacity-60" />
              </button>
            </div>

            {checkoutStep === "options" ? (
              <>
                <div className="text-center py-2 space-y-1">
                  <p className="text-xs opacity-50 uppercase tracking-widest font-bold">
                    {table.id === "direct" ? "Total do Balcão" : table.id === "delivery" || table.isDelivery ? "Total do Delivery" : `Total da Mesa ${table.number}`}
                  </p>
                  <p className="text-3xl font-black font-mono tracking-tight text-orange-500" style={{ color: selectedTenant.primaryColor }}>
                    {selectedTenant.currency} {grandTotal.toFixed(2)}
                  </p>
                </div>

                {/* Split bills calculator options */}
                <div className={`p-4 rounded-xl border flex flex-col gap-2.5 ${
                  darkMode ? "bg-zinc-900/40 border-zinc-800" : "bg-slate-50 border-slate-100"
                }`}>
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold opacity-70 flex items-center gap-1.5">
                      <UserPlus className="w-4 h-4 opacity-70" />
                      Dividir conta por pessoas:
                    </span>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setSplitCount(Math.max(1, splitCount - 1))}
                        className="w-6 h-6 rounded bg-zinc-800 text-white flex items-center justify-center text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="text-sm font-bold w-4 text-center">{splitCount}</span>
                      <button 
                        onClick={() => setSplitCount(splitCount + 1)}
                        className="w-6 h-6 rounded bg-zinc-800 text-white flex items-center justify-center text-xs font-bold"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  {splitCount > 1 && (
                    <div className="flex justify-between items-center pt-2 border-t border-dashed dark:border-zinc-800 text-xs font-extrabold">
                      <span className="opacity-60">Valor por pessoa:</span>
                      <span className="font-mono text-orange-400">
                        {selectedTenant.currency} {roundedSplitAmount.toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Select payment method */}
                <div className="space-y-2">
                  <label className="text-[10px] font-bold opacity-40 uppercase tracking-wider block">Forma de Pagamento</label>
                  <div className="grid grid-cols-3 gap-2">
                    {["Dinheiro", "Cartão", "PIX"].map((method) => {
                      const isActive = paymentMethod === method;
                      return (
                        <button
                          key={method}
                          onClick={() => setPaymentMethod(method as any)}
                          type="button"
                          className={`py-3.5 rounded-xl border font-bold flex flex-col items-center justify-center gap-1.5 text-xs transition-all ${
                            isActive
                              ? "bg-orange-600/10 border-orange-500 font-extrabold"
                              : "border-slate-200 dark:border-zinc-800/80 hover:bg-slate-50 dark:hover:bg-zinc-900/50"
                          }`}
                          style={isActive ? { borderColor: selectedTenant.primaryColor, color: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
                        >
                          {method === "Dinheiro" && <Wallet className="w-4 h-4 opacity-80" />}
                          {method === "Cartão" && <Percent className="w-4 h-4 opacity-80" />}
                          {method === "PIX" && <QrCode className="w-4 h-4 opacity-80" />}
                          <span>{method}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Dinheiro cash calculation details */}
                {paymentMethod === "Dinheiro" && (
                  <div className="space-y-1.5 animate-fadeIn">
                    <label className="text-[10px] font-bold opacity-40 uppercase tracking-wider block">Valor Recebido</label>
                    <div className="flex gap-2.5">
                      <input 
                        type="text" 
                        placeholder="R$ Valor recebido pelo cliente"
                        value={receivedAmount}
                        onChange={(e) => setReceivedAmount(e.target.value)}
                        className={`flex-1 p-2.5 outline-none font-mono rounded-xl border text-sm text-right ${
                          darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-200"
                        }`}
                      />
                      <button 
                        type="button" 
                        onClick={() => setReceivedAmount(grandTotal.toString())}
                        className="px-3.5 py-1.5 bg-zinc-800 text-white rounded-lg text-xs font-bold"
                      >
                        Exato
                      </button>
                    </div>
                    {receivedAmount && (
                      <div className="flex justify-between items-center text-xs font-bold text-teal-500 pt-1">
                        <span>Troco ao cliente:</span>
                        <span className="font-mono">{selectedTenant.currency} {calculatedChange.toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Checkout Next Trigger */}
                <button
                  type="button"
                  onClick={() => {
                    if (paymentMethod === "PIX") {
                      setCheckoutStep("pix_qr");
                    } else {
                      handleConfirmCheckout();
                    }
                  }}
                  className="w-full py-4 text-white text-xs font-extrabold uppercase tracking-widest rounded-xl transition-all shadow-md mt-2"
                  style={{ backgroundColor: selectedTenant.primaryColor }}
                >
                  {table.id === "direct" ? "Finalizar e Concluir Venda" : table.id === "delivery" || table.isDelivery ? "Finalizar e Despachar Delivery" : "Finalizar e Baixar Mesa"}
                </button>
              </>
            ) : (
              /* PIX Dynamic Qrcode Screen */
              <div className="flex flex-col items-center text-center gap-4 py-4 animate-fadeIn">
                <div className="relative p-4 bg-white rounded-2xl shadow-sm border">
                  {/* Dynamic PIX QR Code simulator */}
                  <div className="w-48 h-48 bg-zinc-100 flex items-center justify-center text-zinc-800 font-extrabold border relative border-spacing-8">
                    <QrCode className="w-40 h-40 stroke-[1.5] text-zinc-950" />
                    <div className="absolute inset-0 m-auto w-12 h-12 rounded-xl bg-green-500 border-4 border-white flex items-center justify-center text-white font-extrabold text-[10px] shadow">
                      PIX
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 max-w-[280px]">
                  <h4 className="font-extrabold text-sm text-green-500">Aguardando Pagamento Pix</h4>
                  <p className="text-xs opacity-50">
                    O QR Code foi gerado com o valor de <span className="font-mono font-bold text-zinc-100 dark:text-zinc-200">{selectedTenant.currency} {grandTotal.toFixed(2)}</span>.
                  </p>
                  <p className="text-[10px] italic opacity-40">
                    Sincronização ao vivo de rede detecta a compensação do PIX automaticamente...
                  </p>
                </div>

                <div className="mt-4 flex gap-2 w-full">
                  <button
                    type="button"
                    onClick={() => setCheckoutStep("options")}
                    className="flex-1 py-3 border rounded-xl font-bold text-xs"
                  >
                    Voltar
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmCheckout}
                    className="flex-1 py-3 text-white font-black text-xs uppercase tracking-wider rounded-xl cursor-default"
                    style={{ backgroundColor: selectedTenant.primaryColor }}
                  >
                    Simular Aprovação
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL 2: 80mm ESC/POS Thermal Printer simulation */}
      {showPrinter && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex flex-col h-[520px]">
            {/* Simulation device title banner */}
            <div className="bg-zinc-900 px-4 py-3 border-b border-zinc-800 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-orange-500" />
                <span className="text-xs font-bold font-mono text-zinc-200">Emulador Impressora 80mm</span>
              </div>
              <button 
                onClick={() => setShowPrinter(false)}
                className="text-zinc-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Simulated Receipt feed area */}
            <div className="flex-1 overflow-y-auto bg-zinc-900/40 p-6 flex justify-center items-start">
              {isPrinting ? (
                <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                  <span className="animate-spin text-orange-500 font-black">⚙️</span>
                  <p className="text-xs font-mono text-zinc-400 animate-pulse">
                    Transmitindo ESC/POS via TCP Raw...
                  </p>
                </div>
              ) : (
                <div className="w-full max-w-[280px] bg-white text-zinc-950 p-4 font-mono text-[9px] leading-relaxed shadow-lg rounded border border-slate-300">
                  <div className="text-center space-y-0.5 pb-2.5 border-b border-dashed border-slate-400">
                    <p className="font-black text-xs uppercase tracking-tighter">{selectedTenant.brandName}</p>
                    <p className="text-[8px] opacity-75">CNPJ: 54.120.312/0001-90</p>
                    <p className="text-[8px] opacity-75">SaaS ID: {selectedTenant.id.toUpperCase()}</p>
                    <p className="text-[8px]">--------------------------------</p>
                    <p className="font-extrabold uppercase">
                      {table.id === "direct" ? "Extrato de Venda Direta" : table.id === "delivery" || table.isDelivery ? "Extrato de Delivery" : `Extrato de Mesa Nº ${table.number}`}
                    </p>
                    {table.customerName && (
                      <div className="text-left font-black uppercase text-zinc-900 border-b border-dashed border-slate-300 pb-1.5 pt-1 space-y-0.5">
                        <p className="text-[8px]">CLIENTE: {table.customerName}</p>
                        {table.customerPhone && <p className="text-[7.5px] opacity-80 font-mono">TEL: {table.customerPhone}</p>}
                        {table.customerAddress && <p className="text-[7.5px] opacity-85 font-mono leading-tight whitespace-normal break-words">END: {table.customerAddress}</p>}
                      </div>
                    )}
                    <p className="text-[8px] opacity-60">Emissão: {new Date().toLocaleTimeString()}</p>
                  </div>

                  <div className="py-2.5 space-y-2 border-b border-dashed border-slate-400">
                    <div className="flex justify-between font-bold">
                      <span>Item</span>
                      <span>Qtd × Vlr</span>
                    </div>
                    {table.items.map((item, idx) => {
                      const complementsCost = item.selectedComplements.reduce((sum, c) => sum + c.price, 0);
                      const unitPrice = item.price + complementsCost;
                      return (
                        <div key={idx} className="space-y-0.5">
                          <div className="flex justify-between">
                            <span className="truncate max-w-[170px] font-bold">{item.name}</span>
                            <span>{item.qty} × {unitPrice.toFixed(2)}</span>
                          </div>
                          {item.selectedComplements.map((c, i) => (
                            <p key={i} className="text-[8px] opacity-75 pl-1.5">+ {c.complementName} (+{c.price.toFixed(2)})</p>
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  {/* Calculations receipts */}
                  <div className="py-2.5 space-y-1 border-b border-dashed border-slate-400 text-right">
                    <div className="flex justify-between">
                      <span>Subtotal Consumido:</span>
                      <span>{selectedTenant.currency} {subtotal.toFixed(2)}</span>
                    </div>
                    {!isDelivery && selectedTenant.hasServiceCharge && (
                      <div className="flex justify-between font-bold text-slate-800">
                        <span>Serviço ({selectedTenant.serviceChargePercent}%):</span>
                        <span>{selectedTenant.currency} {serviceChargeValue.toFixed(2)}</span>
                      </div>
                    )}
                    {isDelivery && (
                      <div className="flex justify-between font-bold text-amber-600">
                        <span>Taxa de Entrega:</span>
                        <span>{selectedTenant.currency} {deliveryFee.toFixed(2)}</span>
                      </div>
                    )}
                    {customDiscount > 0 && (
                      <div className="flex justify-between text-red-600">
                        <span>Desconto manual:</span>
                        <span>-{selectedTenant.currency} {customDiscount.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-black text-xs pt-1 border-t border-slate-300">
                      <span>VALOR TOTAL GERAL:</span>
                      <span>{selectedTenant.currency} {grandTotal.toFixed(2)}</span>
                    </div>
                  </div>

                  <div className="text-center pt-3 space-y-1 opacity-75">
                    <p className="font-bold">Agradecemos a Preferência!</p>
                    <p className="text-[7px]">Sistemas GastroFlow POS - Versão Cloud PWA</p>
                    {/* Simulated visual bar-code */}
                    <div className="w-full h-5 bg-zinc-950 mt-2 flex items-center justify-between px-2 text-white font-mono text-[6px]">
                      ||| ||||||| ||| ||| |||||| | || |||||
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* printer footer simulated actions */}
            <div className="bg-zinc-900 p-4 border-t border-zinc-800 flex justify-end gap-2 shrink-0">
              <button
                onClick={() => setShowPrinter(false)}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold"
              >
                Fechar
              </button>
              <button
                onClick={() => {
                  setIsPrinting(true);
                  setTimeout(() => setIsPrinting(false), 900);
                }}
                className="px-4 py-2 rounded-xl text-white text-xs font-bold"
                style={{ backgroundColor: selectedTenant.primaryColor }}
              >
                Alimentar Bobina (Feed)
              </button>
            </div>
          </div>
        </div>
      )}
      </aside>
    </>
  );
}
