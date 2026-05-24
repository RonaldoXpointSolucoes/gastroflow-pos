import { Category, Product, Table, TableStatus, TenantConfig } from "./types";

export const INITIAL_TENANTS: TenantConfig[] = [
  {
    id: "gastroburguer",
    name: "GastroBurguer Gourmet",
    brandName: "🍔 GastroBurguer",
    primaryColor: "#f97316", // Laranja vibrante
    hasServiceCharge: true,
    serviceChargePercent: 10,
    currency: "R$"
  },
  {
    id: "sushiflow",
    name: "SushiFlow Zen Lounge",
    brandName: "🍣 SushiFlow",
    primaryColor: "#ef4444", // Vermelho elegante
    hasServiceCharge: true,
    serviceChargePercent: 12,
    currency: "R$"
  },
  {
    id: "pizzariarustica",
    name: "Rústica Pizza & Co.",
    brandName: "🍕 Pizzaria Rústica",
    primaryColor: "#06b6d4", // Ciano moderno
    hasServiceCharge: false,
    serviceChargePercent: 0,
    currency: "R$"
  }
];

export const INITIAL_CATEGORIES: Record<string, Category[]> = {
  gastroburguer: [
    { id: "burgers", name: "Burgers Gourmet", parentId: null, icon: "🍔", color: "bg-amber-500", order: 1 },
    { id: "artesanal", name: "Linha Rústica", parentId: "burgers", icon: "🪵", color: "bg-orange-600", order: 2 },
    { id: "bebidas", name: "Bebidas", parentId: null, icon: "🥤", color: "bg-blue-500", order: 3 },
    { id: "cervejas", name: "Cervezas", parentId: "bebidas", icon: "🍺", color: "bg-yellow-600", order: 4 },
    { id: "doces", name: "Sobremesas", parentId: null, icon: "🍦", color: "bg-pink-500", order: 5 }
  ],
  sushiflow: [
    { id: "sushi", name: "Sushis & Rolls", parentId: null, icon: "🍣", color: "bg-red-500", order: 1 },
    { id: "temaki", name: "Temakis Gigantes", parentId: "sushi", icon: "🍙", color: "bg-rose-600", order: 2 },
    { id: "bebidas", name: "Sakes & Bebidas", parentId: null, icon: "🍶", color: "bg-indigo-500", order: 3 },
    { id: "doces", name: "Doces Orientais", parentId: null, icon: "🍡", color: "bg-teal-500", order: 4 }
  ],
  pizzariarustica: [
    { id: "pizzas", name: "Pizzas Clássicas", parentId: null, icon: "🍕", color: "bg-cyan-500", order: 1 },
    { id: "doces", name: "Pizzas Doces", parentId: "pizzas", icon: "🍫", color: "bg-purple-600", order: 2 },
    { id: "bebidas", name: "Bebidas & Vinhos", parentId: null, icon: "🍷", color: "bg-red-600", order: 3 }
  ]
};

export const INITIAL_PRODUCTS: Record<string, Product[]> = {
  gastroburguer: [
    {
      id: "b1",
      catId: "burgers",
      name: "Gastro Monster Extra",
      sku: "101",
      price: 38.90,
      costPrice: 16.50,
      description: "Blend de costela 180g, queijo cheddar maçaricado, bacon crocante, cebola caramelizada e maionese defumada no pão brioche super leve.",
      image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [
        {
          name: "Ponto da Carne",
          type: "single",
          items: [
            { name: "Ao Ponto", price: 0 },
            { name: "Mal Passado", price: 0 },
            { name: "Bem Passado", price: 0 }
          ]
        },
        {
          name: "Adicionais",
          type: "multiple",
          items: [
            { name: "Extra Bacon (3 fatias)", price: 4.50 },
            { name: "Carne Extra (Blend 180g)", price: 10.00 },
            { name: "Cheddar Extra", price: 3.50 }
          ]
        }
      ],
      keyboardShortcut: "F1"
    },
    {
      id: "b2",
      catId: "burgers",
      name: "Rústico Smash Simples",
      sku: "102",
      price: 24.90,
      costPrice: 9.80,
      description: "Dois smash blends de 90g ultra prensados, duas fatias de queijo prato, picles artesanal, cebola roxa bem fina e molho especial GastroFlow.",
      image: "https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [
        {
          name: "Adicionais Smash",
          type: "multiple",
          items: [
            { name: "Queijo Cheddar Extra", price: 3.00 },
            { name: "Ovo Frito", price: 2.50 }
          ]
        }
      ],
      keyboardShortcut: "F2"
    },
    {
      id: "b3",
      catId: "artesanal",
      name: "Gastro Defumado de Costela",
      sku: "103",
      price: 44.90,
      costPrice: 19.50,
      description: "Costela desfiada cozida lentamente em cerveja preta na fumaça líquida, maionese verde, tomate grelhado e rúcula fresca.",
      image: "https://images.unsplash.com/photo-1586190848861-99aa4a171e90?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [],
      keyboardShortcut: "F3"
    },
    {
      id: "ds1",
      catId: "doces",
      name: "Brownie do Mestre",
      sku: "401",
      price: 18.00,
      costPrice: 6.20,
      description: "Brownie quente de chocolate belga, regado com calda artesanal de amendoim e uma generosa bola de sorvete de baunilha.",
      image: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [
        {
          name: "Caldinha Extra",
          type: "single",
          items: [
            { name: "Calda Quente de Nutella", price: 5.00 },
            { name: "Nozes Salpicadas", price: 3.00 }
          ]
        }
      ],
      keyboardShortcut: "F4"
    },
    {
      id: "rf1",
      catId: "bebidas",
      name: "Coca-Cola Zero Lata",
      sku: "201",
      price: 6.50,
      costPrice: 2.20,
      description: "Refrigerante lata 350ml bem gelado.",
      printerTarget: "bar",
      complements: [
        {
          name: "Serviço de Mesa",
          type: "single",
          items: [
            { name: "Com Gelo e Limão", price: 0 },
            { name: "Só com Gelo", price: 0 },
            { name: "Sem Gelo/Limão", price: 0 }
          ]
        }
      ],
      keyboardShortcut: "F5"
    },
    {
      id: "rf2",
      catId: "bebidas",
      name: "Suco Natural de Maracujá",
      sku: "202",
      price: 9.90,
      costPrice: 3.10,
      description: "Suco natural concentrado, batido na hora com água mineral ou leite.",
      printerTarget: "bar",
      complements: [
        {
          name: "Base e Açúcar",
          type: "single",
          items: [
            { name: "Com Água e Açúcar", price: 0 },
            { name: "Com Leite (Suiço)", price: 2.00 },
            { name: "Sem Açúcar (Adoçante)", price: 0 }
          ]
        }
      ],
      keyboardShortcut: "F6"
    },
    {
      id: "cv1",
      catId: "cervejas",
      name: "Chopp Pilsen Imaculada 400ml",
      sku: "301",
      price: 12.00,
      costPrice: 4.50,
      description: "Chopp artesanal extraído na pressão perfeita, cremoso e gelado com colarinho ideal.",
      printerTarget: "bar",
      complements: [],
      keyboardShortcut: "F7"
    },
    {
      id: "cv2",
      catId: "cervejas",
      name: "IPA Colorado 600ml",
      sku: "302",
      price: 24.00,
      costPrice: 11.00,
      description: "Famosa IPA da cervejaria Colorado com toque de rapadura e amargor marcante e equilibrado.",
      printerTarget: "bar",
      complements: [
        {
          name: "Acessório",
          type: "single",
          items: [
            { name: "Copo Americano", price: 0 },
            { name: "Copo Pint Congelado", price: 0 }
          ]
        }
      ],
      keyboardShortcut: "F8"
    }
  ],
  sushiflow: [
    {
      id: "s1",
      catId: "sushi",
      name: "Combo Shogun 18 Peças",
      sku: "501",
      price: 69.90,
      costPrice: 28.00,
      description: "6 fatias de salmão fresco, 4 uramakis filadélfia, 4 hossomakis, 4 niguiris com o toque sutil de azeite trufado.",
      image: "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [
        {
          name: "Shoyu Extra?",
          type: "single",
          items: [
            { name: "Tradicional", price: 0 },
            { name: "Light (Baixo Sódio)", price: 0 },
            { name: "Adicional de Tarê", price: 1.50 }
          ]
        }
      ],
      keyboardShortcut: "F1"
    },
    {
      id: "t1",
      catId: "temaki",
      name: "Temaki Salmão Maçaricado",
      sku: "530",
      price: 36.90,
      costPrice: 14.50,
      description: "Cone de alga crocante super recheado com arroz de sushi morno, salmão em cubos massaricado levemente com cream cheese e cebolinha fresca.",
      image: "https://images.unsplash.com/photo-1611143669185-af224c5e3252?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [],
      keyboardShortcut: "F2"
    },
    {
      id: "sb2",
      catId: "bebidas",
      name: "Sake importado Hakushika Gold",
      sku: "601",
      price: 32.00,
      costPrice: 15.00,
      description: "Dose premium de saquê japonês servido no tradicional copinho quadrado Masu com pedrinha de sal.",
      printerTarget: "bar",
      complements: [],
      keyboardShortcut: "F3"
    }
  ],
  pizzariarustica: [
    {
      id: "pz1",
      catId: "pizzas",
      name: "Margherita Especial do Chef",
      sku: "701",
      price: 52.00,
      costPrice: 19.50,
      description: "Molho de tomate pelado italiano, queijo mussarela fresca de búfala, manjericão gigante perfumado, tomate cereja e fio de azeite extravirgem.",
      image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [
        {
          name: "Borda Recheada",
          type: "single",
          items: [
            { name: "Sem Borda Recheada", price: 0 },
            { name: "Borda Catupiry Original", price: 8.00 },
            { name: "Borda Cheddar Cremoso", price: 8.00 }
          ]
        }
      ],
      keyboardShortcut: "F1"
    },
    {
      id: "pz2",
      catId: "doces",
      name: "Pizza Doce de Creme de Pistache",
      sku: "790",
      price: 48.00,
      costPrice: 22.00,
      description: "Massa leve de longa fermentação, generosa camada de brigadeiro gourmet de pistache e pedacinhos triturados torrados.",
      image: "https://images.unsplash.com/photo-1541832676-9b763b0239ab?auto=format&fit=crop&q=80&w=400",
      printerTarget: "cozinha",
      complements: [],
      keyboardShortcut: "F2"
    }
  ]
};

// Generates initial 12 tables for the POS
export const getInitialTables = (): Table[] => {
  const result: Table[] = [];
  for (let i = 1; i <= 12; i++) {
    const padded = String(i).padStart(2, "0");
    result.push({
      id: padded,
      number: padded,
      status: TableStatus.IDLE,
      items: []
    });
  }

  // Pre-open some tables to make the interface look alive and intuitive right away!
  result[1].status = TableStatus.OCCUPIED; // Table 02
  result[1].openedAt = Date.now() - 45 * 60 * 1000; // 45 min ago
  result[1].waiterId = "Carlos";
  result[1].items = [
    {
      id: "pre_item_1",
      productId: "b1",
      name: "Gastro Monster Extra",
      price: 38.90,
      qty: 2,
      selectedComplements: [
        { groupName: "Ponto da Carne", complementName: "Ao Ponto", price: 0 },
        { groupName: "Adicionais", complementName: "Extra Bacon (3 fatias)", price: 4.50 }
      ],
      notes: "Sem picles, capricha na maionese",
      status: 2, // READY
      timestamp: Date.now() - 30 * 60 * 1000,
      waiterId: "Carlos"
    } as any,
    {
      id: "pre_item_2",
      productId: "rf1",
      name: "Coca-Cola Zero Lata",
      price: 6.50,
      qty: 2,
      selectedComplements: [
        { groupName: "Serviço de Mesa", complementName: "Com Gelo e Limão", price: 0 }
      ],
      status: 3, // DELIVERED
      timestamp: Date.now() - 28 * 60 * 1000,
      waiterId: "Carlos"
    } as any
  ];

  result[4].status = TableStatus.OCCUPIED; // Table 05
  result[4].openedAt = Date.now() - 15 * 60 * 1000; // 15 min ago
  result[4].waiterId = "Juliana";
  result[4].items = [
    {
      id: "pre_item_3",
      productId: "b2",
      name: "Rústico Smash Simples",
      price: 24.90,
      qty: 1,
      selectedComplements: [],
      status: 1, // COOKING
      timestamp: Date.now() - 12 * 60 * 1000,
      waiterId: "Juliana"
    } as any,
    {
      id: "pre_item_4",
      productId: "cv1",
      name: "Chopp Pilsen Imaculada 400ml",
      price: 12.00,
      qty: 2,
      selectedComplements: [],
      status: 3, // DELIVERED
      timestamp: Date.now() - 10 * 60 * 1000,
      waiterId: "Juliana"
    } as any
  ];

  // Table 08 is asking for payment details
  result[7].status = TableStatus.BILLING; 
  result[7].openedAt = Date.now() - 80 * 60 * 1000; // 80 min ago
  result[7].waiterId = "Carlos";
  result[7].items = [
    {
      id: "pre_item_5",
      productId: "b3",
      name: "Gastro Defumado de Costela",
      price: 44.90,
      qty: 1,
      selectedComplements: [],
      status: 3,
      timestamp: Date.now() - 75 * 60 * 1000,
      waiterId: "Carlos"
    } as any,
    {
      id: "pre_item_6",
      productId: "ds1",
      name: "Brownie do Mestre",
      price: 18.00,
      qty: 1,
      selectedComplements: [
        { groupName: "Caldinha Extra", complementName: "Calda Quente de Nutella", price: 5.00 }
      ],
      status: 3,
      timestamp: Date.now() - 25 * 60 * 1000,
      waiterId: "Carlos"
    } as any,
    {
      id: "pre_item_7",
      productId: "cv2",
      name: "IPA Colorado 600ml",
      price: 24.00,
      qty: 3,
      selectedComplements: [],
      status: 3,
      timestamp: Date.now() - 60 * 60 * 1000,
      waiterId: "Carlos"
    } as any
  ];

  return result;
};
