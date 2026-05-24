import React, { useState, useEffect } from "react";
import { 
  Search, 
  MessageSquare, 
  X, 
  CornerDownRight, 
  Sliders, 
  Check, 
  AlertCircle,
  LayoutDashboard,
  ShoppingBag,
  ChefHat,
  TrendingUp,
  Settings,
  Truck
} from "lucide-react";
import Sidebar from "./components/Sidebar";
import TableMap from "./components/TableMap";
import ProductCard from "./components/ProductCard";
import ActiveComanda from "./components/ActiveComanda";
import KDSView from "./components/KDSView";
import ReportsView from "./components/ReportsView";
import ConfigView from "./components/ConfigView";
import InventoryView from "./components/InventoryView";
import DevLogger from "./components/DevLogger";



import { 
  TableStatus, 
  OrderItemStatus, 
  Table, 
  Product, 
  Category, 
  OrderItem, 
  SaleRecord, 
  TenantConfig,
  Customer,
  Insumo,
  StockTransaction
} from "./types";

import { 
  INITIAL_TENANTS, 
  INITIAL_CATEGORIES, 
  INITIAL_PRODUCTS, 
  getInitialTables 
} from "./data";

// Importações do Firebase SaaS Multi-tenant
import { 
  auth, 
  db, 
  usingMock,
  onAuthStateChanged, 
  signOut,
  collection, 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  getDocs,
  query,
  where,
  addDoc
} from "./firebase";
import LoginView from "./components/LoginView";

export default function App() {
  // Autenticação & SaaS Multi-tenant State
  const [user, setUser] = useState<any>(null);

  // Theme & App State Management
  const [darkMode, setDarkMode] = useState<boolean>(true);
  const [currentView, setView] = useState<"tables" | "pos" | "kds" | "reports" | "config" | "inventory">("tables");
  const [selectedTenant, setSelectedTenant] = useState<TenantConfig>(INITIAL_TENANTS[0]);
  const [totalTablesCount, setTotalTablesCount] = useState<number>(12);
  const [isComandaOpenMobile, setIsComandaOpenMobile] = useState<boolean>(false);

  // Core synchronized states (sincronizados via Firestore)
  const [tables, setTables] = useState<Table[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [salesHistory, setSalesHistory] = useState<SaleRecord[]>([]);
  const [insumos, setInsumos] = useState<Insumo[]>([]);
  const [stockTransactions, setStockTransactions] = useState<StockTransaction[]>([]);

  // Selected operational entities
  const [selectedTableId, setSelectedTableId] = useState<string | null>("02");
  const [activeCategory, setActiveCategory] = useState<string>("");
  const [skuSearchQuery, setSkuSearchQuery] = useState<string>("");
  const [directCustomerName, setDirectCustomerName] = useState<string>("");

  // Delivery Customers Management state
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [showAddNewCustomer, setShowAddNewCustomer] = useState<boolean>(false);
  
  // Rich ERP state variables
  const [newCustomerName, setNewCustomerName] = useState<string>("");
  const [newCustomerCep, setNewCustomerCep] = useState<string>("");
  const [newCustomerStreet, setNewCustomerStreet] = useState<string>("");
  const [newCustomerNumber, setNewCustomerNumber] = useState<string>("");
  const [newCustomerBlock, setNewCustomerBlock] = useState<string>("");
  const [newCustomerApartment, setNewCustomerApartment] = useState<string>("");
  const [newCustomerNeighborhood, setNewCustomerNeighborhood] = useState<string>("");
  const [newCustomerCity, setNewCustomerCity] = useState<string>("TABOAO DA SERRA");
  const [newCustomerComplement, setNewCustomerComplement] = useState<string>("");
  const [newCustomerReferencePoint, setNewCustomerReferencePoint] = useState<string>("");
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>("");
  const [newCustomerCountryCode, setNewCustomerCountryCode] = useState<string>("+55");
  const [newCustomerMobile, setNewCustomerMobile] = useState<string>("");
  const [newCustomerCreditLimit, setNewCustomerCreditLimit] = useState<string>("100.00");
  const [newCustomerDeliveryFee, setNewCustomerDeliveryFee] = useState<string>("3.00");
  const [newCustomerNotes, setNewCustomerNotes] = useState<string>("");
  const [duplicateMobileError, setDuplicateMobileError] = useState<string | null>(null);

  // Product complements choosing modal
  const [complementsModalProduct, setComplementsModalProduct] = useState<Product | null>(null);
  const [selectedComplements, setSelectedComplements] = useState<{ groupName: string; complementName: string; price: number }[]>([]);
  const [individualNotes, setIndividualNotes] = useState("");

  // Simulated Web Sockets connection
  const [isConnected, setIsConnected] = useState(true);

  // 1. Ouvinte central do Firebase Auth com suporte a multi-tenant real
  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      // Limpa ouvinte de documento de usuário anterior se houver
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }

      if (currentUser) {
        // Se a sessão já tiver tenantId (como ocorre no mock ou fluxos mockados)
        if (currentUser.tenantId) {
          setUser(currentUser);
          setSelectedTenant(prev => {
            if (prev.id !== currentUser.tenantId) {
              return { ...prev, id: currentUser.tenantId };
            }
            return prev;
          });
        } else {
          // No Firebase Real, o objeto do Auth não contém o tenantId nativamente.
          // Buscamos e escutamos ativamente em `/users/{uid}` no Firestore.
          const userDocRef = doc(db, "users", currentUser.uid);
          unsubUserDoc = onSnapshot(userDocRef, (docSnap) => {
            const exists = docSnap.exists ? (typeof docSnap.exists === "function" ? docSnap.exists() : true) : docSnap.data();
            if (exists) {
              const userData = docSnap.data();
              const userTenantId = userData?.tenantId || "gastroburguer";
              setUser({
                ...currentUser,
                tenantId: userTenantId,
                role: userData?.role || "admin"
              });

              // Sincroniza selectedTenant se necessário
              setSelectedTenant(prev => {
                if (prev.id !== userTenantId) {
                  return {
                    ...prev,
                    id: userTenantId,
                    name: userData?.companyName || prev.name,
                    brandName: userData?.brandName || prev.brandName
                  };
                }
                return prev;
              });
            } else {
              // Se o perfil do usuário não existir (ex: primeiro login real Google),
              // mantemos o user ativo e atribuímos "gastroburguer" para garantir sincronização imediata
              setUser({
                ...currentUser,
                tenantId: "gastroburguer",
                role: "admin"
              });
            }
          });
        }
      } else {
        setUser(null);
        setTables([]);
        setCategories([]);
        setProducts([]);
        setSalesHistory([]);
        setSelectedCustomerId("");
      }
    });

    return () => {
      unsubscribe();
      if (unsubUserDoc) unsubUserDoc();
    };
  }, []);

  // 3. Auto-seeding inicial seguro e isolado de dados corporativos na nuvem
  useEffect(() => {
    if (!user) return;

    const runAutoSeeding = async () => {
      const tenantId = selectedTenant.id;
      try {
        const querySnapshot = await getDocs(collection(db, `categories_${tenantId}`));
        if (querySnapshot.empty) {
          console.log(`🌱 [Auto-Seeding] Nenhuma categoria na nuvem para o tenant: ${tenantId}. Povoando Firestore real...`);
          
          let brandType: "gastroburguer" | "sushiflow" | "pizzariarustica" = "gastroburguer";
          if (tenantId.toLowerCase().includes("sushi") || tenantId.toLowerCase().includes("temaki")) {
            brandType = "sushiflow";
          } else if (tenantId.toLowerCase().includes("pizza") || tenantId.toLowerCase().includes("pizzaria")) {
            brandType = "pizzariarustica";
          }

          const defaultCats = INITIAL_CATEGORIES[brandType] || INITIAL_CATEGORIES.gastroburguer;
          const defaultProds = INITIAL_PRODUCTS[brandType] || INITIAL_PRODUCTS.gastroburguer;

          // 1. Grava Categorias no Firestore real
          for (const cat of defaultCats) {
            await setDoc(doc(db, `categories_${tenantId}`, cat.id), cat);
          }

          // 2. Grava Insumos & Transações Iniciais no Firestore real
          if (brandType === "gastroburguer") {
            const defaultInsumos = [
              { id: "ins_carne", name: "Carne Blends 180g", cost: 6.50, unit: "un", buyUnit: "un", conversionFactor: 1, minStock: 10 },
              { id: "ins_pao", name: "Pão Brioche Selado", cost: 1.20, unit: "un", buyUnit: "un", conversionFactor: 1, minStock: 10 },
              { id: "ins_cheddar", name: "Queijo Cheddar Fatias", cost: 0.90, unit: "un", buyUnit: "un", conversionFactor: 1, minStock: 20 },
              { id: "ins_bacon", name: "Bacon Crocante Fatias", cost: 0.80, unit: "un", buyUnit: "un", conversionFactor: 1, minStock: 20 },
              { id: "ins_maionese", name: "Maionese Defumada Verde", cost: 12.00, unit: "g", buyUnit: "kg", conversionFactor: 1000, minStock: 200 }
            ];

            for (const ins of defaultInsumos) {
              await setDoc(doc(db, `insumos_${tenantId}`, ins.id), ins);
            }

            for (let i = 0; i < defaultInsumos.length; i++) {
              const ins = defaultInsumos[i];
              const txId = "tx_init_" + ins.id;
              const initTx = {
                id: txId,
                insumoId: ins.id,
                type: "ENTRADA",
                qty: ins.unit === "g" ? 3000 : 80,
                reason: "Carga de Estoque Inicial - Implantação SaaS",
                userId: "pos_system",
                userName: "SaaS Engine",
                timestamp: Date.now() - (5 - i) * 60 * 1000
              };
              await setDoc(doc(db, `stock_transactions_${tenantId}`, txId), initTx);
            }
          }

          // 3. Grava Produtos com Fichas Técnicas no Firestore real
          for (const prod of defaultProds) {
            const prodObj: Product = { ...prod };
            if (prod.id === "b1") {
              prodObj.type = "manufactured";
              prodObj.technicalSheet = [
                { insumoId: "ins_carne", qty: 1, unit: "un" },
                { insumoId: "ins_pao", qty: 1, unit: "un" },
                { insumoId: "ins_cheddar", qty: 2, unit: "un" },
                { insumoId: "ins_bacon", qty: 3, unit: "un" },
                { insumoId: "ins_maionese", qty: 20, unit: "g" }
              ];
            } else if (prod.id === "b2") {
              prodObj.type = "manufactured";
              prodObj.technicalSheet = [
                { insumoId: "ins_carne", qty: 1, unit: "un" },
                { insumoId: "ins_pao", qty: 1, unit: "un" },
                { insumoId: "ins_cheddar", qty: 2, unit: "un" }
              ];
            } else {
              prodObj.type = "industrialized";
            }
            await setDoc(doc(db, `products_${tenantId}`, prod.id), prodObj);
          }

          // 4. Grava Mesas no Firestore real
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
          console.log(`✅ [Auto-Seeding] Carga inicial de dados de contingência concluída no Firebase real!`);
        }
      } catch (err) {
        console.error("❌ [Auto-Seeding Erro] Falha na carga de contingência inicial:", err);
      }
    };

    runAutoSeeding();
  }, [user, selectedTenant.id]);

  // 2. Sincronização de dados Multi-tenant em Tempo Real via Firebase Firestore (onSnapshot)
  useEffect(() => {
    if (!user) return;

    const tenantId = selectedTenant.id;

    // A. Escuta configuração da empresa (Tenant)
    const unsubTenant = onSnapshot(doc(db, "tenants", tenantId), (docSnap) => {
      const exists = docSnap.exists ? (typeof docSnap.exists === "function" ? docSnap.exists() : true) : docSnap.data();
      if (exists) {
        setSelectedTenant(docSnap.data() as TenantConfig);
      }
    });

    // B. Escuta Categorias
    const unsubCats = onSnapshot(collection(db, `categories_${tenantId}`), (snapshot) => {
      const catsList: Category[] = [];
      snapshot.docs.forEach((d: any) => {
        catsList.push(d.data() as Category);
      });
      const sorted = catsList.sort((a, b) => a.order - b.order);
      setCategories(sorted);
      if (sorted.length > 0 && !activeCategory) {
        setActiveCategory(sorted[0].id);
      }
    });


    // C. Escuta Produtos do Cardápio
    const unsubProds = onSnapshot(collection(db, `products_${tenantId}`), (snapshot) => {
      const prodsList: Product[] = [];
      snapshot.docs.forEach((d: any) => {
        prodsList.push(d.data() as Product);
      });
      setProducts(prodsList);
    });

    // D. Escuta Mesas do Salão
    const unsubTables = onSnapshot(collection(db, `tables_${tenantId}`), (snapshot) => {
      const tablesList: Table[] = [];
      snapshot.docs.forEach((d: any) => {
        tablesList.push(d.data() as Table);
      });
      
      // Ordena mesas garantindo que "direct" e "delivery" fiquem na ordem correta
      const sortedTables = tablesList.sort((a, b) => {
        if (a.id === "direct" || a.id === "delivery") return 1;
        if (b.id === "direct" || b.id === "delivery") return -1;
        return a.id.localeCompare(b.id);
      });
      
      setTables(sortedTables);
      
      const physicalCount = sortedTables.filter(t => 
        t.id !== "direct" && 
        !t.id.startsWith("direct_order_") && 
        t.id !== "delivery" && 
        !t.id.startsWith("delivery_order_")
      ).length;
      
      setTotalTablesCount(physicalCount);
    });

    // E. Escuta Clientes de Delivery
    const unsubCustomers = onSnapshot(collection(db, `customers_${tenantId}`), (snapshot) => {
      const custsList: Customer[] = [];
      snapshot.docs.forEach((d: any) => {
        custsList.push(d.data() as Customer);
      });
      setCustomers(custsList);
    });

    // F. Escuta Histórico de Vendas
    const unsubSales = onSnapshot(collection(db, `sales_${tenantId}`), (snapshot) => {
      const salesList: SaleRecord[] = [];
      snapshot.docs.forEach((d: any) => {
        salesList.push(d.data() as SaleRecord);
      });
      setSalesHistory(salesList.sort((a, b) => b.timestamp - a.timestamp));
    });

    // G. Escuta Insumos (Estoque)
    const unsubInsumos = onSnapshot(collection(db, `insumos_${tenantId}`), (snapshot) => {
      const insumosList: Insumo[] = [];
      snapshot.docs.forEach((d: any) => {
        insumosList.push(d.data() as Insumo);
      });
      setInsumos(insumosList);
    });

    // H. Escuta Transações de Estoque (Ledger)
    const unsubTransactions = onSnapshot(collection(db, `stock_transactions_${tenantId}`), (snapshot) => {
      const transactionsList: StockTransaction[] = [];
      snapshot.docs.forEach((d: any) => {
        transactionsList.push(d.data() as StockTransaction);
      });
      setStockTransactions(transactionsList.sort((a, b) => b.timestamp - a.timestamp));
    });

    return () => {
      unsubTenant();
      unsubCats();
      unsubProds();
      unsubTables();
      unsubCustomers();
      unsubSales();
      unsubInsumos();
      unsubTransactions();
    };
  }, [user, selectedTenant.id]);

  // Gravação inteligente de Mesas no Firestore (apenas registros que mudaram)
  const saveTables = async (updatedTables: Table[]) => {
    if (!user) return;
    const tenantId = selectedTenant.id;
    
    // Atualização local imediata (otimista)
    setTables(updatedTables);

    for (const freshTable of updatedTables) {
      const oldTable = tables.find(t => t.id === freshTable.id);
      if (!oldTable || JSON.stringify(oldTable) !== JSON.stringify(freshTable)) {
        await setDoc(doc(db, `tables_${tenantId}`, freshTable.id), freshTable);
      }
    }
  };

  // Gravação de Vendas
  const saveSales = async (updatedSales: SaleRecord[]) => {
    if (!user) return;
    const tenantId = selectedTenant.id;
    setSalesHistory(updatedSales);

    // Salva o registro mais recente inserido no Firestore
    const latestSale = updatedSales[0];
    if (latestSale) {
      await setDoc(doc(db, `sales_${tenantId}`, latestSale.id), latestSale);
    }
  };

  const handleUpdateDirectCustomerName = (name: string) => {
    setDirectCustomerName(name);
    const updatedTables = tables.map((t) => {
      if (t.id === "direct") {
        return { ...t, customerName: name };
      }
      return t;
    });
    saveTables(updatedTables);
  };

  const handleCelularChange = (val: string) => {
    const digits = val.replace(/\D/g, "");
    let formatted = digits;
    if (digits.length > 2) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    }
    if (digits.length > 7) {
      formatted = `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`;
    }
    setNewCustomerMobile(formatted.slice(0, 15));

    // Duplication Check (Celular unique key)
    const cleanProposed = digits.slice(0, 11);
    const existing = customers.find(c => {
      const dbMobile = (c.mobile || "").replace(/\D/g, "");
      return dbMobile === cleanProposed;
    });

    if (existing && cleanProposed.length >= 10) {
      setDuplicateMobileError(`Celular já cadastrado para o cliente: ${existing.name}`);
    } else {
      setDuplicateMobileError(null);
    }
  };

  // Keyboard shortcut registers F1 - F12
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Hotkey listeners when not targeting inputs or forms
      if (
        document.activeElement?.tagName === "INPUT" || 
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      // Maps F-Key presses directly to products
      if (e.key.startsWith("F")) {
        e.preventDefault();
        const foundProd = products.find((p) => p.keyboardShortcut === e.key && p.catId === activeCategory);
        if (foundProd) {
          handleLaunchProduct(foundProd);
        }
      }
    };

    window.addEventListener("keydown", handleKeyPress);
    return () => window.removeEventListener("keydown", handleKeyPress);
  }, [products, activeCategory]);

  const getActiveTableObj = (): Table | null => {
    if (!selectedTableId) return null;
    return tables.find((t) => t.id === selectedTableId) || null;
  };

  // Action: Open table or launch item
  const handleLaunchProduct = (product: Product) => {
    if (!selectedTableId) {
      alert("Aviso: Favor selecionar ou abrir uma mesa no salão antes de lançar produtos.");
      return;
    }

    // Check if product contains complements
    if (product.complements.length > 0) {
      setComplementsModalProduct(product);
      setSelectedComplements([]);
      setIndividualNotes("");
    } else {
      // Add standard product straight to comanda list
      addOrderItemToTable(product, [], "");
    }
  };

  const addOrderItemToTable = (
    product: Product, 
    complementsList: { groupName: string; complementName: string; price: number }[],
    notesText: string
  ) => {
    if (!selectedTableId) return;

    const targetTable = tables.find((t) => t.id === selectedTableId);
    if (!targetTable) return;

    const updatedTables = tables.map((t) => {
      if (t.id === selectedTableId) {
        const isIdle = t.status === TableStatus.IDLE;
        const freshItem: OrderItem = {
          id: "item_" + Date.now().toString() + "_" + Math.random().toString(36).substr(2, 5),
          productId: product.id,
          name: product.name,
          price: product.price,
          qty: 1,
          selectedComplements: complementsList,
          notes: notesText || undefined,
          status: OrderItemStatus.PENDING,
          timestamp: Date.now(),
          waiterId: t.waiterId || "Atendente POS"
        };

        return {
          ...t,
          status: isIdle ? TableStatus.OCCUPIED : t.status,
          openedAt: isIdle ? Date.now() : t.openedAt,
          waiterId: isIdle ? "Carlos" : t.waiterId, // Carlos is current logged POS staff
          items: [...t.items, freshItem]
        };
      }
      return t;
    });

    saveTables(updatedTables);
  };

  // Complements custom picker form confirming
  const handleConfirmComplementsSelection = () => {
    if (!complementsModalProduct) return;
    addOrderItemToTable(complementsModalProduct, selectedComplements, individualNotes);
    setComplementsModalProduct(null);
  };

  // Adjust product complement toggle states
  const handleToggleComplementSelection = (groupName: string, complementName: string, price: number, isMulti: boolean) => {
    if (isMulti) {
      const exists = selectedComplements.some(
        (c) => c.groupName === groupName && c.complementName === complementName
      );
      if (exists) {
        setSelectedComplements(prev => prev.filter(
          (c) => !(c.groupName === groupName && c.complementName === complementName)
        ));
      } else {
        setSelectedComplements(prev => [...prev, { groupName, complementName, price }]);
      }
    } else {
      // Single type choice rules
      setSelectedComplements(prev => [
        ...prev.filter((c) => c.groupName !== groupName),
        { groupName, complementName, price }
      ]);
    }
  };

  // Update quantity controls on comandas
  const handleUpdateItemQty = (itemId: string, diff: number) => {
    if (!selectedTableId) return;
    const updatedTables = tables.map((table) => {
      if (table.id === selectedTableId) {
        const updatedItems = table.items.map((item) => {
          if (item.id === itemId) {
            const newQty = Math.max(1, item.qty + diff);
            return { ...item, qty: newQty };
          }
          return item;
        });
        return { ...table, items: updatedItems };
      }
      return table;
    });

    saveTables(updatedTables);
  };

  // Cancel item on comanda
  const handleRemoveItem = (itemId: string) => {
    if (!selectedTableId) return;
    const updatedTables = tables.map((table) => {
      if (table.id === selectedTableId) {
        const filteredItems = table.items.filter((item) => item.id !== itemId);
        const setIdle = filteredItems.length === 0;

        return {
          ...table,
          status: setIdle ? TableStatus.IDLE : table.status,
          openedAt: setIdle ? undefined : table.openedAt,
          waiterId: setIdle ? undefined : table.waiterId,
          items: filteredItems
        };
      }
      return table;
    });

    saveTables(updatedTables);
  };

  // Request billing closure state
  const handleRequestBillingState = () => {
    if (!selectedTableId) return;
    const updatedTables = tables.map((t) => {
      if (t.id === selectedTableId) {
        return { ...t, status: TableStatus.BILLING };
      }
      return t;
    });
    saveTables(updatedTables);
  };

  // Close account and save to salesHistory record
  const handleCloseAccountAndCheckout = (
    paymentMethod: "Dinheiro" | "Cartão" | "PIX", 
    discount: number, 
    serviceCharge: number
  ) => {
    const activeTable = getActiveTableObj();
    if (!activeTable) return;

    const subtotal = activeTable.items.reduce((total, item) => {
      const compCost = item.selectedComplements.reduce((s, c) => s + c.price, 0);
      return total + (item.price + compCost) * item.qty;
    }, 0);

    const netValue = Math.max(0, subtotal + serviceCharge - discount);

    const isDirectSale = activeTable.id === "direct";
    const isDeliverySale = activeTable.id === "delivery" || activeTable.isDelivery;
    const displayName = isDirectSale 
      ? `Balcão (${activeTable.customerName || "Venda Direta"})` 
      : isDeliverySale
        ? `Delivery (${activeTable.customerName || "Venda Delivery"})`
        : `Mesa ${activeTable.number}`;

    const saleRecord: SaleRecord = {
      id: "sale_" + Date.now().toString(),
      tenantId: selectedTenant.id,
      tableNumber: displayName,
      items: activeTable.items.map((i) => ({
        name: i.name,
        qty: i.qty,
        price: i.price
      })),
      subtotal,
      serviceCharge,
      discount,
      total: netValue,
      paymentMethod,
      timestamp: Date.now()
    };

    // save history records
    const updatedSales = [saleRecord, ...salesHistory];
    saveSales(updatedSales);

    // Motor de Baixa de Estoque por Explosão (GastroFlow Pro Ledger)
    const runInventoryExplosion = async () => {
      const tenantId = selectedTenant.id;
      const uid = user?.uid || "pos_system";
      const userName = user?.email || "Terminal POS";
      
      for (const item of activeTable.items) {
        const product = products.find(p => p.id === item.productId);
        if (!product) continue;
        
        if (product.type === "manufactured" && product.technicalSheet && product.technicalSheet.length > 0) {
          // Fabricação própria: Dá baixa nos insumos (explosão)
          for (const ingredient of product.technicalSheet) {
            const consumedQty = ingredient.qty * item.qty;
            const transaction: StockTransaction = {
              id: "tx_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
              insumoId: ingredient.insumoId,
              type: "SAIDA",
              qty: consumedQty,
              reason: `Venda do produto: ${product.name} (Qtd: ${item.qty}) - Balcão/Mesa`,
              userId: uid,
              userName: userName,
              timestamp: Date.now()
            };
            await setDoc(doc(db, `stock_transactions_${tenantId}`, transaction.id), transaction);
          }
        } else {
          // Industrializado: Dá baixa no próprio produto
          const transaction: StockTransaction = {
            id: "tx_" + Date.now() + "_" + Math.random().toString(36).substr(2, 5),
            productId: product.id,
            type: "SAIDA",
            qty: item.qty,
            reason: `Venda do produto industrializado: ${product.name} - Balcão/Mesa`,
            userId: uid,
            userName: userName,
            timestamp: Date.now()
          };
          await setDoc(doc(db, `stock_transactions_${tenantId}`, transaction.id), transaction);
        }
      }
    };
    runInventoryExplosion().catch(err => console.error("Erro na baixa de estoque por explosão:", err));

    // reset active table to idle
    let updatedTables = tables.map((t) => {
      if (t.id === selectedTableId) {
        return {
          ...t,
          status: TableStatus.IDLE,
          openedAt: undefined,
          waiterId: undefined,
          customerName: undefined,
          customerPhone: undefined,
          customerAddress: undefined,
          items: []
        };
      }
      return t;
    });

    // If it was a direct sale and had items to prepare, send a clone to the kitchen KDS queue
    if (isDirectSale && activeTable.items.length > 0) {
      const directKdsOrder: Table = {
        id: "direct_order_" + Date.now().toString(),
        number: `Balcão (${activeTable.customerName || "Venda Direta"})`,
        status: TableStatus.OCCUPIED,
        openedAt: Date.now(),
        waiterId: "Mostrador",
        customerName: activeTable.customerName || "Venda Direta",
        items: activeTable.items.map(item => ({
          ...item,
          status: OrderItemStatus.PENDING // Send as pending for preparation
        }))
      };
      updatedTables = [...updatedTables, directKdsOrder];
      // Reset local client name search input state
      setDirectCustomerName("");
    }

    // If it was a delivery sale and had items to prepare, send a clone to the kitchen KDS queue
    if (isDeliverySale && activeTable.items.length > 0) {
      const deliveryKdsOrder: Table = {
        id: "delivery_order_" + Date.now().toString(),
        number: "Delivery",
        status: TableStatus.OCCUPIED,
        openedAt: Date.now(),
        waiterId: "Entregador",
        customerName: activeTable.customerName || "Cliente",
        customerPhone: activeTable.customerPhone,
        customerAddress: activeTable.customerAddress,
        isDelivery: true,
        items: activeTable.items.map(item => ({
          ...item,
          status: OrderItemStatus.PENDING // Send as pending for preparation
        }))
      };
      updatedTables = [...updatedTables, deliveryKdsOrder];
      // Reset chosen customer and clean inputs
      setSelectedCustomerId("");
    }

    saveTables(updatedTables);
  };

  // Drag-and-drop unified tables simulator
  const handleTransferTable = (fromId: string, toId: string) => {
    const fromTable = tables.find((t) => t.id === fromId);
    const toTable = tables.find((t) => t.id === toId);

    if (!fromTable || !toTable || fromId === toId) return;

    const updatedTables = tables.map((t) => {
      // Clear from source
      if (t.id === fromId) {
        return {
          ...t,
          status: TableStatus.IDLE,
          openedAt: undefined,
          waiterId: undefined,
          items: []
        };
      }
      // Unify components at target
      if (t.id === toId) {
        const isTargetIdle = t.status === TableStatus.IDLE;
        return {
          ...t,
          status: isTargetIdle ? TableStatus.OCCUPIED : t.status,
          openedAt: isTargetIdle ? (fromTable.openedAt || Date.now()) : t.openedAt,
          waiterId: isTargetIdle ? (fromTable.waiterId || "Carlos") : t.waiterId,
          items: [...t.items, ...fromTable.items]
        };
      }
      return t;
    });

    saveTables(updatedTables);
    if (selectedTableId === fromId) {
      setSelectedTableId(toId);
    }
  };

  // KDS view individual status update
  const handleUpdateItemStatusInKDS = (tableId: string, itemId: string, nextStatus: number) => {
    let updatedTables = tables.map((t) => {
      if (t.id === tableId) {
        const updatedItems = t.items.map((item) => {
          if (item.id === itemId) {
            return { ...item, status: nextStatus as any };
          }
          return item;
        });
        return { ...t, items: updatedItems };
      }
      return t;
    });

    // Remove finished direct orders so KDS state stays pristine
    if (tableId.startsWith("direct_order_")) {
      const order = updatedTables.find(t => t.id === tableId);
      if (order) {
        const isFinished = !order.items.some(item => {
          const s = typeof item.status === "number" ? item.status : (item.status === "PENDING" ? 0 : 1);
          return s === 0 || s === 1;
        });
        if (isFinished) {
          updatedTables = updatedTables.filter(t => t.id !== tableId);
        }
      }
    }

    saveTables(updatedTables);
  };

  // KDS view mass updates
  const handleUpdateAllItemsInTable = (tableId: string, nextStatus: number) => {
    let updatedTables = tables.map((t) => {
      if (t.id === tableId) {
        const updatedItems = t.items.map((item) => {
          const itemStat = typeof item.status === "number" ? item.status : 0;
          if (itemStat < 2) {
            return { ...item, status: nextStatus as any };
          }
          return item;
        });
        return { ...t, items: updatedItems };
      }
      return t;
    });

    // Remove finished direct orders instantly
    if (tableId.startsWith("direct_order_")) {
      updatedTables = updatedTables.filter(t => t.id !== tableId);
    }

    saveTables(updatedTables);
  };

  // Config registers table count
  const handleUpdateTableCount = async (newCount: number) => {
    if (!user) return;
    const tenantId = selectedTenant.id;

    const nonPhysicalTables = tables.filter(t => t.id === "direct" || t.id.startsWith("direct_order_") || t.id === "delivery" || t.id.startsWith("delivery_order_"));
    const physicalTablesList: Table[] = [];

    for (let i = 1; i <= newCount; i++) {
      const padded = String(i).padStart(2, "0");
      const existing = tables.find(t => t.id === padded);
      if (existing) {
        physicalTablesList.push(existing);
      } else {
        const newTable: Table = {
          id: padded,
          number: padded,
          status: TableStatus.IDLE,
          items: []
        };
        physicalTablesList.push(newTable);
        // Cria a mesa no Firestore
        await setDoc(doc(db, `tables_${tenantId}`, padded), newTable);
      }
    }

    // Se a contagem diminuiu, deleta as mesas excedentes do Firestore
    const currentPhysicalCount = tables.filter(t => t.id !== "direct" && !t.id.startsWith("direct_order_") && t.id !== "delivery" && !t.id.startsWith("delivery_order_")).length;
    if (newCount < currentPhysicalCount) {
      for (let i = newCount + 1; i <= currentPhysicalCount; i++) {
        const padded = String(i).padStart(2, "0");
        await deleteDoc(doc(db, `tables_${tenantId}`, padded));
      }
    }

    const newTables = [...physicalTablesList, ...nonPhysicalTables];
    setTotalTablesCount(newCount);
    setTables(newTables);
  };

  // Config registers dynamic product addition
  const handleAddCustomProduct = async (newProduct: Product) => {
    if (!user) return;
    const tenantId = selectedTenant.id;
    setProducts([newProduct, ...products]);
    await setDoc(doc(db, `products_${tenantId}`, newProduct.id), newProduct);
  };

  // Multi-tenant configuration values updating
  const handleUpdateTenantConfig = async (updates: Partial<TenantConfig>) => {
    if (!user) return;
    const tenantId = selectedTenant.id;
    const updatedTenant = { ...selectedTenant, ...updates };
    setSelectedTenant(updatedTenant);
    await updateDoc(doc(db, "tenants", tenantId), updates);
  };

  const activeTableObj = getActiveTableObj();

  // Search filtered products helper
  const filteredProductsBySearch = products.filter((p) => {
    const matchCat = p.catId === activeCategory;
    if (!skuSearchQuery) return matchCat;
    return (
      (p.name.toLowerCase().includes(skuSearchQuery.toLowerCase()) || p.sku.includes(skuSearchQuery))
    );
  });

  if (!user) {
    return <LoginView onLoginSuccess={setUser} darkMode={darkMode} />;
  }

  return (
    <div className={`h-screen w-full flex overflow-hidden font-sans select-none antialiased ${
      darkMode ? "bg-zinc-950 text-zinc-100" : "bg-slate-100/40 text-slate-900"
    }`}>
      {/* Dynamic Theme Color injection block */}
      <style>{`
        :root {
          --primary: ${selectedTenant.primaryColor};
        }
      `}</style>

      {/* Dev Logger Flutuante no Canto Superior Direito */}
      <DevLogger darkMode={darkMode} selectedTenantId={selectedTenant.id} />

      {/* Primary Navigation Rail */}

      <Sidebar 
        currentView={currentView}
        setView={setView}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
        tenants={INITIAL_TENANTS}
        selectedTenant={selectedTenant}
        setSelectedTenant={setSelectedTenant}
        isConnected={isConnected}
        user={user}
        onLogout={() => signOut(auth)}
      />

      {/* Main interactive panel */}
      {currentView === "tables" && (
        <div className="flex-1 flex overflow-hidden">
          <TableMap 
            tables={tables}
            onSelectTable={(id) => {
              setSelectedTableId(id);
              setView("pos"); // navigate straight to POS launched upon selecting tables for perfect dining loops
            }}
            selectedTableId={selectedTableId}
            selectedTenant={selectedTenant}
            darkMode={darkMode}
            onTransferTable={handleTransferTable}
          />
          <ActiveComanda 
            table={activeTableObj}
            selectedTenant={selectedTenant}
            darkMode={darkMode}
            onUpdateQty={handleUpdateItemQty}
            onRemoveItem={handleRemoveItem}
            onCloseAccount={handleCloseAccountAndCheckout}
            onRequestBillingState={handleRequestBillingState}
            showMobileOpen={isComandaOpenMobile}
            onCloseMobile={() => setIsComandaOpenMobile(false)}
          />
        </div>
      )}

      {currentView === "pos" && (
        <div className="flex-1 flex overflow-hidden">
          {/* Central Products Grid */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* POS Header query search */}
            <div className={`p-6 border-b shrink-0 flex flex-col xl:flex-row xl:items-center justify-between gap-6 ${
              darkMode ? "bg-zinc-950/40" : "bg-white border-slate-200"
            }`}>
              {/* Operative Destination Selectors */}
              <div className="flex flex-col gap-2.5">
                <span className="text-[10px] font-black uppercase text-zinc-500 tracking-wider">
                  Destino do Lançamento
                </span>
                
                <div className="flex flex-wrap items-center gap-2">
                  {/* Direct Sale / Counter button */}
                  <button
                    onClick={() => {
                      setSelectedTableId("direct");
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 select-none transition-all border ${
                      selectedTableId === "direct"
                        ? "text-white shadow-sm border-transparent"
                        : darkMode
                          ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-400"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-500"
                    }`}
                    style={selectedTableId === "direct" ? { backgroundColor: selectedTenant.primaryColor } : undefined}
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Balcão (Venda Direta)</span>
                  </button>

                  {/* Floor Table launching button */}
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        const firstPhysical = tables.find(t => t.id !== "direct" && !t.id.startsWith("direct_order_") && t.id !== "delivery" && !t.id.startsWith("delivery_order_"));
                        if (firstPhysical) {
                          setSelectedTableId(firstPhysical.id);
                        }
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 select-none transition-all border ${
                        selectedTableId !== "direct" && selectedTableId !== "delivery"
                          ? "text-white shadow-sm border-transparent"
                          : darkMode
                            ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-400"
                            : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-500"
                      }`}
                      style={selectedTableId !== "direct" && selectedTableId !== "delivery" ? { backgroundColor: selectedTenant.primaryColor } : undefined}
                    >
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      <span>Lançar em Mesa</span>
                    </button>

                    {/* Quick floor tables choosing dropdown list */}
                    {selectedTableId !== "direct" && selectedTableId !== "delivery" && (
                      <select
                        value={selectedTableId || ""}
                        onChange={(e) => {
                          if (e.target.value) {
                            setSelectedTableId(e.target.value);
                          }
                        }}
                        className={`p-1.5 rounded-xl text-xs font-extrabold outline-none border transition-all ${
                          darkMode 
                            ? "bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800" 
                            : "bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        {tables
                          .filter(t => t.id !== "direct" && !t.id.startsWith("direct_order_") && t.id !== "delivery" && !t.id.startsWith("delivery_order_"))
                          .map(t => (
                            <option key={t.id} value={t.id}>
                              Mesa {t.number} ({t.status === "IDLE" ? "Livre" : "Ocupada"})
                            </option>
                          ))
                        }
                      </select>
                    )}
                  </div>

                  {/* Delivery Sale button */}
                  <button
                    onClick={() => {
                      setSelectedTableId("delivery");
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 select-none transition-all border ${
                      selectedTableId === "delivery"
                        ? "text-white shadow-sm border-transparent"
                        : darkMode
                          ? "bg-zinc-900 border-zinc-800 hover:bg-zinc-800 text-zinc-400"
                          : "bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-500"
                    }`}
                    style={selectedTableId === "delivery" ? { backgroundColor: selectedTenant.primaryColor } : undefined}
                  >
                    <Truck className="w-3.5 h-3.5" />
                    <span>Lançar Delivery</span>
                  </button>
                </div>

                {/* Direct customers name keyboard input */}
                {selectedTableId === "direct" && (
                  <div className="flex items-center gap-2 animate-fadeIn">
                    <input
                      type="text"
                      value={directCustomerName}
                      onChange={(e) => handleUpdateDirectCustomerName(e.target.value)}
                      placeholder="Nome do Cliente (para entrega)..."
                      className={`w-full max-w-[280px] p-2 text-xs font-bold outline-none rounded-xl border transition-all ${
                        darkMode 
                          ? "bg-zinc-950 border-zinc-800 text-white focus:border-zinc-700" 
                          : "bg-white border-slate-200 text-slate-900 focus:border-slate-400"
                      }`}
                    />
                  </div>
                )}

                {/* Delivery customer choosing & creation panel */}
                {selectedTableId === "delivery" && (
                  <div className="flex flex-col gap-3 p-4 rounded-2xl border max-w-2xl w-full animate-fadeIn mt-1.5 transition-all bg-amber-500/5 border-amber-500/10">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        value={selectedCustomerId}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSelectedCustomerId(val);
                          const cust = customers.find(c => c.id === val);
                          if (cust) {
                            const formattedMobile = cust.mobile 
                              ? `${cust.countryCode || "+55"} (${cust.mobile.slice(0,2)}) ${cust.mobile.slice(2, 7)}-${cust.mobile.slice(7)}`
                              : (cust as any).phone || "";
                            
                            const addressString = cust.street 
                              ? `${cust.street}, ${cust.number}${cust.complement ? ` - ${cust.complement}` : ""}${cust.block ? ` (Bl ${cust.block})` : ""}${cust.apartment ? ` (Ap ${cust.apartment})` : ""}, ${cust.neighborhood} - ${cust.city}${cust.cep ? ` (CEP: ${cust.cep})` : ""}`
                              : (cust as any).address || "";

                            // Update the "delivery" table customer details
                            const updatedTables = tables.map(t => {
                              if (t.id === "delivery") {
                                return {
                                  ...t,
                                  customerName: cust.name,
                                  customerPhone: formattedMobile,
                                  customerAddress: addressString,
                                  customerDeliveryFee: cust.deliveryFee !== undefined ? cust.deliveryFee : 3.00
                                };
                              }
                              return t;
                            });
                            saveTables(updatedTables);
                          } else {
                            // Clear
                            const updatedTables = tables.map(t => {
                              if (t.id === "delivery") {
                                return {
                                  ...t,
                                  customerName: undefined,
                                  customerPhone: undefined,
                                  customerAddress: undefined,
                                  customerDeliveryFee: undefined
                                };
                              }
                              return t;
                            });
                            saveTables(updatedTables);
                          }
                        }}
                        className={`p-2 rounded-xl text-xs font-bold outline-none border transition-all flex-1 min-w-[200px] ${
                          darkMode 
                            ? "bg-zinc-900 border-zinc-800 text-white hover:bg-zinc-800" 
                            : "bg-white border-slate-200 text-slate-800 hover:bg-slate-50"
                        }`}
                      >
                        <option value="">-- Selecione o Cliente para Entrega --</option>
                        {customers.map(c => {
                          const formattedMobile = c.mobile 
                            ? `${c.countryCode || "+55"} (${c.mobile.slice(0,2)}) ${c.mobile.slice(2,7)}-${c.mobile.slice(7)}`
                            : (c as any).phone || "";
                          const addressString = c.street 
                            ? `${c.street}, ${c.number}${c.complement ? ` - ${c.complement}` : ""}${c.neighborhood ? ` - ${c.neighborhood}` : ""}`
                            : (c as any).address || "";

                          return (
                            <option key={c.id} value={c.id}>
                              {c.name} ({formattedMobile}) - {addressString}
                            </option>
                          );
                        })}
                      </select>

                      <button
                        onClick={() => setShowAddNewCustomer(!showAddNewCustomer)}
                        className={`px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                          showAddNewCustomer
                            ? "bg-rose-500/20 border-rose-500/30 text-rose-500 hover:bg-rose-500/30"
                            : darkMode
                              ? "bg-zinc-800 border-zinc-700 text-zinc-300 hover:bg-zinc-700"
                              : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {showAddNewCustomer ? "Cancelar Cadastro" : "+ Novo Cliente"}
                      </button>
                    </div>

                    {showAddNewCustomer && (
                      <div className={`p-5 rounded-2xl border space-y-4 w-full animate-fadeIn shadow-2xl relative ${
                        darkMode ? "bg-zinc-950 border-zinc-900" : "bg-white border-slate-200"
                      }`}>
                        {/* Heading */}
                        <div className="border-b pb-2.5 flex items-center justify-between border-dashed border-amber-500/20">
                          <div>
                            <span className="text-[10px] uppercase font-black tracking-widest text-amber-500 block">CADASTRO EXCLUSIVO DA ENTREGA</span>
                            <h3 className="text-[10px] font-black opacity-60">REGISTRO UNIFICADO DE CLIENTES DE DELIVERY</h3>
                          </div>
                          <div className="px-2 py-0.5 rounded text-[8.5px] font-mono font-black bg-amber-500/10 text-amber-500 border border-amber-500/20">
                            CÓDIGO: AUTOMÁTICO
                          </div>
                        </div>

                        <div className="space-y-3">
                          {/* Nome / Razão Social */}
                          <div>
                            <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Nome ou Razão Social do Cliente *</label>
                            <input
                              type="text"
                              placeholder="Filtro Nome Completo do Integrante"
                              value={newCustomerName}
                              onChange={(e) => setNewCustomerName(e.target.value)}
                              className={`w-full p-2 text-xs font-bold font-sans outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                darkMode ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                              }`}
                            />
                          </div>

                          {/* Row: Celular / Telefone Único (Primary Key) e DDI / DDD */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {/* Country Code */}
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">DDI (País)</label>
                              <input
                                type="text"
                                placeholder="+55"
                                value={newCustomerCountryCode}
                                onChange={(e) => setNewCustomerCountryCode(e.target.value)}
                                className={`w-full p-2 text-xs font-mono font-bold text-center outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                                }`}
                              />
                            </div>

                            {/* Celular / Contato Único */}
                            <div className="sm:col-span-2">
                              <label className="block text-[9.5px] font-black uppercase mb-1 text-amber-500 flex items-center justify-between">
                                <span>Celular (Chave-Primária Única) *</span>
                                <span className="text-[8px] font-normal opacity-50 lowercase">(primarykey)</span>
                              </label>
                              <input
                                type="text"
                                placeholder="(11) 98765-4321"
                                value={newCustomerMobile}
                                onChange={(e) => handleCelularChange(e.target.value)}
                                className={`w-full p-2 text-xs font-mono font-bold outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                  duplicateMobileError 
                                    ? "border-red-500 bg-red-500/5 text-red-500" 
                                    : darkMode 
                                      ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" 
                                      : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                                }`}
                              />
                              {duplicateMobileError && (
                                <p className="text-[8.5px] font-black text-red-500 mt-1 animate-pulse">{duplicateMobileError}</p>
                              )}
                            </div>
                          </div>

                          {/* Row: CEP e Rua */}
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                            <div className="sm:col-span-1">
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">CEP</label>
                              <input
                                type="text"
                                placeholder="06750-000"
                                value={newCustomerCep}
                                onChange={(e) => setNewCustomerCep(e.target.value)}
                                className={`w-full p-2 text-xs font-mono outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                                }`}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Logradouro / Nome da Rua *</label>
                              <input
                                type="text"
                                placeholder="Avenida das Flores, Centro..."
                                value={newCustomerStreet}
                                onChange={(e) => setNewCustomerStreet(e.target.value)}
                                className={`w-full p-2 text-xs font-bold outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                                }`}
                              />
                            </div>
                          </div>

                          {/* Row: Número, Bloco, AP, Fone Fixo */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Número *</label>
                              <input
                                type="text"
                                placeholder="Nº 123"
                                value={newCustomerNumber}
                                onChange={(e) => setNewCustomerNumber(e.target.value)}
                                className={`w-full p-2 text-xs font-bold text-center outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Bloco</label>
                              <input
                                type="text"
                                placeholder="Ex: Bloco B"
                                value={newCustomerBlock}
                                onChange={(e) => setNewCustomerBlock(e.target.value)}
                                className={`w-full p-2 text-xs font-bold text-center outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200"
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Apto / Casa</label>
                              <input
                                type="text"
                                placeholder="Ex: Ap 34"
                                value={newCustomerApartment}
                                onChange={(e) => setNewCustomerApartment(e.target.value)}
                                className={`w-full p-2 text-xs font-bold text-center outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200"
                                }`}
                              />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Telefone Fixo</label>
                              <input
                                type="text"
                                placeholder="Ex: 1141412211"
                                value={newCustomerPhone}
                                onChange={(e) => setNewCustomerPhone(e.target.value)}
                                className={`w-full p-2 text-xs font-mono outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                                }`}
                              />
                            </div>
                          </div>

                          {/* Row: Bairro, Cidade, Complemento, Ponto de Referência */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Bairro *</label>
                              <input
                                type="text"
                                placeholder="Ex: Centro"
                                value={newCustomerNeighborhood}
                                onChange={(e) => setNewCustomerNeighborhood(e.target.value)}
                                className={`w-full p-2 text-xs font-bold outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/20 transition-all ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white focus:border-zinc-700" : "bg-slate-50 border-slate-200 text-slate-900 focus:border-slate-300"
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Cidade *</label>
                              <input
                                type="text"
                                placeholder="Taboão da Serra"
                                value={newCustomerCity}
                                onChange={(e) => setNewCustomerCity(e.target.value)}
                                className={`w-full p-2 text-xs font-bold outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Complemento</label>
                              <input
                                type="text"
                                placeholder="Frente / Fundos"
                                value={newCustomerComplement}
                                onChange={(e) => setNewCustomerComplement(e.target.value)}
                                className={`w-full p-2 text-xs font-bold outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Ponto Referência</label>
                              <input
                                type="text"
                                placeholder="Perto do Mercado"
                                value={newCustomerReferencePoint}
                                onChange={(e) => setNewCustomerReferencePoint(e.target.value)}
                                className={`w-full p-2 text-xs font-bold outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-800"
                                }`}
                              />
                            </div>
                          </div>

                          {/* Row: Limite de Crédito e Taxa de Entrega */}
                          <div className="grid grid-cols-2 gap-3 pb-1.5 border-b border-dashed border-amber-500/10">
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Limite Crédito R$</label>
                              <input
                                type="number"
                                placeholder="100.00"
                                value={newCustomerCreditLimit}
                                onChange={(e) => setNewCustomerCreditLimit(e.target.value)}
                                className={`w-full p-2 text-xs font-mono font-bold outline-none rounded-xl border ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                                }`}
                              />
                            </div>
                            <div>
                              <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70 text-amber-500 font-black">Tx. Entrega R$</label>
                              <input
                                type="number"
                                step="0.5"
                                placeholder="3.00"
                                value={newCustomerDeliveryFee}
                                onChange={(e) => setNewCustomerDeliveryFee(e.target.value)}
                                className={`w-full p-2 text-xs font-mono font-bold outline-none rounded-xl border focus:border-amber-500/35 focus:ring-1 focus:ring-amber-500/20 ${
                                  darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                                }`}
                              />
                            </div>
                          </div>

                          {/* Observação para Venda */}
                          <div>
                            <label className="block text-[9.5px] font-black uppercase mb-1 opacity-70">Observação para Venda</label>
                            <textarea
                              rows={2}
                              placeholder="Filtro de detalhes fone, horários ou entrega especial..."
                              value={newCustomerNotes}
                              onChange={(e) => setNewCustomerNotes(e.target.value)}
                              className={`w-full p-2 text-xs font-medium outline-none rounded-xl border focus:ring-2 focus:ring-amber-500/10 ${
                                darkMode ? "bg-zinc-900 border-zinc-800 text-white" : "bg-slate-50 border-slate-200 text-slate-900"
                              }`}
                            />
                          </div>

                          <button
                            onClick={() => {
                              if (!newCustomerName || !newCustomerMobile) {
                                alert("Erro: Nome Completo e Celular são de preenchimento obrigatório!");
                                return;
                              }
                              if (duplicateMobileError) {
                                alert("Celular já registrado! Este campo funciona como chave única primária.");
                                return;
                              }

                              const formattedMobile = `${newCustomerCountryCode} ${newCustomerMobile}`;
                              const fullAddr = `${newCustomerStreet}, ${newCustomerNumber}${newCustomerComplement ? ` - ${newCustomerComplement}` : ""}${newCustomerBlock ? ` (Bl ${newCustomerBlock})` : ""}${newCustomerApartment ? ` (Ap ${newCustomerApartment})` : ""}, ${newCustomerNeighborhood} - ${newCustomerCity}`;

                              const newCust: Customer = {
                                id: "cust_" + Date.now().toString(),
                                name: newCustomerName,
                                cep: newCustomerCep,
                                street: newCustomerStreet,
                                number: newCustomerNumber,
                                block: newCustomerBlock,
                                apartment: newCustomerApartment,
                                neighborhood: newCustomerNeighborhood,
                                city: newCustomerCity,
                                complement: newCustomerComplement,
                                referencePoint: newCustomerReferencePoint,
                                phone: newCustomerPhone,
                                countryCode: newCustomerCountryCode,
                                mobile: newCustomerMobile,
                                creditLimit: parseFloat(newCustomerCreditLimit) || 0,
                                deliveryFee: parseFloat(newCustomerDeliveryFee) || 0,
                                notes: newCustomerNotes
                              };

                              // Grava o cliente no Firestore
                              setDoc(doc(db, `customers_${selectedTenant.id}`, newCust.id), newCust);
                              setSelectedCustomerId(newCust.id);
                              
                              // Pre-fill delivery table
                              const updatedTables = tables.map(t => {
                                if (t.id === "delivery") {
                                  return {
                                    ...t,
                                    customerName: newCust.name,
                                    customerPhone: formattedMobile,
                                    customerAddress: fullAddr,
                                    customerDeliveryFee: newCust.deliveryFee
                                  };
                                }
                                return t;
                              });
                              saveTables(updatedTables);

                              // clean inputs
                              setNewCustomerName("");
                              setNewCustomerCep("");
                              setNewCustomerStreet("");
                              setNewCustomerNumber("");
                              setNewCustomerBlock("");
                              setNewCustomerApartment("");
                              setNewCustomerNeighborhood("");
                              setNewCustomerCity("TABOAO DA SERRA");
                              setNewCustomerComplement("");
                              setNewCustomerReferencePoint("");
                              setNewCustomerPhone("");
                              setNewCustomerCountryCode("+55");
                              setNewCustomerMobile("");
                              setNewCustomerCreditLimit("100.00");
                              setNewCustomerDeliveryFee("3.00");
                              setNewCustomerNotes("");
                              setDuplicateMobileError(null);
                              setShowAddNewCustomer(false);
                            }}
                            className="w-full py-3.5 text-xs text-white font-black uppercase tracking-widest rounded-xl transition-all shadow-md mt-2"
                            style={{ backgroundColor: selectedTenant.primaryColor }}
                          >
                            SALVAR CLIENTE E SELECIONAR
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* SKU code Search Bar */}
              <div className={`flex items-center px-3 py-2 rounded-xl border max-w-sm w-full ${
                darkMode ? "bg-zinc-900 border-zinc-800" : "bg-slate-50 border-slate-200"
              }`}>
                <Search className="w-4.5 h-4.5 opacity-40 shrink-0 mr-2" />
                <input 
                  type="text" 
                  value={skuSearchQuery}
                  onChange={(e) => setSkuSearchQuery(e.target.value)}
                  placeholder="Pesquisar por Código SKU ou Nome..." 
                  className="bg-transparent border-none text-xs outline-none w-full"
                />
                {skuSearchQuery && (
                  <button onClick={() => setSkuSearchQuery("")} className="opacity-40 hover:opacity-100">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Sub-menu Navigation for categories */}
            <div className={`px-6 py-3 border-b shrink-0 flex items-center gap-2 overflow-x-auto ${
              darkMode ? "bg-zinc-950/20 border-zinc-900" : "bg-white border-slate-100"
            }`}>
              {categories.map((cat) => {
                const isCatActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setSkuSearchQuery(""); // clean filters
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold leading-none select-none shrink-0 transition-all flex items-center gap-2 ${
                      isCatActive 
                        ? "text-white shadow-sm" 
                        : darkMode 
                          ? "bg-zinc-900/40 border border-zinc-800 hover:bg-zinc-900 text-zinc-300" 
                          : "bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700"
                    }`}
                    style={isCatActive ? { backgroundColor: selectedTenant.primaryColor } : undefined}
                  >
                    <span>{cat.icon}</span>
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Products grid containers list */}
            <div className="flex-1 p-6 overflow-y-auto pb-24 md:p-6">
              {filteredProductsBySearch.length === 0 ? (
                <div className="h-full py-16 text-center text-xs opacity-35 italic flex flex-col items-center justify-center gap-2">
                  <Search className="w-8 h-8 opacity-40" />
                  <p>Nenhum produto cadastrado para esses termos filtrados nesta categoria.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProductsBySearch.map((product) => (
                    <ProductCard 
                      key={product.id}
                      product={product}
                      selectedTenant={selectedTenant}
                      darkMode={darkMode}
                      onAddProduct={handleLaunchProduct}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active Comanda Right Sidebar */}
          <ActiveComanda 
            table={activeTableObj}
            selectedTenant={selectedTenant}
            darkMode={darkMode}
            onUpdateQty={handleUpdateItemQty}
            onRemoveItem={handleRemoveItem}
            onCloseAccount={handleCloseAccountAndCheckout}
            onRequestBillingState={handleRequestBillingState}
            showMobileOpen={isComandaOpenMobile}
            onCloseMobile={() => setIsComandaOpenMobile(false)}
          />
        </div>
      )}

      {currentView === "kds" && (
        <KDSView 
          tables={tables}
          darkMode={darkMode}
          onUpdateItemStatusInKDS={handleUpdateItemStatusInKDS}
          onUpdateAllItemsInTable={handleUpdateAllItemsInTable}
        />
      )}

      {currentView === "reports" && (
        <ReportsView 
          sales={salesHistory}
          selectedTenant={selectedTenant}
          darkMode={darkMode}
          onClearHistory={() => saveSales([])}
        />
      )}

      {currentView === "config" && (
        <ConfigView 
          selectedTenant={selectedTenant}
          onUpdateTenantConfig={handleUpdateTenantConfig}
          categories={categories}
          products={products}
          onAddCustomProduct={handleAddCustomProduct}
          tableCount={totalTablesCount}
          onUpdateTableCount={handleUpdateTableCount}
          darkMode={darkMode}
        />
      )}

      {currentView === "inventory" && (
        <InventoryView 
          darkMode={darkMode}
          selectedTenant={selectedTenant}
          insumos={insumos}
          stockTransactions={stockTransactions}
          categories={categories}
          products={products}
          user={user}
        />
      )}


      {/* MODAL 3: Complements options and instructions choosing picker */}
      {complementsModalProduct && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 select-none">
          <div className={`w-full max-w-md rounded-2xl border p-6 flex flex-col gap-5 ${
            darkMode ? "bg-zinc-950 border-zinc-805 text-zinc-100" : "bg-white border-slate-200 text-slate-800"
          }`}>
            <div className="flex justify-between items-center pb-1.5 border-b dark:border-zinc-850">
              <div>
                <span className="text-[9px] font-mono opacity-40 uppercase font-bold">Modificadores Complementos</span>
                <h4 className="font-extrabold text-base tracking-tight">{complementsModalProduct.name}</h4>
              </div>
              <button 
                onClick={() => setComplementsModalProduct(null)}
                className="p-1 rounded-full dark:hover:bg-zinc-900 hover:bg-slate-100"
              >
                <X className="w-5 h-5 opacity-55" />
              </button>
            </div>

            {/* Complements sections options listing */}
            <div className="flex-1 overflow-y-auto space-y-5 max-h-[300px] text-left pr-1">
              {complementsModalProduct.complements.map((group) => {
                const isMulti = group.type === "multiple";
                return (
                  <div key={group.name} className="space-y-2">
                    <div className="flex justify-between items-center bg-zinc-900/20 p-2 rounded-lg border dark:border-zinc-850">
                      <span className="text-xs font-bold text-zinc-300 dark:text-zinc-200">{group.name}</span>
                      <span className="text-[9px] font-mono font-bold opacity-40 uppercase tracking-widest text-orange-400">
                        {isMulti ? "Multi escolha" : "Escolha Única"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 pl-1.5">
                      {group.items.map((opt) => {
                        const isSelected = selectedComplements.some(
                          (c) => c.groupName === group.name && c.complementName === opt.name
                        );
                        return (
                          <div
                            key={opt.name}
                            onClick={() => handleToggleComplementSelection(group.name, opt.name, opt.price, isMulti)}
                            className={`p-2.5 rounded-xl border cursor-pointer flex justify-between items-center text-xs font-semibold select-none transition-all hover:bg-zinc-900/30 ${
                              isSelected 
                                ? "bg-orange-500/10 border-orange-500" 
                                : "border-slate-100 dark:border-zinc-850 bg-transparent"
                            }`}
                            style={isSelected ? { borderColor: selectedTenant.primaryColor, backgroundColor: `${selectedTenant.primaryColor}10` } : undefined}
                          >
                            <span className={isSelected ? "font-extrabold text-orange-500" : ""} style={isSelected ? { color: selectedTenant.primaryColor } : undefined}>
                              {opt.name}
                            </span>
                            <span className="font-mono text-[10px] opacity-60">
                              {opt.price > 0 ? `+ ${selectedTenant.currency} ${opt.price.toFixed(2)}` : "Grátis"}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* Individual kitchen observations form */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 opacity-50 text-xs font-bold select-none">
                  <MessageSquare className="w-4 h-4" />
                  <span>Observações da Cozinha / Preparo</span>
                </div>
                <input 
                  type="text" 
                  value={individualNotes}
                  onChange={(e) => setIndividualNotes(e.target.value)}
                  placeholder="Ex: Sem cebola, ponto bem passado, maionese à parte..."
                  className={`w-full p-2.5 text-xs outline-none rounded-xl border ${
                    darkMode ? "bg-zinc-950 border-zinc-800 text-white" : "bg-white border-slate-150"
                  }`}
                />
              </div>
            </div>

            {/* Confirm Launch items and modifier triggers */}
            <button
              onClick={handleConfirmComplementsSelection}
              type="button"
              className="w-full py-3.5 text-white text-xs font-black uppercase tracking-widest rounded-xl transition-all shadow-md select-none mt-1"
              style={{ backgroundColor: selectedTenant.primaryColor }}
            >
              Confirmar Lançamento do Item
            </button>
          </div>
        </div>
      )}

      {/* Floating Action Button for mobile comanda */}
      {activeTableObj && (
        <button
          onClick={() => setIsComandaOpenMobile(true)}
          className="md:hidden fixed bottom-20 right-4 z-30 flex items-center gap-2.5 px-4 py-3.5 rounded-full text-xs font-black uppercase text-white shadow-xl transition-all active:scale-95"
          style={{ 
            backgroundColor: selectedTenant.primaryColor,
            boxShadow: `0 8px 24px ${selectedTenant.primaryColor}50`
          }}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Comanda Mesa {activeTableObj.number} ({selectedTenant.currency} {activeTableObj.items.reduce((total, item) => {
            const complementsCost = item.selectedComplements.reduce((sum, c) => sum + c.price, 0);
            return total + (item.price + complementsCost) * item.qty;
          }, 0).toFixed(2)})</span>
        </button>
      )}

      {/* Mobile Bottom Tab Bar */}
      <div className={`md:hidden fixed bottom-0 left-0 right-0 h-16 border-t z-30 flex items-center justify-around px-2 ${
        darkMode ? "bg-zinc-950 border-zinc-90 w-full" : "bg-white border-slate-200"
      }`} style={darkMode ? { borderColor: '#1F1F22' } : undefined}>
        <button
          onClick={() => {
            setView("tables");
            setIsComandaOpenMobile(false);
          }}
          className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
            currentView === "tables" ? "font-bold text-xs" : "opacity-50 hover:opacity-80 text-xs"
          }`}
          style={currentView === "tables" ? { color: selectedTenant.primaryColor } : undefined}
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-tight">Salão</span>
        </button>

        <button
          onClick={() => {
            setView("pos");
            setIsComandaOpenMobile(false);
          }}
          className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
            currentView === "pos" ? "font-bold text-xs" : "opacity-50 hover:opacity-80 text-xs"
          }`}
          style={currentView === "pos" ? { color: selectedTenant.primaryColor } : undefined}
        >
          <ShoppingBag className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-tight">PDV</span>
        </button>

        <button
          onClick={() => {
            setView("kds");
            setIsComandaOpenMobile(false);
          }}
          className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
            currentView === "kds" ? "font-bold text-xs" : "opacity-50 hover:opacity-80 text-xs"
          }`}
          style={currentView === "kds" ? { color: selectedTenant.primaryColor } : undefined}
        >
          <ChefHat className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-tight">Cozinha</span>
        </button>

        <button
          onClick={() => {
            setView("reports");
            setIsComandaOpenMobile(false);
          }}
          className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
            currentView === "reports" ? "font-bold text-xs" : "opacity-50 hover:opacity-80 text-xs"
          }`}
          style={currentView === "reports" ? { color: selectedTenant.primaryColor } : undefined}
        >
          <TrendingUp className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-tight">Caixa</span>
        </button>

        <button
          onClick={() => {
            setView("config");
            setIsComandaOpenMobile(false);
          }}
          className={`flex flex-col items-center gap-1 flex-1 py-1 transition-all ${
            currentView === "config" ? "font-bold text-xs" : "opacity-50 hover:opacity-80 text-xs"
          }`}
          style={currentView === "config" ? { color: selectedTenant.primaryColor } : undefined}
        >
          <Settings className="w-5 h-5" />
          <span className="text-[10px] uppercase font-bold tracking-tight">Ajustes</span>
        </button>
      </div>

    </div>
  );
}
