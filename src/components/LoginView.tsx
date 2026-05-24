import React, { useState } from "react";
import { 
  Lock, 
  Mail, 
  Store, 
  ArrowRight, 
  ChefHat, 
  AlertCircle, 
  Sparkles, 
  CheckCircle2, 
  Building2,
  Sliders
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithGoogle,
  sendPasswordResetEmail,
  setDoc, 
  doc, 
  db,
  collection,
  auth
} from "../firebase";
import { TenantConfig, Table, TableStatus, Category, Product } from "../types";
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from "../data";

// Função reativa para povoar o Firestore real com todas as categorias e produtos correspondentes
async function seedTenantData(tenantId: string, brandName: string) {
  const lowerBrand = brandName.toLowerCase();
  let brandType: "gastroburguer" | "sushiflow" | "pizzariarustica" = "gastroburguer";
  
  if (
    lowerBrand.includes("sushi") || 
    lowerBrand.includes("temaki") || 
    lowerBrand.includes("oriental") || 
    lowerBrand.includes("japa")
  ) {
    brandType = "sushiflow";
  } else if (
    lowerBrand.includes("pizza") || 
    lowerBrand.includes("pizzaria") || 
    lowerBrand.includes("massa") || 
    lowerBrand.includes("rustica")
  ) {
    brandType = "pizzariarustica";
  }

  const cats = INITIAL_CATEGORIES[brandType] || [];
  const prods = INITIAL_PRODUCTS[brandType] || [];

  // 1. Salva as Categorias no Firestore
  for (const cat of cats) {
    await setDoc(doc(db, `categories_${tenantId}`, cat.id), cat);
  }

  // 2. Salva os Produtos no Firestore
  for (const prod of prods) {
    await setDoc(doc(db, `products_${tenantId}`, prod.id), prod);
  }

  // 3. Cria as 12 Mesas padrão no Firestore
  for (let i = 1; i <= 12; i++) {
    const padded = String(i).padStart(2, "0");
    const tableObj: Table = {
      id: padded,
      number: padded,
      status: TableStatus.IDLE,
      items: []
    };
    await setDoc(doc(db, `tables_${tenantId}`, padded), tableObj);
  }
}

interface LoginViewProps {
  onLoginSuccess: (user: any) => void;
  darkMode: boolean;
}

export default function LoginView({ onLoginSuccess, darkMode }: LoginViewProps) {
  const [mode, setMode] = useState<"login" | "register" | "forgot_password">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  
  // Cadastro SaaS Fields
  const [cnpj, setCnpj] = useState("");
  const [cnpjLoading, setCnpjLoading] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [brandName, setBrandName] = useState("");
  const [primaryColor, setPrimaryColor] = useState("#f97316"); // Laranja por padrão
  const [hasServiceCharge, setHasServiceCharge] = useState(true);
  const [serviceChargePercent, setServiceChargePercent] = useState("10");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Máscara e Busca de CNPJ via API Pública (BrasilAPI)
  const handleCnpjChange = async (val: string) => {
    const digits = val.replace(/\D/g, "");
    let formatted = digits;
    
    // Máscara 00.000.000/0000-00
    if (digits.length > 2) formatted = `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length > 5) formatted = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length > 8) formatted = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    if (digits.length > 12) formatted = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12, 14)}`;
    
    setCnpj(formatted.slice(0, 18));

    // Se completou os 14 dígitos limpos, busca os dados corporativos
    if (digits.length === 14) {
      setCnpjLoading(true);
      setError(null);
      try {
        const res = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
        if (!res.ok) throw new Error("CNPJ não localizado na base nacional.");
        const data = await res.json();
        
        // Auto-povoar campos Razão Social e Nome Fantasia
        if (data.razao_social) {
          setCompanyName(data.razao_social);
        }
        if (data.nome_fantasia) {
          setBrandName(data.nome_fantasia);
        } else if (data.razao_social) {
          // Limpa termos jurídicos comuns para criar um nome fantasia bonito
          const cleanName = data.razao_social
            .replace(/LTDA|LTD|S\.A\.|SA|ME|EPP|EIRELI/gi, "")
            .trim();
          setBrandName(cleanName);
        }
      } catch (err: any) {
        console.error(err);
        setError("Não foi possível localizar os dados do CNPJ na base. Digite os dados manualmente.");
      } finally {
        setCnpjLoading(false);
      }
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithGoogle(auth);
      const user = result.user;

      // Se não estiver usando mock (Firebase Real), fazemos onboarding de 1 clique
      if (!usingMock && user) {
        const { getDoc } = await import("firebase/firestore");
        const userDocRef = doc(db, "users", user.uid);
        const userDocSnap = await getDoc(userDocRef);

        if (!userDocSnap.exists()) {
          // Novo usuário Google no Firebase real!
          const tenantId = "tenant_google_" + Date.now();
          const cleanDisplayName = user.displayName || user.email?.split("@")[0] || "Google User";

          const newTenant = {
            id: tenantId,
            name: `${cleanDisplayName} LTDA`,
            brandName: `🍔 ${cleanDisplayName} Cafe`,
            primaryColor: "#4285f4",
            hasServiceCharge: true,
            serviceChargePercent: 10,
            currency: "R$",
            cnpj: "00.000.000/0000-00" // CNPJ padrão para onboarding Google
          };

          // 1. Cria o Tenant corporativo no Firestore
          await setDoc(doc(db, "tenants", tenantId), newTenant);

          // 2. Cria o perfil do usuário associado ao tenant
          await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: user.email,
            tenantId: tenantId,
            role: "admin"
          });

          // 3. Povoamento automático de todos os produtos do cardápio correspondente no Firestore real
          await seedTenantData(tenantId, newTenant.brandName);

          // Atribui o tenantId recém-criado para sessões em memória
          user.tenantId = tenantId;
        } else {
          // Usuário já cadastrado, lemos o tenantId do perfil dele
          const userData = userDocSnap.data();
          if (userData) {
            user.tenantId = userData.tenantId;
          }
        }
      }

      onLoginSuccess(user);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro ao tentar conectar com a conta do Google.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError("Favor preencher o campo de e-mail corporativo.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      await sendPasswordResetEmail(auth, email);
      setSuccessMsg("E-mail de redefinição enviado com sucesso! Verifique sua caixa de entrada corporativa.");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro desconhecido ao tentar enviar e-mail de redefinição.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Favor preencher e-mail e senha de acesso.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      onLoginSuccess(result.user);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro desconhecido ao tentar realizar o login.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !companyName || !brandName || !confirmPassword) {
      setError("Todos os campos obrigatórios (*) devem ser preenchidos.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Divergência de Senhas: A senha e a confirmação de senha não coincidem.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      const user = result.user; // uid, email, tenantId

      // 1. Criar a configuração do Tenant (Empresa) no Firestore
      const newTenant = {
        id: user.tenantId,
        name: companyName,
        brandName: brandName,
        primaryColor: primaryColor,
        hasServiceCharge: hasServiceCharge,
        serviceChargePercent: parseFloat(serviceChargePercent) || 0,
        currency: "R$",
        cnpj: cnpj
      };

      // Grava no Firestore (ou mock)
      await setDoc(doc(db, "tenants", user.tenantId), newTenant);

      // 2. Grava o perfil do usuário associando-o ao Tenant
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: user.email,
        tenantId: user.tenantId,
        role: "admin"
      });

      // 3. Povoamento automático de todos os produtos do cardápio correspondente no Firestore real
      await seedTenantData(user.tenantId, brandName);

      setSuccessMsg("Empresa SaaS criada com sucesso! Carregando cardápio de demonstração...");
      setTimeout(() => {
        onLoginSuccess(user);
      }, 1500);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Erro desconhecido ao tentar registrar sua empresa.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen w-full flex items-center justify-center p-4 relative overflow-hidden font-sans select-none ${
      darkMode ? "bg-zinc-950 text-zinc-100" : "bg-slate-100/50 text-slate-900"
    }`}>
      {/* Dynamic Background Premium Orbs */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute w-[600px] h-[600px] rounded-full filter blur-[120px] opacity-15 dark:opacity-25 -top-40 -left-40 animate-pulse"
          style={{ backgroundColor: primaryColor }} />
        <div className="absolute w-[400px] h-[400px] rounded-full filter blur-[100px] opacity-10 dark:opacity-15 -bottom-20 -right-20"
          style={{ backgroundColor: primaryColor }} />
      </div>

      <div className="w-full max-w-lg z-10">
        {/* Logo and Header */}
        <div className="text-center mb-8 flex flex-col items-center">
          <div className="p-4 rounded-3xl mb-4 bg-zinc-900/50 border border-zinc-800/40 backdrop-blur-xl flex items-center justify-center"
            style={{ boxShadow: `0 8px 30px rgba(0,0,0,0.15)` }}>
            <ChefHat className="w-10 h-10" style={{ color: primaryColor }} />
          </div>
          <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
            Gastro<span style={{ color: primaryColor }}>Flow</span>
            <span className="text-[10px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded-lg bg-zinc-900/40 text-zinc-400 border border-zinc-800/40">
              SaaS Engine
            </span>
          </h1>
          <p className="text-xs opacity-50 mt-1 uppercase font-bold tracking-wider">
            Painel Unificado de Vendas e Controle Multiempresa
          </p>
        </div>

        {/* Card */}
        <div className={`p-8 rounded-[32px] border backdrop-blur-2xl transition-all shadow-2xl relative ${
          darkMode 
            ? "bg-zinc-950/70 border-zinc-900/80 shadow-black/40" 
            : "bg-white/70 border-slate-200/80 shadow-slate-200/50"
        }`}>
          
          <AnimatePresence mode="wait">
            {mode === "login" ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">Acesse seu Terminal</h2>
                  <p className="text-xs opacity-50">Insira suas credenciais mestre para sincronizar seu PDV.</p>
                </div>

                {error && (
                  <div className="p-3 rounded-2xl flex items-start gap-2.5 text-xs font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-500 animate-shake">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">E-mail Corporativo</label>
                    <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all ${
                      darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                    }`}>
                      <Mail className="w-4.5 h-4.5 opacity-40 shrink-0 mr-3" />
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nome@empresa.com.br"
                        className="bg-transparent border-none text-xs outline-none w-full font-bold"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Senha Secreta Mestre</label>
                    <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all ${
                      darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                    }`}>
                      <Lock className="w-4.5 h-4.5 opacity-40 shrink-0 mr-3" />
                      <input 
                        type="password" 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••••••"
                        className="bg-transparent border-none text-xs outline-none w-full font-bold"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex justify-end mt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setSuccessMsg(null);
                        setMode("forgot_password");
                      }}
                      className="text-[10px] font-black uppercase tracking-wider opacity-60 hover:opacity-100 hover:underline transition-all"
                      style={{ color: primaryColor }}
                    >
                      Esqueceu sua senha de acesso?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 text-xs font-black uppercase tracking-widest rounded-2xl text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.98] flex items-center justify-center gap-2"
                    style={{ 
                      backgroundColor: primaryColor,
                      boxShadow: `0 8px 24px ${primaryColor}30`
                    }}
                  >
                    <span>{loading ? "Sincronizando..." : "Conectar Terminal POS"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-center gap-3 my-2">
                    <span className="h-[1px] w-full bg-zinc-800/20 dark:bg-zinc-800/40"></span>
                    <span className="text-[9px] font-black opacity-30 tracking-widest">OU</span>
                    <span className="h-[1px] w-full bg-zinc-800/20 dark:bg-zinc-800/40"></span>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className={`w-full py-3.5 text-xs font-black uppercase tracking-widest rounded-2xl border transition-all active:scale-[0.98] flex items-center justify-center gap-2.5 ${
                      darkMode
                        ? "bg-zinc-900/30 border-zinc-800/60 hover:bg-zinc-800/50 text-white"
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l3.24-3.12C18.435 1.838 15.602 1 12.24 1 5.48 1 0 6.48 0 13.2s5.48 12.2 12.24 12.2c7.055 0 11.75-4.965 11.75-11.965 0-.81-.085-1.424-.185-1.926H12.24z"/>
                    </svg>
                    <span>Entrar com o Google</span>
                  </button>
                </form>

                <div className="border-t border-dashed dark:border-zinc-850 pt-4 flex flex-col items-center gap-2">
                  <span className="text-xs opacity-50">Não possui sua conta corporativa GastroFlow?</span>
                  <button 
                    onClick={() => {
                      setError(null);
                      setMode("register");
                    }}
                    className="text-xs font-black uppercase tracking-wider hover:underline"
                    style={{ color: primaryColor }}
                  >
                    🚀 Registrar Nova Empresa SaaS
                  </button>
                </div>
              </motion.div>
            ) : mode === "register" ? (
              <motion.div
                key="register"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-6 max-h-[550px] overflow-y-auto pr-1"
              >
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">Registre sua Empresa</h2>
                  <p className="text-xs opacity-50">Configure seu restaurante e comece a vender em minutos.</p>
                </div>

                {error && (
                  <div className="p-3 rounded-2xl flex items-start gap-2.5 text-xs font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-500 animate-shake">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 rounded-2xl flex items-start gap-2.5 text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleRegister} className="space-y-4">
                  {/* CNPJ da Empresa (Primeiríssimo Campo) */}
                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider flex items-center justify-between">
                      <span>CNPJ da Empresa *</span>
                      {cnpjLoading && (
                        <span className="text-[9px] text-amber-500 font-bold flex items-center gap-1.5 animate-pulse">
                          <svg className="animate-spin h-3.5 w-3.5 text-amber-500" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                          Buscando CNPJ...
                        </span>
                      )}
                    </label>
                    <div className={`flex items-center px-3.5 py-3 rounded-2xl border transition-all ${
                      darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                    }`}>
                      <Building2 className="w-4.5 h-4.5 opacity-40 shrink-0 mr-2.5" />
                      <input 
                        type="text" 
                        value={cnpj}
                        onChange={(e) => handleCnpjChange(e.target.value)}
                        placeholder="00.000.000/0000-00"
                        className="bg-transparent border-none text-xs outline-none w-full font-bold font-mono"
                        required
                      />
                    </div>
                  </div>

                  {/* Empresa e Marca */}
                  <div className="grid grid-cols-2 gap-3 text-left">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Razão Social *</label>
                      <div className={`flex items-center px-3.5 py-3 rounded-2xl border transition-all ${
                        darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                      }`}>
                        <Building2 className="w-4 h-4 opacity-40 shrink-0 mr-2" />
                        <input 
                          type="text" 
                          value={companyName}
                          onChange={(e) => setCompanyName(e.target.value)}
                          placeholder="Gastro LTDA"
                          className="bg-transparent border-none text-xs outline-none w-full font-bold"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Nome da Marca (Fantasia) *</label>
                      <div className={`flex items-center px-3.5 py-3 rounded-2xl border transition-all ${
                        darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                      }`}>
                        <Store className="w-4 h-4 opacity-40 shrink-0 mr-2" />
                        <input 
                          type="text" 
                          value={brandName}
                          onChange={(e) => {
                            setBrandName(e.target.value);
                          }}
                          placeholder="GastroBurguer"
                          className="bg-transparent border-none text-xs outline-none w-full font-bold"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* E-mail corporativo */}
                  <div className="space-y-1 text-left">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">E-mail corporativo *</label>
                    <div className={`flex items-center px-3.5 py-3 rounded-2xl border transition-all ${
                      darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                    }`}>
                      <Mail className="w-4 h-4 opacity-40 shrink-0 mr-2" />
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="adm@restaurante.com"
                        className="bg-transparent border-none text-xs outline-none w-full font-bold"
                        required
                      />
                    </div>
                  </div>

                  {/* Senha e Confirmar Senha */}
                  <div className="grid grid-cols-2 gap-3 text-left">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Senha de acesso *</label>
                      <div className={`flex items-center px-3.5 py-3 rounded-2xl border transition-all ${
                        darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                      }`}>
                        <Lock className="w-4 h-4 opacity-40 shrink-0 mr-2" />
                        <input 
                          type="password" 
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="bg-transparent border-none text-xs outline-none w-full font-bold"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">Confirmar Senha *</label>
                      <div className={`flex items-center px-3.5 py-3 rounded-2xl border transition-all ${
                        confirmPassword && password !== confirmPassword
                          ? "border-rose-500 bg-rose-500/5"
                          : confirmPassword && password === confirmPassword
                            ? "border-emerald-500 bg-emerald-500/5"
                            : darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                      }`}>
                        <Lock className="w-4 h-4 opacity-40 shrink-0 mr-2" />
                        <input 
                          type="password" 
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Repita a senha"
                          className="bg-transparent border-none text-xs outline-none w-full font-bold"
                          required
                        />
                      </div>
                    </div>
                  </div>
                  {confirmPassword && password !== confirmPassword && (
                    <p className="text-[9.5px] font-bold text-rose-500 animate-pulse mt-0.5 text-left">As senhas digitadas não coincidem.</p>
                  )}
                  {confirmPassword && password === confirmPassword && (
                    <p className="text-[9.5px] font-bold text-emerald-500 mt-0.5 text-left">✓ Senhas correspondentes com sucesso!</p>
                  )}

                  {/* Configurações de Identidade Visual e Negócio */}
                  <div className="p-4 rounded-2xl border border-dashed dark:border-zinc-850 dark:bg-zinc-900/20 space-y-4">
                    <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-amber-500">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Customização do Estabelecimento</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="space-y-1 text-left">
                        <label className="block text-[9px] font-black uppercase opacity-60 tracking-wider">Cor de Destaque da Marca</label>
                        <div className="flex items-center gap-2">
                          <input 
                            type="color" 
                            value={primaryColor}
                            onChange={(e) => setPrimaryColor(e.target.value)}
                            className="w-10 h-10 border-0 rounded-xl cursor-pointer bg-transparent outline-none"
                          />
                          <span className="text-[10px] font-mono font-bold uppercase">{primaryColor}</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-left">
                        <label className="block text-[9px] font-black uppercase opacity-60 tracking-wider">Cobrar Taxa de Serviço?</label>
                        <div className="flex items-center gap-4 mt-1">
                          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={hasServiceCharge}
                              onChange={(e) => setHasServiceCharge(e.target.checked)}
                              className="rounded border-zinc-800 bg-transparent text-amber-500 focus:ring-0 w-4 h-4 cursor-pointer"
                            />
                            <span>Sim (Taxa padrão)</span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {hasServiceCharge && (
                      <div className="space-y-1 text-left animate-fadeIn">
                        <label className="block text-[9px] font-black uppercase opacity-60 tracking-wider">Percentual da Taxa de Serviço (%)</label>
                        <div className={`flex items-center px-3.5 py-2.5 rounded-xl border transition-all max-w-[150px] ${
                          darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                        }`}>
                          <Sliders className="w-4 h-4 opacity-40 shrink-0 mr-2" />
                          <input 
                            type="number" 
                            min="0"
                            max="100"
                            value={serviceChargePercent}
                            onChange={(e) => setServiceChargePercent(e.target.value)}
                            placeholder="10"
                            className="bg-transparent border-none text-xs outline-none w-full font-bold font-mono"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={loading || (confirmPassword !== "" && password !== confirmPassword)}
                    className="w-full py-4 text-xs font-black uppercase tracking-widest rounded-2xl text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:scale-100 disabled:pointer-events-none flex items-center justify-center gap-2"
                    style={{ 
                      backgroundColor: primaryColor,
                      boxShadow: `0 8px 24px ${primaryColor}30`
                    }}
                  >
                    <span>{loading ? "Criando Empresa..." : "Criar Minha Empresa SaaS"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <div className="flex items-center justify-center gap-3 my-2">
                    <span className="h-[1px] w-full bg-zinc-800/20 dark:bg-zinc-800/40"></span>
                    <span className="text-[9px] font-black opacity-30 tracking-widest">OU</span>
                    <span className="h-[1px] w-full bg-zinc-800/20 dark:bg-zinc-800/40"></span>
                  </div>

                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={loading}
                    className={`w-full py-3.5 text-xs font-black uppercase tracking-widest rounded-2xl border transition-all active:scale-[0.98] flex items-center justify-center gap-2.5 ${
                      darkMode
                        ? "bg-zinc-900/30 border-zinc-800/60 hover:bg-zinc-800/50 text-white"
                        : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700"
                    }`}
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                      <path fill="#EA4335" d="M12.24 10.285V14.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.866-3.577-7.866-8s3.536-8 7.866-8c2.46 0 4.105 1.025 5.047 1.926l3.24-3.12C18.435 1.838 15.602 1 12.24 1 5.48 1 0 6.48 0 13.2s5.48 12.2 12.24 12.2c7.055 0 11.75-4.965 11.75-11.965 0-.81-.085-1.424-.185-1.926H12.24z"/>
                    </svg>
                    <span>Registrar com o Google</span>
                  </button>
                </form>

                <div className="border-t border-dashed dark:border-zinc-850 pt-4 flex flex-col items-center gap-2">
                  <span className="text-xs opacity-50">Já possui uma empresa registrada?</span>
                  <button 
                    onClick={() => {
                      setError(null);
                      setMode("login");
                    }}
                    className="text-xs font-black uppercase tracking-wider hover:underline"
                    style={{ color: primaryColor }}
                  >
                    🔑 Fazer Login no Terminal
                  </button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="forgot_password"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-6"
              >
                <div>
                  <h2 className="text-xl font-extrabold tracking-tight">Recuperar Senha</h2>
                  <p className="text-xs opacity-50">Insira seu e-mail corporativo para receber as instruções de redefinição.</p>
                </div>

                {error && (
                  <div className="p-3 rounded-2xl flex items-start gap-2.5 text-xs font-semibold bg-rose-500/10 border border-rose-500/20 text-rose-500 animate-shake">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="p-3 rounded-2xl flex items-start gap-2.5 text-xs font-semibold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <form onSubmit={handleForgotPassword} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-black uppercase opacity-60 tracking-wider">E-mail Corporativo</label>
                    <div className={`flex items-center px-4 py-3 rounded-2xl border transition-all ${
                      darkMode ? "bg-zinc-900/40 border-zinc-800/50" : "bg-slate-50 border-slate-200"
                    }`}>
                      <Mail className="w-4.5 h-4.5 opacity-40 shrink-0 mr-3" />
                      <input 
                        type="email" 
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="nome@empresa.com.br"
                        className="bg-transparent border-none text-xs outline-none w-full font-bold"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 text-xs font-black uppercase tracking-widest rounded-2xl text-white shadow-lg transition-all hover:brightness-110 active:scale-[0.98] flex items-center justify-center gap-2"
                    style={{ 
                      backgroundColor: primaryColor,
                      boxShadow: `0 8px 24px ${primaryColor}30`
                    }}
                  >
                    <span>{loading ? "Processando..." : "Enviar Link de Acesso"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>

                <div className="border-t border-dashed dark:border-zinc-850 pt-4 flex flex-col items-center gap-2">
                  <button 
                    onClick={() => {
                      setError(null);
                      setSuccessMsg(null);
                      setMode("login");
                    }}
                    className="text-xs font-black uppercase tracking-wider hover:underline"
                    style={{ color: primaryColor }}
                  >
                    🔑 Voltar para o Login
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </div>
    </div>
  );
}
