
import React, { useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { ProfileForm } from './components/ProfileForm';
import { Scanner } from './components/Scanner';
import { ResultCard } from './components/ResultCard';
import { ModelTrainingGuide } from './components/ModelTrainingGuide';
import { ModelManagement } from './components/ModelManagement';
import { UserProfile, AppView, FoodAnalysisResult, OfflineModelId } from './types';
import { analyzeFoodImage } from './services/geminiService';
import { analyzeFoodImageOffline } from './services/offlineService';
import { dbService } from './services/databaseService';
import { Activity, Camera, XCircle, Plus, ChevronLeft, ChevronRight, History as HistoryIcon, Utensils, Flame, Calendar, Clock, Check, ArrowRight, ThumbsUp, ThumbsDown, Sparkles, Target, Scan, Database, ShieldCheck, Info } from 'lucide-react';

const App: React.FC = () => {
  const [isDbReady, setIsDbReady] = useState(false);
  const [view, setView] = useState<AppView>(AppView.ONBOARDING);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isOnlineMode, setIsOnlineMode] = useState<boolean>(true);
  const [selectedModel, setSelectedModel] = useState<OfflineModelId>('uec100');
  const [analysisResults, setAnalysisResults] = useState<FoodAnalysisResult[]>([]);
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [loggedIndices, setLoggedIndices] = useState<Set<number>>(new Set());
  const [scanHistory, setScanHistory] = useState<FoodAnalysisResult[]>([]);
  const [foodLog, setFoodLog] = useState<FoodAnalysisResult[]>([]);
  const [isNewScan, setIsNewScan] = useState(false);
  const [historyTab, setHistoryTab] = useState<'scans' | 'log'>('scans');

  useEffect(() => {
    const initApp = async () => {
      try {
        await dbService.init();
        const profile = await dbService.getProfile();
        const scans = await dbService.getScans();
        const meals = await dbService.getMeals();
        
        setUserProfile(profile);
        setScanHistory(scans.reverse());
        setFoodLog(meals.reverse());
        
        if (profile) setView(AppView.DASHBOARD);
        setIsDbReady(true);
      } catch (e) {
        console.error("DB Initialization Error:", e);
        setIsDbReady(true);
      }
    };
    initApp();
  }, []);

  const handleSaveProfile = async (profile: UserProfile) => {
    setUserProfile(profile);
    await dbService.saveProfile(profile);
    setView(AppView.DASHBOARD);
  };

  const handleClearHistory = async () => {
    await dbService.clearAll(); 
    setScanHistory([]);
    setFoodLog([]);
    setAnalysisResults([]);
    setLoggedIndices(new Set());
  };

  const handleFullReset = async () => {
    await handleClearHistory();
    setUserProfile(null);
    setView(AppView.ONBOARDING);
  };

  const handleScan = async (images: string[], mode: 'auto' | 'dish' | 'label', modelId?: OfflineModelId) => {
    if (!userProfile) return;
    setIsAnalyzing(true);
    try {
      const results: FoodAnalysisResult[] = [];
      
      for (const img of images) {
        try {
          // Stability enhancements for offline multi-scanning
          if (!isOnlineMode) {
            // Yield to browser UI thread to allow GC/Memory stabilization
            if (window.tf) await window.tf.nextFrame();
            await new Promise(resolve => setTimeout(resolve, 600)); // Increased inter-scan delay
          }

          const result = isOnlineMode 
            ? await analyzeFoodImage(img, userProfile, mode) 
            : await analyzeFoodImageOffline(img, userProfile, mode === 'auto' ? 'dish' : mode, modelId || selectedModel);
          
          const resWithImg = { ...result, imageUrl: img };
          await dbService.saveScan(resWithImg);
          results.push(resWithImg);
        } catch (imgError) {
          console.warn("Failed to analyze one of the images in batch:", imgError);
        }
      }
      
      if (results.length === 0) throw new Error("Batch analysis failed. Memory limits might have been reached.");

      setAnalysisResults(results);
      setScanHistory(prev => [...results, ...prev].slice(0, 100)); 
      setActiveResultIndex(0);
      setLoggedIndices(new Set());
      setIsNewScan(true);
      setView(AppView.RESULTS);
    } catch (error) {
      console.error(error);
      alert("Analysis failed. Try scanning fewer images (1-3) to ensure stability on your device.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveToLog = async () => {
    const item = analysisResults[activeResultIndex];
    if (item) {
      const logEntry = { ...item, timestamp: Date.now() };
      await dbService.saveMeal(logEntry);
      setFoodLog(prev => [logEntry, ...prev]);
      setLoggedIndices(prev => new Set(prev).add(activeResultIndex));
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }
  };

  const handleLogFromHistory = async (e: React.MouseEvent, item: FoodAnalysisResult) => {
    e.stopPropagation();
    const logEntry = { ...item, timestamp: Date.now() };
    await dbService.saveMeal(logEntry);
    setFoodLog(prev => [logEntry, ...prev]);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const deleteHistoryItem = async (index: number, type: 'scans' | 'log') => {
    if (type === 'scans') {
      const item = scanHistory[index];
      if ((item as any).id) await dbService.deleteScan((item as any).id);
      setScanHistory(prev => prev.filter((_, i) => i !== index));
    } else {
      const item = foodLog[index];
      if ((item as any).id) await dbService.deleteMeal((item as any).id);
      setFoodLog(prev => prev.filter((_, i) => i !== index));
    }
  };

  const calculateDailyTargets = (profile: UserProfile | null) => {
    if (!profile) return { calories: 2000, protein: 50, carbs: 250, fats: 70, fiber: 30, sugar: 50 };
    
    let bmr = (10 * profile.weight) + (6.25 * profile.height) - (5 * profile.age) + (profile.gender === 'male' ? 5 : -161);
    const activityMap: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
    const activity = activityMap[profile.activityLevel] || 1.2;
    let tdee = bmr * activity;
    
    const goal = profile.healthGoals.toLowerCase();
    if (goal.includes('lose')) tdee -= 500; 
    else if (goal.includes('gain') || goal.includes('muscle')) tdee += 300;
    tdee = Math.max(tdee, 1200);

    let pRatio = 0.25;
    let cRatio = 0.50;
    let fRatio = 0.25;
    let fiberGoal = Math.round((tdee / 1000) * 14);
    let sugarLimit = Math.round((tdee * 0.10) / 4);

    const conditions = profile.healthConditions.map(c => c.toLowerCase());

    if (conditions.some(c => c.includes('diabetes'))) {
      cRatio = 0.40; pRatio = 0.30; fRatio = 0.30;
      fiberGoal = Math.max(fiberGoal, 35);
      sugarLimit = Math.round((tdee * 0.05) / 4);
    }
    if (conditions.some(c => c.includes('kidney') || c.includes('ckd'))) {
      pRatio = 0.12; cRatio = 0.58; fRatio = 0.30;
    }
    if (conditions.some(c => c.includes('pcos'))) {
      cRatio = 0.35; pRatio = 0.35; fRatio = 0.30;
    }
    if (conditions.some(c => c.includes('heart') || c.includes('cholesterol') || c.includes('hypertension'))) {
      fRatio = 0.25;
    }

    return { 
      calories: Math.round(tdee), 
      protein: Math.round((tdee * pRatio) / 4), 
      carbs: Math.round((tdee * cRatio) / 4), 
      fats: Math.round((tdee * fRatio) / 9), 
      fiber: fiberGoal, 
      sugar: sugarLimit 
    };
  };

  const getHealthRecommendations = (conditions: string[]) => {
    const advice = { recommended: new Set<string>(), avoid: new Set<string>() };
    
    if (conditions.length === 0) {
      return {
        isGeneral: true,
        recommended: ["Omega-3 Rich Nuts", "Leafy Greens", "Hydrating Fruits", "Probiotic Yogurt", "Lentils", "Green Tea"],
        avoid: ["High Fructose Corn Syrup", "Excessive Caffeine", "Ultra-Processed Snacks", "Trans-Fats", "Artificial Sweeteners"]
      };
    }

    conditions.forEach(c => {
      const cond = c.toLowerCase();
      if (cond.includes("diabetes")) {
        advice.recommended.add("Bitter Melon").add("Cinnamon").add("Fenugreek").add("Oats").add("Chia Seeds").add("Vinegar-based dressing");
        advice.avoid.add("High Glycemic Fruits").add("White Flour Items").add("Sweetened Drinks").add("Honey").add("Corn Syrup");
      }
      if (cond.includes("hypertension") || cond.includes("bp") || cond.includes("heart") || cond.includes("cholesterol")) {
        advice.recommended.add("Walnuts").add("Blueberries").add("Avocado").add("Flaxseeds").add("Salmon").add("Potassium-Rich Herbs");
        advice.avoid.add("Table Salt").add("Bacon").add("Butter").add("Canned Soup").add("Deep Fried Meat").add("Pickles");
      }
      if (cond.includes("fatty liver") || cond.includes("nafld") || cond.includes("liver")) {
        advice.recommended.add("Coffee (Black)").add("Green Tea").add("Tofu").add("Olive Oil").add("Garlic").add("Sunflower Seeds").add("Whole Grains");
        advice.avoid.add("Refined Sugar").add("High-Fructose Corn Syrup").add("Fried Fast Foods").add("Saturated Fats").add("Red Meat").add("Alcohol");
      }
      if (cond.includes("kidney") || cond.includes("ckd")) {
        advice.recommended.add("Cauliflower").add("Egg Whites").add("Garlic").add("Cabbage").add("Red Grapes");
        advice.avoid.add("Dark Sodas").add("Bananas").add("Potassium-Rich Foods").add("Processed Meats").add("Whole Wheat Bread");
      }
      if (cond.includes("gout")) {
        advice.recommended.add("Cherries").add("Vitamin C Rich Fruits").add("Skim Milk").add("Coffee").add("Low-purine Veggies");
        advice.avoid.add("Red Meat").add("Shellfish").add("Beer").add("High-Fructose Drinks").add("Organ Meats");
      }
      if (cond.includes("pcos")) {
        advice.recommended.add("High-Fiber Veggies").add("Fatty Fish").add("Spearmint Tea").add("Nuts").add("Broccoli").add("Pumpkin Seeds");
        advice.avoid.add("Refined Carbs").add("Sugary Pastries").add("Processed Meats").add("Fried Foods").add("Diary (if sensitive)");
      }
      if (cond.includes("anemia")) {
        advice.recommended.add("Spinach").add("Lentils").add("Red Meat").add("Fortified Cereals").add("Vitamin C with Iron");
        advice.avoid.add("Excessive Tea").add("Coffee with Meals").add("High Calcium Intake with Iron");
      }
      if (cond.includes("digestive") || cond.includes("ibs") || cond.includes("gerd") || cond.includes("reflux")) {
        advice.recommended.add("Ginger").add("Papaya").add("Oatmeal").add("Melons").add("Bone Broth");
        advice.avoid.add("Chili / Spicy Foods").add("Peppermint").add("Citrus Fruits").add("Fried Foods").add("Carbonated Water");
      }
      if (cond.includes("thyroid")) {
        advice.recommended.add("Iodized Salt (moderate)").add("Brazil Nuts (Selenium)").add("Yogurt").add("Eggs").add("Fish");
        advice.avoid.add("Raw Cruciferous Veggies").add("Soy (large amounts)").add("Processed Foods").add("Gluten (if sensitive)");
      }
    });

    return {
      isGeneral: false,
      recommended: Array.from(advice.recommended).slice(0, 10),
      avoid: Array.from(advice.avoid).slice(0, 10)
    };
  };

  if (!isDbReady) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4 bg-slate-50">
        <Database className="w-12 h-12 text-emerald-600 animate-bounce" />
        <h2 className="text-xl font-black text-slate-800">Initializing Secure Database</h2>
        <p className="text-slate-500 text-sm">Setting up local health storage...</p>
      </div>
    );
  }

  let handleBack: (() => void) | undefined = undefined;
  if (view === AppView.RESULTS) {
    handleBack = isNewScan ? () => setView(AppView.SCAN) : () => setView(AppView.HISTORY);
  } else if (view !== AppView.DASHBOARD && view !== AppView.ONBOARDING) {
    handleBack = () => setView(AppView.DASHBOARD);
  } else if (view === AppView.ONBOARDING && userProfile) {
    handleBack = () => setView(AppView.DASHBOARD);
  }

  const renderHistoryItem = (item: FoodAnalysisResult, index: number, type: 'scans' | 'log') => {
    const date = new Date(item.timestamp || Date.now());
    return (
      <div key={`${type}-${index}`} className="relative group animate-fade-in-up" style={{animationDelay: `${index * 0.05}s`}}>
        <div 
          onClick={() => { setAnalysisResults([item]); setActiveResultIndex(0); setIsNewScan(false); setView(AppView.RESULTS); }} 
          className="cursor-pointer p-4 rounded-2xl shadow-sm border border-slate-100 bg-white hover:border-emerald-200 transition-all flex gap-4"
        >
          {item.imageUrl && (
            <div className="w-20 h-20 shrink-0 rounded-xl overflow-hidden bg-slate-100">
               <img src={`data:image/jpeg;base64,${item.imageUrl}`} className="w-full h-full object-cover" alt="thumb" />
            </div>
          )}
          <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
            <div>
              <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 mb-1">
                 <Calendar className="w-3 h-3" /> {date.toLocaleDateString()}
                 <Clock className="w-3 h-3 ml-2" /> {date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
              </div>
              <div className="flex justify-between items-start">
                  <h3 className="font-bold text-slate-800 capitalize truncate pr-16">{item.identifiedItem}</h3>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded ${
                      item.healthAnalysis.healthScore >= 80 ? 'bg-emerald-100 text-emerald-700' : 
                      item.healthAnalysis.healthScore >= 50 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {item.healthAnalysis.healthScore}
                  </span>
              </div>
            </div>
            <div className="flex gap-4 text-xs font-bold text-slate-500">
                <span>{item.nutrition.calories} kcal</span>
                <span className="opacity-40">{item.scanType}</span>
            </div>
          </div>
        </div>
        <div className="absolute -top-2 -right-2 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
           {type === 'scans' && (
             <button onClick={(e) => handleLogFromHistory(e, item)} className="bg-emerald-600 text-white rounded-full p-1.5 shadow-md border-2 border-white"><Plus className="w-4 h-4" /></button>
           )}
           <button onClick={(e) => { e.stopPropagation(); deleteHistoryItem(index, type); }} className="bg-white text-red-500 rounded-full p-1.5 shadow-md border border-slate-200"><XCircle className="w-4 h-4" /></button>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch (view) {
      case AppView.ONBOARDING: return <ProfileForm initialProfile={userProfile} onSave={handleSaveProfile} />;
      case AppView.DASHBOARD:
        const today = new Date().toDateString();
        const todaysMeals = foodLog.filter(item => new Date(item.timestamp || 0).toDateString() === today);
        const total = todaysMeals.reduce((acc, item) => ({
            calories: acc.calories + (item.nutrition.calories || 0),
            protein: acc.protein + (item.nutrition.protein || 0),
            carbs: acc.carbs + (item.nutrition.carbs || 0),
            fats: acc.fats + (item.nutrition.fats || 0),
            fiber: acc.fiber + (item.nutrition.fiber || 0),
            sugar: acc.sugar + (item.nutrition.sugar || 0)
        }), { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0, sugar: 0 });
        const targets = calculateDailyTargets(userProfile);
        const advice = getHealthRecommendations(userProfile?.healthConditions || []);
        
        return (
          <div className="space-y-6 animate-fade-in">
             <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 text-white rounded-[2rem] p-8 shadow-2xl relative overflow-hidden flex flex-col">
                <div className="absolute -right-10 -top-10 w-48 h-48 bg-white/10 rounded-full blur-3xl" />
                <p className="text-emerald-50 font-black uppercase tracking-[0.15em] text-[11px] mb-3 opacity-90">NUTRITION COMPASS</p>
                <div className="mb-6">
                  <h2 className="text-2xl font-black">Hello, {userProfile?.name}</h2>
                </div>
                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-inner">
                    <p className="text-[10px] text-emerald-50 font-bold uppercase mb-1">Calories</p>
                    <p className="text-lg font-black">{total.calories} <span className="text-xs font-normal opacity-50">/ {targets.calories}</span></p>
                  </div>
                   <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 shadow-inner">
                    <p className="text-[10px] text-emerald-50 font-bold uppercase mb-1">Meals Today</p>
                    <p className="text-lg font-black">{todaysMeals.length}</p>
                  </div>
                </div>

                {userProfile?.healthGoals && (
                  <div className="flex items-start gap-2 bg-black/10 p-4 rounded-2xl border border-white/10 backdrop-blur-sm mt-auto">
                    <Target className="w-4 h-4 text-emerald-300 mt-0.5 shrink-0" />
                    <p className="text-emerald-50 font-medium text-xs leading-relaxed italic">{userProfile.healthGoals}</p>
                  </div>
                )}
             </div>

             <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => setView(AppView.SCAN)}
                  className="w-full p-6 rounded-[2rem] shadow-sm border border-slate-100 bg-white flex items-center justify-between hover:border-emerald-300 transition-all group active:scale-[0.98]"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-emerald-100 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all shadow-sm">
                      <Scan className="w-7 h-7" />
                    </div>
                    <div className="text-left">
                      <h3 className="font-black text-slate-800 text-lg">New Scan</h3>
                      <p className="text-xs text-slate-500 font-medium">Analyze dish or label instantly</p>
                    </div>
                  </div>
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center group-hover:bg-emerald-50 group-hover:translate-x-1 transition-all">
                    <ArrowRight className="w-5 h-5 text-slate-300 group-hover:text-emerald-500" />
                  </div>
                </button>
             </div>

             <div className="p-6 rounded-[2rem] shadow-sm border border-slate-100 bg-white">
               <div className="flex items-center justify-between mb-6">
                 <h3 className="font-black text-slate-800 text-lg tracking-tight">Daily Intake</h3>
                 <div className="bg-slate-50 px-2 py-0.5 rounded-full text-[10px] font-black text-slate-400 uppercase tracking-wider">Targeted for your health</div>
               </div>
               <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
                      <span className="text-slate-400">Protein</span>
                      <span className="text-slate-800">{total.protein} / {targets.protein}g</span>
                    </div>
                    <div className="h-2.5 bg-slate-50 rounded-full overflow-hidden">
                       <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000 ease-out" style={{width: `${Math.min((total.protein / targets.protein) * 100, 100)}%`}} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
                      <span className="text-slate-400">Carbohydrates</span>
                      <span className="text-slate-800">{total.carbs} / {targets.carbs}g</span>
                    </div>
                    <div className="h-2.5 bg-slate-50 rounded-full overflow-hidden">
                       <div className="h-full bg-amber-500 rounded-full transition-all duration-1000 ease-out" style={{width: `${Math.min((total.carbs / targets.carbs) * 100, 100)}%`}} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
                      <span className="text-slate-400">Fats</span>
                      <span className="text-slate-800">{total.fats} / {targets.fats}g</span>
                    </div>
                    <div className="h-2.5 bg-slate-50 rounded-full overflow-hidden">
                       <div className="h-full bg-rose-500 rounded-full transition-all duration-1000 ease-out" style={{width: `${Math.min((total.fats / targets.fats) * 100, 100)}%`}} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
                      <span className="text-slate-400">Sugar</span>
                      <span className="text-slate-800">{total.sugar} / {targets.sugar}g</span>
                    </div>
                    <div className="h-2.5 bg-slate-50 rounded-full overflow-hidden">
                       <div className={`h-full rounded-full transition-all duration-1000 ease-out ${total.sugar > targets.sugar ? 'bg-red-600 animate-pulse' : 'bg-purple-500'}`} style={{width: `${Math.min((total.sugar / targets.sugar) * 100, 100)}%`}} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-2">
                      <span className="text-slate-400">Fiber</span>
                      <span className="text-slate-800">{total.fiber} / {targets.fiber}g</span>
                    </div>
                    <div className="h-2.5 bg-slate-50 rounded-full overflow-hidden">
                       <div className="h-full bg-cyan-500 rounded-full transition-all duration-1000 ease-out" style={{width: `${Math.min((total.fiber / targets.fiber) * 100, 100)}%`}} />
                    </div>
                  </div>
               </div>
               
               {todaysMeals.length === 0 && (
                 <div className="mt-8 pt-6 border-t border-slate-50 text-center">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] animate-fade-in">Scan your first meal to start tracking</p>
                 </div>
               )}
             </div>

             <div className="space-y-3">
                <div className="flex items-center justify-between px-2">
                  <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest">
                    Clinical Wellness Protocol
                  </h3>
                  {!userProfile?.healthConditions.length && (
                    <div className="flex items-center gap-1.5 text-emerald-600 text-[10px] font-black bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                      <ShieldCheck className="w-3 h-3" /> Balanced Profile
                    </div>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div className="bg-emerald-50/50 rounded-2xl p-6 border border-emerald-100">
                      <div className="flex items-center gap-2 text-emerald-800 font-black text-[10px] uppercase tracking-widest mb-4"><ThumbsUp className="w-4 h-4" /> Therapeutic Focus</div>
                      <div className="flex flex-wrap gap-2">
                        {advice.recommended.map((r, i) => <span key={i} className="px-3 py-1 bg-white text-emerald-700 text-[10px] font-bold rounded-full shadow-sm border border-emerald-50">{r}</span>)}
                      </div>
                    </div>
                    <div className="bg-rose-50/50 rounded-2xl p-6 border border-rose-100">
                      <div className="flex items-center gap-2 text-rose-800 font-black text-[10px] uppercase tracking-widest mb-4"><ThumbsDown className="w-4 h-4" /> High Risk Factors</div>
                      <div className="flex flex-wrap gap-2">
                        {advice.avoid.map((r, i) => <span key={i} className="px-3 py-1 bg-white text-rose-700 text-[10px] font-bold rounded-full shadow-sm border border-rose-50">{r}</span>)}
                      </div>
                    </div>
                </div>
             </div>
          </div>
        );
      case AppView.SCAN: return <Scanner onScan={handleScan} isLoading={isAnalyzing} isOnline={isOnlineMode} onToggleMode={() => setIsOnlineMode(!isOnlineMode)} selectedModel={selectedModel} onSelectModel={setSelectedModel} />;
      case AppView.RESULTS:
        const currentResult = analysisResults[activeResultIndex];
        const hasMultipleResults = analysisResults.length > 1;
        
        return currentResult && userProfile ? (
          <div className="space-y-6 pb-12 animate-fade-in relative">
             {hasMultipleResults && (
               <div className="flex items-center justify-between bg-white/80 backdrop-blur-md p-4 rounded-3xl border border-slate-100 shadow-sm mb-4">
                 <button 
                   onClick={() => setActiveResultIndex(prev => Math.max(0, prev - 1))}
                   disabled={activeResultIndex === 0}
                   className={`p-2 rounded-xl transition-all ${activeResultIndex === 0 ? 'text-slate-200' : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100'}`}
                 >
                   <ChevronLeft className="w-6 h-6" />
                 </button>
                 <div className="flex flex-col items-center">
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Multi-Item Scan</span>
                   <span className="text-sm font-black text-slate-800">{activeResultIndex + 1} / {analysisResults.length}</span>
                 </div>
                 <button 
                   onClick={() => setActiveResultIndex(prev => Math.min(analysisResults.length - 1, prev + 1))}
                   disabled={activeResultIndex === analysisResults.length - 1}
                   className={`p-2 rounded-xl transition-all ${activeResultIndex === analysisResults.length - 1 ? 'text-slate-200' : 'text-emerald-600 bg-emerald-50 hover:bg-emerald-100'}`}
                 >
                   <ChevronRight className="w-6 h-6" />
                 </button>
               </div>
             )}

             <ResultCard result={currentResult} userProfile={userProfile} />
             
             {isNewScan && (
               <div className="grid grid-cols-2 gap-4 pt-4 sticky bottom-6 z-30">
                  <button onClick={() => setView(AppView.DASHBOARD)} className="py-4 bg-white border border-slate-200 rounded-2xl font-black text-slate-600 shadow-xl shadow-slate-200/50 hover:bg-slate-50 active:scale-95 transition-all uppercase text-[10px] tracking-widest">Done</button>
                  <button onClick={handleSaveToLog} disabled={loggedIndices.has(activeResultIndex)} className={`py-4 rounded-2xl font-black shadow-xl active:scale-95 transition-all uppercase text-[10px] tracking-widest ${loggedIndices.has(activeResultIndex) ? 'bg-emerald-100 text-emerald-700 cursor-default' : 'bg-emerald-600 text-white shadow-emerald-200/50 hover:bg-emerald-700'}`}>{loggedIndices.has(activeResultIndex) ? 'Logged' : 'I ate this'}</button>
               </div>
             )}
          </div>
        ) : null;
      case AppView.HISTORY: return <div className="space-y-6 animate-fade-in"><h2 className="text-2xl font-black text-slate-800">Management</h2><div className="flex bg-slate-100 p-1 rounded-2xl mb-4"><button onClick={() => setHistoryTab('scans')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${historyTab === 'scans' ? 'bg-white shadow-md text-emerald-600' : 'text-slate-500'}`}>All Scans</button><button onClick={() => setHistoryTab('log')} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${historyTab === 'log' ? 'bg-white text-emerald-600 shadow-md' : 'text-slate-500'}`}>Food Log</button></div>{ (historyTab === 'scans' ? scanHistory : foodLog).length === 0 ? <p className="text-center py-20 text-slate-300 font-bold text-sm">No recorded data found.</p> : <div className="space-y-4 pb-20">{(historyTab === 'scans' ? scanHistory : foodLog).map((item, idx) => renderHistoryItem(item, idx, historyTab))}</div> }</div>;
      case AppView.STORAGE: return <ModelManagement />;
      case AppView.TRAINING_GUIDE: return <ModelTrainingGuide />;
      case AppView.MODEL_MANAGEMENT: return <ModelManagement />;
      default: return null;
    }
  };

  return (
    <Layout currentView={view} onChangeView={setView} hasProfile={!!userProfile} isOnlineMode={isOnlineMode} onToggleMode={() => setIsOnlineMode(!isOnlineMode)} onClearHistory={handleClearHistory} onFullReset={handleFullReset} onBack={handleBack}>
      {renderContent()}
      {showToast && (
        <div className="fixed top-8 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-8 py-4 rounded-full shadow-2xl flex items-center gap-3 z-[100] animate-fade-in-down border border-white/10 backdrop-blur-md">
          <Check className="w-5 h-5 text-emerald-400" />
          <span className="font-black uppercase text-[10px] tracking-widest">Logged to Intake</span>
        </div>
      )}
    </Layout>
  );
};

export default App;
