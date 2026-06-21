import React, { useState, useEffect } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  PiggyBank, 
  Target, 
  ShoppingBag, 
  RefreshCw, 
  Plus, 
  Trash2, 
  BookOpen, 
  Database, 
  Lock, 
  CheckCircle2, 
  Wallet,
  X,
  Sparkles,
  Info
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { FinanceItem, NotionConfig } from "./types";

// Seed data representing an elite, expensive collection of assets, targets, and ledgers
const INITIAL_SEED_ITEMS: FinanceItem[] = [
  {
    id: "seed-1",
    name: "Consultancy Dividends",
    type: "earning",
    amount: 120000,
    targetAmount: null,
    category: "Income",
    date: "2026-06-21",
  },
  {
    id: "seed-2",
    name: "Executive Suite Rental",
    type: "spending",
    amount: 18500,
    targetAmount: null,
    category: "Lifestyle",
    date: "2026-06-20",
  },
  {
    id: "seed-3",
    name: "Dubai Skyline Getaway Saving",
    type: "saving",
    amount: 45000,
    targetAmount: null,
    category: "Future Pool",
    date: "2026-06-18",
  },
  {
    id: "seed-4",
    name: "Annual Reserve Goal",
    type: "saving-goal",
    amount: 325000,
    targetAmount: 450000,
    category: "Savings",
    date: "2026-06-15",
  },
  {
    id: "seed-5",
    name: "Patek Philippe Calatrava",
    type: "buying-goal",
    amount: 405000,
    targetAmount: 900000,
    category: "Watch",
    date: "2026-06-10",
  },
  {
    id: "seed-6",
    name: "Tesla Model S Reserve",
    type: "buying-goal",
    amount: 120000,
    targetAmount: 1000000,
    category: "Auto",
    date: "2026-06-12",
  }
];

export default function App() {
  // Local storage setup or seed data fallback
  const [items, setItems] = useState<FinanceItem[]>(() => {
    const saved = localStorage.getItem("bdt_finance_items");
    return saved ? JSON.parse(saved) : INITIAL_SEED_ITEMS;
  });

  // Track Notion configurations securely
  const [notionConfig, setNotionConfig] = useState<NotionConfig>(() => {
    const saved = localStorage.getItem("bdt_notion_config");
    return saved ? JSON.parse(saved) : { token: "", databaseId: "", isEnabled: false };
  });

  const [activeTab, setActiveTab] = useState<"dashboard" | "savings" | "buying" | "notion">("dashboard");
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncLogs, setSyncLogs] = useState<string[]>(["Local database operational."]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Add Item modals state handlers
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [newItemType, setNewItemType] = useState<"earning" | "spending" | "saving" | "saving-goal" | "buying-goal">("spending");
  const [newItemName, setNewItemName] = useState("");
  const [newItemAmount, setNewItemAmount] = useState("");
  const [newItemTarget, setNewItemTarget] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Lifestyle");

  // Save changes to local state
  useEffect(() => {
    localStorage.setItem("bdt_finance_items", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("bdt_notion_config", JSON.stringify(notionConfig));
  }, [notionConfig]);

  // Hook background Notion query if enabled
  useEffect(() => {
    if (notionConfig.isEnabled && notionConfig.token && notionConfig.databaseId) {
      triggerNotionSync(false);
    }
  }, []);

  // Elite currency formatter: ৳ 1,25,000
  const formatBDT = (value: number) => {
    return "৳ " + value.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  };

  // Portfolio aggregates
  const earnings = items.filter(i => i.type === "earning");
  const spendings = items.filter(i => i.type === "spending");
  const savings = items.filter(i => i.type === "saving");

  const totalEarningsVal = earnings.reduce((sum, i) => sum + i.amount, 0);
  const totalSpendingsVal = spendings.reduce((sum, i) => sum + i.amount, 0);
  const totalSavingsVal = savings.reduce((sum, i) => sum + i.amount, 0);

  // Liquidity calculation: Total Earnings - Spent - Allocated to savings pool
  const netLiquidValue = totalEarningsVal - totalSpendingsVal - totalSavingsVal;

  const savingsGoals = items.filter(i => i.type === "saving-goal");
  const buyingGoals = items.filter(i => i.type === "buying-goal");

  // Synchronise from Notion db via express proxy
  const triggerNotionSync = async (interactive = true) => {
    if (!notionConfig.token || !notionConfig.databaseId) {
      setErrorMessage("Please configure your Notion Integration Token and Database ID first.");
      if (interactive) setActiveTab("notion");
      return;
    }

    setIsSyncing(true);
    setErrorMessage(null);
    appendLog(`Contacting secure database proxy: ${notionConfig.databaseId.substring(0, 8)}...`);

    try {
      const response = await fetch("/api/notion/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: notionConfig.token,
          databaseId: notionConfig.databaseId,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        if (data.items && data.items.length > 0) {
          setItems(data.items);
          appendLog(`Success: Synchronized ${data.items.length} records instantly.`);
        } else {
          appendLog("Sync connected, but no records were found in the database.");
        }
      } else {
        const errorMsg = data.error || "Unknown server response.";
        setErrorMessage(errorMsg);
        appendLog(`Error: ${errorMsg}`);
      }
    } catch (err: any) {
      const fallbackMsg = err.message || "Failed to reach backend proxy.";
      setErrorMessage(fallbackMsg);
      appendLog(`Connection Error: ${fallbackMsg}`);
    } finally {
      setIsSyncing(false);
    }
  };

  const appendLog = (line: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setSyncLogs(prev => [`[${timestamp}] ${line}`, ...prev.slice(0, 19)]);
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItemName || !newItemAmount) return;

    const amt = parseFloat(newItemAmount);
    const trg = newItemTarget ? parseFloat(newItemTarget) : null;

    if (isNaN(amt)) return;

    const newItem: FinanceItem = {
      id: "local-" + Date.now().toString(),
      name: newItemName,
      type: newItemType,
      amount: amt,
      targetAmount: trg,
      category: newItemCategory || "Other",
      date: new Date().toISOString().split("T")[0],
    };

    setItems(prev => [newItem, ...prev]);
    appendLog(`Added custom item "${newItemName}".`);
    setShowAddModal(false);

    // Reset UI fields
    setNewItemName("");
    setNewItemAmount("");
    setNewItemTarget("");
  };

  const handleDeleteItem = (id: string, name: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
    appendLog(`Removed item "${name}".`);
  };

  const handleUpdateGoalProgress = (id: string, newAmt: number) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        return {
          ...item,
          amount: Math.max(0, Math.min(newAmt, item.targetAmount || newAmt))
        };
      }
      return item;
    }));
  };

  return (
    <div className="w-full min-h-screen bg-[#050505] md:bg-[#0a0a0a] flex items-center justify-center font-sans text-white p-0 md:p-4 overflow-x-hidden">
      
      {/* Responsive mobile viewport container: seamless on mobile, elegant frame on desktop */}
      <main className="w-full h-screen md:w-[360px] md:max-w-[360px] md:h-[740px] bg-[#050505] md:rounded-[48px] md:border-[6px] md:border-[#1a1a1a] md:shadow-[0_0_80px_rgba(0,0,0,0.8)] relative overflow-hidden flex flex-col">
        
        {/* Top ambient warm light decoration */}
        <div className="absolute top-0 left-0 w-full h-[300px] bg-gradient-to-b from-[#1a1a10] to-transparent opacity-40 pointer-events-none z-0" />

        {/* Dynamic header row holding BDT wallet indicators */}
        <header className="px-8 pt-10 pb-4 flex justify-between items-end relative z-10">
          <div className="space-y-1">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#888] font-semibold">Current Liquidity</p>
            <h1 className="text-3xl font-light tracking-tight text-white flex items-baseline">
              ৳ {netLiquidValue.toLocaleString("en-IN", { maximumFractionDigits: 0 })}
              <span className="text-[12px] text-[#D4AF37] ml-1 font-mono">.00</span>
            </h1>
          </div>
          
          {/* Circular system status pulse */}
          <div className="w-10 h-10 rounded-full border border-[#333] flex items-center justify-center bg-gradient-to-br from-[#222] to-[#000] relative">
            <div className="w-2 h-2 rounded-full bg-[#D4AF37] shadow-[0_0_8px_#D4AF37]" />
            {isSyncing && (
              <span className="absolute inset-0 rounded-full border-2 border-gold-400 border-t-transparent animate-spin" />
            )}
          </div>
        </header>

        {/* Subheader context bar showing Notion connectivity state */}
        <div className="px-8 pb-3 flex justify-between items-center text-[10px] text-stone-500 font-mono relative z-10">
          <div className="flex items-center gap-1">
            <div className={`w-1.5 h-1.5 rounded-full ${notionConfig.isEnabled ? "bg-emerald-500" : "bg-amber-500"}`} />
            <span>{notionConfig.isEnabled ? "NOTION IN SYNC" : "OFFLINE SANDBOX"}</span>
          </div>
          <button 
            onClick={() => triggerNotionSync(true)}
            className="hover:text-gold-400 active:scale-95 transition-all text-stone-400"
          >
            <RefreshCw className={`w-3 h-3 ${isSyncing ? "animate-spin text-gold-400" : ""}`} />
          </button>
        </div>

        {/* Dynamic Main App Viewport */}
        <section className="flex-1 overflow-y-auto px-6 py-2 pb-24 relative z-10 scroll-smooth focus:outline-none">

          {/* Quick Notice Banner on sync issues */}
          {errorMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -8 }} 
              animate={{ opacity: 1, y: 0 }}
              className="p-3 mb-4 rounded-2xl bg-red-950/40 border border-red-500/30 text-[11px] text-red-200 flex gap-2 items-start"
            >
              <Info className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-rose-400">Sync Fault</p>
                <p className="text-red-300/80 leading-relaxed text-[10px]">{errorMessage}</p>
                <button 
                  onClick={() => setActiveTab("notion")} 
                  className="mt-1 text-[#D4AF37] font-medium underline hover:text-gold-300"
                >
                  Configure params →
                </button>
              </div>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            {activeTab === "dashboard" && (
              <motion.div
                key="dashboard-view"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="space-y-5"
              >
                
                {/* 1. Monthly Savings Goal Section: Circular progress match against template */}
                {savingsGoals.length > 0 ? (
                  savingsGoals.slice(0, 1).map((goal) => {
                    const target = goal.targetAmount || 1;
                    const pct = Math.min(100, Math.round((goal.amount / target) * 100));
                    return (
                      <div key={goal.id} className="bg-gradient-to-br from-[#121212] to-[#080808] rounded-3xl p-5 border border-[#222] shadow-xl relative overflow-hidden">
                        <div className="absolute -right-10 -top-10 w-32 h-32 bg-[#D4AF37] opacity-[0.03] blur-3xl" />
                        
                        <div className="flex justify-between items-start mb-4">
                          <div className="space-y-0.5">
                            <h2 className="text-xs uppercase font-semibold text-stone-400 tracking-wider">MONTHLY RESERVES</h2>
                            <p className="text-[11px] text-[#888] truncate max-w-[160px]">{goal.name}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[#D4AF37] text-sm font-semibold">{pct}%</p>
                            <span className="text-[10px] text-stone-500 font-mono">Completed</span>
                          </div>
                        </div>

                        {/* Immersive Circular dial inside widget */}
                        <div className="relative h-24 flex items-center justify-center">
                          <svg className="w-20 h-20 transform -rotate-90">
                            <circle cx="40" cy="40" r="34" stroke="#141414" strokeWidth="5" fill="transparent" />
                            <circle 
                              cx="40" 
                              cy="40" 
                              r="34" 
                              stroke="#D4AF37" 
                              strokeWidth="5" 
                              fill="transparent" 
                              strokeDasharray={2 * Math.PI * 34}
                              strokeDashoffset={2 * Math.PI * 34 * (1 - pct / 100)}
                              strokeLinecap="round" 
                              className="drop-shadow-[0_0_4px_rgba(212,175,55,0.4)] transition-all duration-300"
                            />
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-[9px] text-[#555] uppercase tracking-tighter">Saved Target</span>
                            <span className="text-[11px] font-semibold">{formatBDT(goal.amount)}</span>
                          </div>
                        </div>

                        {/* Discretionary range controller slider */}
                        <div className="mt-4 bg-[#0a0a0a]/80 p-2 rounded-xl border border-white/5 space-y-1">
                          <div className="flex justify-between text-[9px] text-stone-500">
                            <span>Adjust allocation:</span>
                            <span className="text-[#D4AF37]">{formatBDT(goal.amount)}</span>
                          </div>
                          <input
                            type="range"
                            min="0"
                            max={target}
                            step={Math.round(target / 100) || 500}
                            value={goal.amount}
                            onChange={(e) => handleUpdateGoalProgress(goal.id, parseFloat(e.target.value))}
                            className="w-full h-0.5 bg-zinc-800 rounded appearance-none cursor-pointer accent-[#D4AF37]"
                          />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="bg-gradient-to-br from-[#121212] to-[#080808] rounded-3xl p-5 border border-[#222] text-center">
                    <Target className="w-8 h-8 text-stone-600 mx-auto mb-2 opacity-60" />
                    <p className="text-xs text-stone-400">No Savings Goals configured.</p>
                    <button 
                      onClick={() => {
                        setNewItemType("saving-goal");
                        setNewItemCategory("Savings");
                        setNewItemTarget("200000");
                        setShowAddModal(true);
                      }}
                      className="mt-2 text-[10px] text-[#D4AF37] uppercase tracking-wider underline"
                    >
                      Set Goals +
                    </button>
                  </div>
                )}

                {/* 2. Buy Intentions Card Area */}
                <div className="space-y-3.5">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="text-[11px] uppercase tracking-widest text-[#888] font-bold">Acquisition Goals</h3>
                    <span 
                      onClick={() => setActiveTab("buying")}
                      className="text-[10px] text-[#D4AF37] underline underline-offset-4 cursor-pointer opacity-80"
                    >
                      Manage
                    </span>
                  </div>

                  {buyingGoals.length === 0 ? (
                    <div className="bg-[#0d0d0d] rounded-2xl p-4 border border-[#1a1a1a] text-center text-xs text-stone-500">
                      No acquisition desires.
                    </div>
                  ) : (
                    buyingGoals.slice(0, 2).map((goal) => {
                      const target = goal.targetAmount || 1;
                      const pct = Math.min(100, Math.round((goal.amount / target) * 100));
                      // Get clean character visual representative based on title
                      let emoji = "💎";
                      const lower = goal.name.toLowerCase();
                      if (lower.includes("watch") || lower.includes("rolex") || lower.includes("patek")) emoji = "⌚";
                      if (lower.includes("car") || lower.includes("tesla") || lower.includes("vehicle")) emoji = "🚘";
                      if (lower.includes("desktop") || lower.includes("mac") || lower.includes("workstation")) emoji = "💻";
                      if (lower.includes("travel") || lower.includes("skyline") || lower.includes("trip")) emoji = "✈️";

                      return (
                        <div key={goal.id} className="bg-[#0d0d0d] rounded-2xl p-4 border border-[#1a1a1a] flex items-center space-x-4 relative">
                          <div className="w-11 h-11 rounded-xl bg-[#151515] border border-[#222] flex items-center justify-center text-xl shrink-0">
                            {emoji}
                          </div>
                          <div className="flex-1 min-w-0 space-y-1.5">
                            <div className="flex justify-between text-[11px] font-medium leading-none">
                              <span className="text-[#ccc] truncate max-w-[130px]">{goal.name}</span>
                              <span className="text-[#D4AF37] font-mono shrink-0">{pct}%</span>
                            </div>
                            <div className="w-full h-[3px] bg-[#1a1a1a] rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-[#D4AF37] to-[#B8860B] shadow-[0_0_8px_rgba(212,175,55,0.3)] transition-all duration-300"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="flex justify-between text-[8.5px] text-stone-500 font-mono">
                              <span>Allocated {formatBDT(goal.amount)}</span>
                              <span>Target {formatBDT(target)}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Recent Ledger Cashflows */}
                <div className="space-y-3 pt-2">
                  <div className="flex justify-between items-center px-1">
                    <h3 className="text-[11px] uppercase tracking-widest text-[#888] font-bold">Recent Ledger</h3>
                    <span 
                      onClick={() => {
                        setNewItemType("spending");
                        setNewItemCategory("Lifestyle");
                        setShowAddModal(true);
                      }}
                      className="text-[10px] text-[#D4AF37] cursor-pointer hover:underline"
                    >
                      + Entry
                    </span>
                  </div>

                  <div className="space-y-2">
                    {items.filter(i => ["earning", "spending", "saving"].includes(i.type)).length === 0 ? (
                      <p className="text-center text-[11px] py-4 text-stone-600 font-mono">Ledger is clean.</p>
                    ) : (
                      items
                        .filter(i => ["earning", "spending", "saving"].includes(i.type))
                        .slice(0, 4)
                        .map((item) => {
                          const isIncome = item.type === "earning";
                          const isSaving = item.type === "saving";
                          
                          return (
                            <div 
                              key={item.id} 
                              className={`flex justify-between items-center p-3 rounded-lg border-l transition-all bg-gradient-to-r ${
                                isIncome 
                                  ? "border-emerald-500 from-[#0d0d0d] to-transparent" 
                                  : isSaving 
                                    ? "border-amber-500 from-[#0d0d0d] to-transparent" 
                                    : "border-[#D4AF37] from-[#0d0d0d] to-transparent"
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="text-[13px] text-stone-200 truncate pr-2 font-medium">{item.name}</div>
                                <div className="text-[9px] text-stone-500 font-mono flex gap-1.5 uppercase mt-0.5">
                                  <span>{item.date}</span>
                                  <span>•</span>
                                  <span className="text-stone-400">{item.category}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 font-mono shrink-0">
                                <span className={`text-[12px] font-semibold ${
                                  isIncome 
                                    ? "text-emerald-400" 
                                    : isSaving 
                                      ? "text-amber-400" 
                                      : "text-rose-400"
                                }`}>
                                  {isIncome ? "+" : isSaving ? "→" : "-"}৳ {item.amount.toLocaleString()}
                                </span>
                                <button 
                                  onClick={() => handleDeleteItem(item.id, item.name)}
                                  className="text-[10px] text-stone-600 hover:text-red-400 p-0.5"
                                >
                                  <X className="w-3 h-3 hover:text-rose-400" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>

              </motion.div>
            )}

            {/* Savings Goals full list view */}
            {activeTab === "savings" && (
              <motion.div
                key="savings-view"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center px-1">
                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-light">Savings Reserve Blocks</h2>
                    <p className="text-[10px] text-stone-500">Lock assets for future liquidity wealth</p>
                  </div>
                  <button
                    onClick={() => {
                      setNewItemType("saving-goal");
                      setNewItemCategory("Savings");
                      setNewItemTarget("150000");
                      setShowAddModal(true);
                    }}
                    className="py-1 px-2 text-[10px] bg-[#D4AF37] text-black font-bold uppercase rounded-lg hover:bg-gold-500"
                  >
                    + Target
                  </button>
                </div>

                <div className="space-y-3.5">
                  {savingsGoals.length === 0 ? (
                    <div className="p-8 text-center bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl">
                      <p className="text-xs text-stone-500 font-mono">No active saving objectives registered.</p>
                    </div>
                  ) : (
                    savingsGoals.map((goal) => {
                      const target = goal.targetAmount || 1;
                      const pct = Math.min(100, Math.round((goal.amount / target) * 100));
                      
                      return (
                        <div key={goal.id} className="bg-[#0D0D0D] border border-[#1A1A1A] p-4 rounded-2xl space-y-3 relative overflow-hidden">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-xs font-semibold text-white">{goal.name}</h4>
                              <span className="text-[8.5px] bg-[#1a1a1a] border border-[#2c2c2c] text-[#D4AF37] px-2 py-0.5 rounded font-mono uppercase">
                                PROGRESS {pct}%
                              </span>
                            </div>
                            <button 
                              onClick={() => handleDeleteItem(goal.id, goal.name)}
                              className="text-stone-600 hover:text-red-400 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Line tracker */}
                          <div className="space-y-1">
                            <div className="w-full h-1 bg-[#151515] rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-[#D4AF37] to-amber-500 transition-all duration-300" style={{ width: `${pct}%` }} />
                            </div>
                            <div className="flex justify-between text-[9px] text-[#777] font-mono">
                              <span>Allocated {formatBDT(goal.amount)}</span>
                              <span>Target {formatBDT(target)}</span>
                            </div>
                          </div>

                          {/* Incrementor */}
                          <div className="pt-1.5 flex flex-col gap-1 bg-[#050505] p-2 rounded-xl">
                            <div className="flex justify-between text-[9px] text-[#D4AF37] px-0.5">
                              <span>Local Allocation Shift:</span>
                              <span className="font-bold">{formatBDT(goal.amount)}</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max={target}
                              step={Math.round(target / 100) || 500}
                              value={goal.amount}
                              onChange={(e) => handleUpdateGoalProgress(goal.id, parseFloat(e.target.value))}
                              className="w-full h-0.5 bg-zinc-800 rounded appearance-none cursor-ew-resize accent-[#D4AF37]"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}

            {/* Buying Goals full view */}
            {activeTab === "buying" && (
              <motion.div
                key="buying-view"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                <div className="flex justify-between items-center px-1">
                  <div>
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-light">Acquisition Desires</h2>
                    <p className="text-[10px] text-stone-500">Premium goals & wealth milestones</p>
                  </div>
                  <button
                    onClick={() => {
                      setNewItemType("buying-goal");
                      setNewItemCategory("Acquisition");
                      setNewItemTarget("500000");
                      setShowAddModal(true);
                    }}
                    className="py-1 px-2 text-[10px] bg-[#D4AF37] text-black font-bold uppercase rounded-lg hover:bg-gold-500"
                  >
                    + Goal
                  </button>
                </div>

                <div className="space-y-3.5">
                  {buyingGoals.length === 0 ? (
                    <div className="p-8 text-center bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl">
                      <p className="text-xs text-stone-500 font-mono">No buying goals registered.</p>
                    </div>
                  ) : (
                    buyingGoals.map((goal) => {
                      const target = goal.targetAmount || 1;
                      const pct = Math.min(100, Math.round((goal.amount / target) * 100));
                      
                      return (
                        <div key={goal.id} className="bg-[#0D0D0D] border border-[#1A1A1A] p-4 rounded-2xl space-y-3 relative overflow-hidden">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-xs font-semibold text-white">{goal.name}</h4>
                              <p className="text-[9px] text-[#777] font-mono">Target of {formatBDT(target)}</p>
                            </div>
                            <button 
                              onClick={() => handleDeleteItem(goal.id, goal.name)}
                              className="text-stone-600 hover:text-red-400 p-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Line progress element */}
                          <div className="space-y-1.5">
                            <div className="w-full h-1 bg-[#1a1a1a] rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-[#D4AF37] to-[#B8860B] transition-all duration-300" style={{ width: `${pct}%` }} />
                            </div>
                            <div className="flex justify-between text-[8.5px] text-stone-500 font-mono">
                              <span>Allocated: {formatBDT(goal.amount)}</span>
                              <span className="text-[#D4AF37] font-semibold">{pct}% Complete</span>
                            </div>
                          </div>

                          {/* Adjustment tool */}
                          <div className="pt-2 bg-[#050505]/60 p-2 rounded-xl flex flex-col gap-1">
                            <div className="flex justify-between text-[9px] text-stone-400">
                              <span>Locally Shift Funds:</span>
                              <span className="font-bold text-white">{formatBDT(goal.amount)}</span>
                            </div>
                            <input
                              type="range"
                              min="0"
                              max={target}
                              step={Math.round(target / 100) || 500}
                              value={goal.amount}
                              onChange={(e) => handleUpdateGoalProgress(goal.id, parseFloat(e.target.value))}
                              className="w-full h-0.5 bg-zinc-800 rounded appearance-none cursor-ew-resize accent-[#D4AF37]"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </motion.div>
            )}

            {/* Notion Database parameters tab */}
            {activeTab === "notion" && (
              <motion.div
                key="notion-view"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.15 }}
                className="space-y-4"
              >
                <div>
                  <h2 className="text-sm font-semibold uppercase tracking-wider">Notion Integrator</h2>
                  <p className="text-[10px] text-stone-500">Live automatic synchronization driver</p>
                </div>

                {/* Quick documentation guidance */}
                <div className="p-3 bg-[#0c0c0c] border border-gold-400/10 rounded-2xl text-[10.5px] text-stone-400 space-y-1.5 leading-relaxed">
                  <div className="flex items-center gap-1.5 text-gold-400 font-semibold font-display">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Database Struct Schema</span>
                  </div>
                  <p>
                    Please design your Notion database headers case-insensitively with:
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-[9.5px] font-mono text-stone-500">
                    <li><strong className="text-stone-300">Name</strong> (Title Property)</li>
                    <li><strong className="text-stone-300">Type</strong> (Select / Text: <code className="text-[#D4AF37]">earning, spending, saving, saving-goal, buying-goal</code>)</li>
                    <li><strong className="text-stone-300">Amount</strong> (Number size value)</li>
                    <li><strong className="text-stone-300">Target Amount</strong> (Number - total goals)</li>
                  </ul>
                </div>

                {/* Setup field structures */}
                <div className="bg-[#0b0b0b] rounded-2xl p-4 border border-[#1c1c1c] space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-[8.5px] uppercase font-mono tracking-wider text-stone-500 block">
                      Secret Integration Token
                    </label>
                    <div className="relative">
                      <input 
                        type="password"
                        placeholder="secret_Kla7u..."
                        value={notionConfig.token}
                        onChange={(e) => setNotionConfig(p => ({ ...p, token: e.target.value }))}
                        className="w-full text-xs p-2.5 rounded-xl bg-zinc-950 border border-white/5 outline-none focus:border-gold-400/35 text-stone-200"
                      />
                      <div className="absolute right-3 top-3">
                        <Lock className="w-3.5 h-3.5 text-stone-600" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[8.5px] uppercase font-mono tracking-wider text-stone-500 block">
                      32-Char Database ID
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. 5ab03a95d7324dfda73a27c73ff..."
                      value={notionConfig.databaseId}
                      onChange={(e) => setNotionConfig(p => ({ ...p, databaseId: e.target.value }))}
                      className="w-full text-xs p-2.5 rounded-xl bg-zinc-950 border border-white/5 outline-none focus:border-gold-400/35 text-stone-200 font-mono"
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs py-1.5">
                    <span className="text-stone-400 font-medium">Auto background sync</span>
                    <button
                      onClick={() => setNotionConfig(p => ({ ...p, isEnabled: !p.isEnabled }))}
                      className={`relative inline-flex h-4 w-8 items-center rounded-full transition-all ${
                        notionConfig.isEnabled ? "bg-[#D4AF37]" : "bg-stone-800"
                      }`}
                    >
                      <span className={`inline-block h-2.5 w-2.5 transform rounded-full bg-[#050505] transition-all ${
                        notionConfig.isEnabled ? "translate-x-4.5" : "translate-x-1"
                      }`} />
                    </button>
                  </div>

                  <button
                    onClick={() => triggerNotionSync(true)}
                    disabled={isSyncing}
                    className="w-full py-2 bg-gradient-to-r from-[#D4AF37] to-[#B8860B] text-black text-xs font-bold uppercase rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                    {isSyncing ? "Synchronizing..." : "Trigger Notion Pull"}
                  </button>
                </div>

                {/* Synclog terminals */}
                <div className="space-y-1.5 font-mono">
                  <h4 className="text-[9px] uppercase tracking-wider text-stone-500 font-semibold">Proxy Stream Output</h4>
                  <div className="bg-[#050505] p-3 rounded-xl border border-white/5 h-24 overflow-y-auto text-[9.5px] text-stone-500 space-y-1">
                    {syncLogs.length === 0 ? (
                      <em className="text-stone-700">No output logs standard.</em>
                    ) : (
                      syncLogs.map((log, index) => (
                        <div key={index} className={log.includes("Success") ? "text-emerald-400" : log.includes("Error") ? "text-rose-400" : ""}>
                          {log}
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </motion.div>
            )}
          </AnimatePresence>

        </section>

        {/* Global form modal for adding new ledger cash logs */}
        <AnimatePresence>
          {showAddModal && (
            <div className="absolute inset-x-0 bottom-0 top-0 bg-black/80 backdrop-blur-sm z-50 flex items-end justify-center">
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="w-full bg-[#0a0a0a] rounded-t-[32px] border-t border-[#222] p-6 space-y-5 relative z-50 text-white"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5 text-stone-300">
                    <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                    <h3 className="text-xs uppercase tracking-widest font-semibold">Post Cash Movement</h3>
                  </div>
                  <button 
                    onClick={() => setShowAddModal(false)}
                    className="p-1 rounded-full bg-[#1c1c1c] text-stone-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <form onSubmit={handleAddItem} className="space-y-4">
                  
                  {/* Category Type selector */}
                  <div className="space-y-1">
                    <label className="text-[8.5px] uppercase tracking-wider text-stone-500 font-mono font-bold block">
                      Entry classification format
                    </label>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { key: "earning", label: "Earn" },
                        { key: "spending", label: "Spend" },
                        { key: "saving", label: "Save Pool" },
                        { key: "saving-goal", label: "S. Goal" },
                        { key: "buying-goal", label: "B. Goal" }
                      ].map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          onClick={() => {
                            setNewItemType(t.key as any);
                            if (t.key === "saving-goal") setNewItemCategory("Savings");
                            else if (t.key === "buying-goal") setNewItemCategory("Acquisition");
                            else if (t.key === "earning") setNewItemCategory("Income");
                            else setNewItemCategory("Lifestyle");
                          }}
                          className={`py-1.5 px-0.5 text-[8.5px] rounded-lg border font-mono font-medium truncate text-center ${
                            newItemType === t.key 
                              ? "bg-[#D4AF37] text-black border-[#D4AF37]" 
                              : "bg-[#050505] text-[#888] border-[#1d1d1d]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Description input */}
                  <div className="space-y-1">
                    <label className="text-[8.5px] uppercase tracking-wider text-stone-500 font-mono font-bold block">
                      Title Label Description
                    </label>
                    <input 
                      type="text"
                      required
                      placeholder="e.g. Rolex Chrono, Dividend, Dinner"
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      className="w-full text-xs p-2 bg-[#050505] border border-white/5 rounded-xl outline-none text-white focus:border-gold-400"
                    />
                  </div>

                  {/* Quantitative numbers inputs */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[8.5px] uppercase tracking-wider text-[#D4AF37] font-mono font-bold block">
                        Amount (৳ BDT)
                      </label>
                      <input 
                        type="number"
                        required
                        min="1"
                        placeholder="e.g. 50000"
                        value={newItemAmount}
                        onChange={(e) => setNewItemAmount(e.target.value)}
                        className="w-full text-xs p-2 bg-[#050505] border border-white/5 rounded-xl outline-none font-mono text-white focus:border-gold-400"
                      />
                    </div>
                    
                    <div className="space-y-1">
                      <label className="text-[8.5px] uppercase tracking-wider text-stone-500 font-mono font-bold block">
                        Overall Goal Target
                      </label>
                      <input 
                        type="number"
                        disabled={!newItemType.endsWith("-goal")}
                        placeholder={newItemType.endsWith("-goal") ? "e.g. 100000" : "N/A"}
                        value={newItemTarget}
                        onChange={(e) => setNewItemTarget(e.target.value)}
                        className="w-full text-xs p-2 bg-[#050505] border border-white/5 rounded-xl outline-none font-mono text-white focus:border-gold-400 disabled:opacity-30"
                      />
                    </div>
                  </div>

                  {/* Custom categorization key labels */}
                  <div className="space-y-1">
                    <label className="text-[8.5px] uppercase tracking-wider text-stone-500 font-mono font-bold block">
                      Group category tags
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. Lifestyle, Dividends, Reserves"
                      value={newItemCategory}
                      onChange={(e) => setNewItemCategory(e.target.value)}
                      className="w-full text-xs p-2 bg-[#050505] border border-white/5 rounded-xl outline-none text-white focus:border-gold-400"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-2.5 bg-gradient-to-r from-[#D4AF37] to-[#B8860B] hover:to-gold-600 text-black uppercase tracking-wider font-bold text-xs rounded-xl flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Save Record
                    </button>
                  </div>

                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Global Immersive footer tab controls */}
        <nav className="absolute bottom-0 left-0 right-0 h-18 bg-[#080808] border-t border-[#1a1a1a] flex justify-around items-center px-6 z-30">
          {[
            { id: "dashboard", icon: "🏠", label: "Home" },
            { id: "savings", icon: "🎯", label: "Savings" },
            { id: "buying", icon: "⌚", label: "Buying" },
            { id: "notion", icon: "🔌", label: "Notion" }
          ].map((tab) => {
            const isTabActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className="flex flex-col items-center justify-center relative py-1 cursor-pointer transition-all duration-200"
              >
                {/* Micro golden dot indicator indicating active position style */}
                {isTabActive ? (
                  <div className="w-1 h-1 rounded-full bg-[#D4AF37] mb-1 drop-shadow-[0_0_2px_#D4AF37]" />
                ) : (
                  <div className="w-1 h-1 rounded-full bg-transparent mb-1" />
                )}
                
                {/* Visual emoji / text tag */}
                <div className={`text-lg leading-none ${isTabActive ? "opacity-100" : "opacity-30"}`}>
                  {tab.icon}
                </div>
                <span className={`text-[8px] uppercase tracking-widest font-mono mt-1 ${isTabActive ? "text-[#D4AF37]" : "text-stone-500"}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom smartphone home screen pointer bar replica */}
        <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-24 h-1 bg-white/10 rounded-full z-30 pointer-events-none" />

      </main>

    </div>
  );
}
