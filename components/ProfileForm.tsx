
import React, { useState, useRef } from 'react';
import { UserProfile, UserHealthMetrics, WeightEntry } from '../types';
import { 
  ChevronRight, Leaf, FileText, Loader2, Activity, Droplets, 
  Scale, Zap, HeartPulse, User, Target, Stethoscope,
  FlaskConical, X, Beaker, TrendingUp, History, Plus, StickyNote
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { analyzeMedicalReport } from '../services/geminiService';

const COMMON_CONDITIONS = [
  "Diabetes Type 1", "Diabetes Type 2", "Hypertension (High BP)", "High Cholesterol", 
  "Heart Disease", "Celiac Disease", "Obesity", "Anemia", "Thyroid Disorder", "Gout",
  "PCOS/PCOD", "Asthma", "Fatty Liver", "CKD (Kidney Disease)", "IBS/IBD", "Acid Reflux (GERD)",
  "Arthritis", "Lactose Intolerance", "Lupus", "Psoriasis"
].sort();

const COMMON_ALLERGENS = [
  "Peanuts", "Tree Nuts", "Milk / Dairy", "Eggs", "Wheat / Gluten", "Soy", "Fish", "Shellfish", 
  "Sesame", "Mustard", "Sulfites", "Lupin", "Molluscs", "Celery"
].sort();

type TabType = 'BASICS' | 'CONDITIONS' | 'METRICS' | 'GOALS';

interface ProfileFormProps {
  initialProfile?: UserProfile | null;
  onSave: (profile: UserProfile) => void;
}

const RequiredDot = () => <span className="text-rose-500/60 mr-1.5 text-[8px] leading-none select-none relative -top-[1px]">•</span>;

export const ProfileForm: React.FC<ProfileFormProps> = ({ initialProfile, onSave }) => {
  const [activeTab, setActiveTab] = useState<TabType>('BASICS');
  const [formData, setFormData] = useState<UserProfile>(initialProfile || {
    name: '', age: 25, weight: 70, height: 170, gender: 'male',
    bloodGroup: '', activityLevel: 'moderate', dietaryRestrictions: [],
    allergies: [], healthConditions: [], healthGoals: '', healthMetrics: {},
    weightHistory: initialProfile?.weightHistory || [],
    targetWeight: initialProfile?.targetWeight || 70,
    weeklyGoal: initialProfile?.weeklyGoal || 0.5
  });

  const [conditionInput, setConditionInput] = useState('');
  const [allergenInput, setAllergenInput] = useState('');
  const [isAnalyzingReport, setIsAnalyzingReport] = useState(false);
  const reportInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formRef.current?.checkValidity()) {
      onSave(formData);
    } else {
      formRef.current?.reportValidity();
    }
  };

  const handleInputChange = (field: keyof UserProfile, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const updateMetric = (category: keyof UserHealthMetrics, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      healthMetrics: {
        ...prev.healthMetrics,
        [category]: {
          ...(prev.healthMetrics[category] || {}),
          [field]: value === '' ? undefined : value
        }
      }
    }));
  };

  const updateConditionNote = (condition: string, note: string) => {
    setFormData(prev => ({
      ...prev,
      healthMetrics: {
        ...prev.healthMetrics,
        conditionNotes: {
          ...(prev.healthMetrics.conditionNotes || {}),
          [condition]: note
        }
      }
    }));
  };

  const addItem = (field: 'healthConditions' | 'allergies', value: string, setter: (v: string) => void) => {
    const trimmed = value.trim();
    if (trimmed && !formData[field].includes(trimmed)) {
      setFormData(prev => {
        const newList = [...prev[field], trimmed];
        const newMetrics = { ...prev.healthMetrics };
        
        if (field === 'healthConditions') {
          const lower = trimmed.toLowerCase();
          if (lower.includes('diabetes')) newMetrics.diabetes = newMetrics.diabetes || { unit: 'mg/dL' };
          if (lower.includes('hypertension') || lower.includes('bp')) newMetrics.hypertension = newMetrics.hypertension || {};
          if (lower.includes('cholesterol')) newMetrics.cholesterol = newMetrics.cholesterol || { unit: 'mg/dL' };
          if (lower.includes('anemia')) newMetrics.anemia = newMetrics.anemia || {};
          if (lower.includes('thyroid')) newMetrics.thyroid = newMetrics.thyroid || {};
          if (lower.includes('kidney') || lower.includes('ckd')) newMetrics.kidney = newMetrics.kidney || {};
          if (lower.includes('gout')) newMetrics.gout = newMetrics.gout || {};
          if (lower.includes('liver')) newMetrics.liver = newMetrics.liver || {};
          if (lower.includes('pcos')) newMetrics.pcos = newMetrics.pcos || {};
        }

        return { ...prev, [field]: newList, healthMetrics: newMetrics };
      });
      setter('');
    }
  };

  const removeItem = (field: 'healthConditions' | 'allergies', index: number) => {
    setFormData(prev => {
      const removedItem = prev[field][index];
      const newState = { ...prev, [field]: prev[field].filter((_, i) => i !== index) };
      
      // Clean up notes if a condition is removed
      if (field === 'healthConditions' && newState.healthMetrics.conditionNotes) {
        const newNotes = { ...newState.healthMetrics.conditionNotes };
        delete newNotes[removedItem];
        newState.healthMetrics.conditionNotes = newNotes;
      }
      
      return newState;
    });
  };

  const handleReportUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setIsAnalyzingReport(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const base64Data = (reader.result as string).split(',')[1];
        const extracted = await analyzeMedicalReport(base64Data);
        
        setFormData(prev => {
          const newConditions = [...new Set([...prev.healthConditions, ...(extracted.healthConditions || [])])];
          
          // Deep merge metrics
          const newMetrics = { ...prev.healthMetrics };
          if (extracted.healthMetrics) {
            Object.keys(extracted.healthMetrics).forEach((key) => {
              const k = key as keyof UserHealthMetrics;
              if (extracted.healthMetrics && extracted.healthMetrics[k]) {
                newMetrics[k] = {
                  ...(newMetrics[k] || {}),
                  ...(extracted.healthMetrics[k] as object)
                } as any;
              }
            });
          }

          // Ensure condition lists are updated based on extracted metrics
          if (newMetrics.diabetes && !newConditions.some(c => c.toLowerCase().includes('diabetes'))) {
            newConditions.push('Diabetes');
          }
          if (newMetrics.hypertension && !newConditions.some(c => c.toLowerCase().includes('hypertension') || c.toLowerCase().includes('bp'))) {
            newConditions.push('Hypertension (High BP)');
          }

          return {
            ...prev,
            ...extracted,
            healthConditions: newConditions,
            healthMetrics: newMetrics
          };
        });
        
        // Move to the basics tab to see the name/age update
        setActiveTab('BASICS');
      } catch (e) {
        console.error(e);
        alert("Could not process report. Please ensure it's a clear image of a clinical laboratory report.");
      } finally {
        setIsAnalyzingReport(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const hasCondition = (keyword: string) => 
    formData.healthConditions.some(c => c.toLowerCase().includes(keyword.toLowerCase()));

  const tabs = [
    { id: 'BASICS', label: 'Basic', icon: User },
    { id: 'CONDITIONS', label: 'Health', icon: Stethoscope },
    { id: 'METRICS', label: 'Labs', icon: FlaskConical },
    { id: 'GOALS', label: 'Goal', icon: Target },
  ];

  const MetricInput = ({ label, unit, value, onChange, required, step = "0.01", placeholder = "0.00" }: any) => (
    <div className="space-y-1">
      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
        {required && <RequiredDot />}
        {label}
      </label>
      <div className="relative">
        <input 
          required={required}
          type="number" 
          step={step} 
          placeholder={placeholder} 
          value={value ?? ''} 
          onChange={e => onChange(e.target.value === '' ? '' : Number(e.target.value))} 
          className="w-full p-3 bg-slate-50 border border-slate-100 rounded-xl outline-none text-slate-900 font-bold pr-16 focus:border-emerald-500 transition-colors" 
        />
        <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none">
          <span className="text-[10px] font-black text-slate-300 uppercase">{unit}</span>
        </div>
      </div>
    </div>
  );

  const navigateToNext = () => {
    if (formRef.current?.checkValidity()) {
      const idx = tabs.findIndex(t => t.id === activeTab);
      if (idx < tabs.length - 1) {
        setActiveTab(tabs[idx + 1].id as TabType);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } else {
      formRef.current?.reportValidity();
    }
  };

  // Helper to identify conditions that don't have a specific UI module
  const conditionsWithoutModules = formData.healthConditions.filter(c => {
    const lower = c.toLowerCase();
    return !lower.includes('diabetes') && 
           !lower.includes('hypertension') && 
           !lower.includes('bp') && 
           !lower.includes('cholesterol');
  });

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-xl overflow-hidden animate-fade-in my-8 border border-slate-100">
      <div className="bg-white p-8 text-center border-b border-slate-50 relative">
        <div className="bg-emerald-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
          <Leaf className="w-8 h-8 text-emerald-600" />
        </div>
        <h2 className="text-2xl font-bold mb-1 text-slate-800">Your Health Profile</h2>
        <p className="text-slate-500 text-sm">Organize your biomarkers for clinical-grade AI analysis</p>
      </div>

      <div className="flex bg-slate-50/50 p-2 gap-2 border-b border-slate-100 overflow-x-auto no-scrollbar">
        {tabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as TabType)}
            className={`flex-shrink-0 flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
              activeTab === tab.id 
                ? 'bg-white text-emerald-600 shadow-sm border border-slate-100' 
                : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100/50'
            }`}
          >
            <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-emerald-500' : 'text-slate-300'}`} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="p-8">
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-8">
          
          {activeTab === 'BASICS' && (
            <div className="space-y-6 animate-fade-in">
              <button 
                type="button" 
                onClick={() => reportInputRef.current?.click()}
                className="w-full bg-white border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-2 text-slate-500 font-medium hover:bg-slate-50 hover:border-emerald-300 transition-all group"
              >
                {isAnalyzingReport ? (
                  <Loader2 className="animate-spin text-emerald-600 w-8 h-8" />
                ) : (
                  <FileText className="text-emerald-600 w-8 h-8 group-hover:scale-110 transition-transform" />
                )}
                <span className="text-sm font-bold">{isAnalyzingReport ? "Extracting Clinical Markers..." : "Auto-fill from Medical Report"}</span>
              </button>
              <input ref={reportInputRef} type="file" accept="image/*" className="hidden" onChange={handleReportUpload} />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
                    <RequiredDot /> Full Name
                  </label>
                  <input 
                    required 
                    value={formData.name} 
                    onChange={e => handleInputChange('name', e.target.value)} 
                    className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium focus:border-emerald-500 transition-all" 
                    placeholder="Enter your name"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
                    <RequiredDot /> Age
                  </label>
                  <input 
                    required 
                    type="number" 
                    min="1"
                    max="120"
                    value={formData.age ?? ''} 
                    onChange={e => handleInputChange('age', e.target.value === '' ? '' : Number(e.target.value))} 
                    className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium focus:border-emerald-500 transition-all" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
                    <RequiredDot /> Gender
                  </label>
                  <select 
                    required 
                    value={formData.gender} 
                    onChange={e => handleInputChange('gender', e.target.value)} 
                    className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium focus:border-emerald-500 transition-all"
                  >
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
                    <RequiredDot /> Height (cm)
                  </label>
                  <input 
                    required 
                    type="number" 
                    min="50"
                    max="300"
                    value={formData.height ?? ''} 
                    onChange={e => handleInputChange('height', e.target.value === '' ? '' : Number(e.target.value))} 
                    className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium focus:border-emerald-500 transition-all" 
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
                    <RequiredDot /> Weight (kg)
                  </label>
                  <input 
                    required 
                    type="number" 
                    min="10"
                    max="500"
                    value={formData.weight ?? ''} 
                    onChange={e => handleInputChange('weight', e.target.value === '' ? '' : Number(e.target.value))} 
                    className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium focus:border-emerald-500 transition-all" 
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 flex items-center">
                    <RequiredDot /> Activity Level
                  </label>
                  <select 
                    required 
                    value={formData.activityLevel} 
                    onChange={e => handleInputChange('activityLevel', e.target.value)} 
                    className="w-full p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium focus:border-emerald-500 transition-all"
                  >
                    <option value="sedentary">Sedentary (No exercise)</option>
                    <option value="light">Light (1-3 days/week)</option>
                    <option value="moderate">Moderate (3-5 days/week)</option>
                    <option value="active">Active (6-7 days/week)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'CONDITIONS' && (
            <div className="space-y-8 animate-fade-in">
              <div className="space-y-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 block">Diagnosed Conditions</label>
                <div className="flex gap-2">
                  <select 
                    value={conditionInput} 
                    onChange={e => addItem('healthConditions', e.target.value, setConditionInput)}
                    className="flex-1 p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium cursor-pointer"
                  >
                    <option value="">Select Condition...</option>
                    {COMMON_CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {formData.healthConditions.map((c, i) => (
                    <span key={i} className="px-4 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-semibold flex items-center gap-2 hover:border-red-200 hover:text-red-500 transition-colors group">
                      {c} <button type="button" onClick={() => removeItem('healthConditions', i)} className="text-slate-300 group-hover:text-red-400"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 block">Known Allergies</label>
                <div className="flex gap-2">
                  <select 
                    value={allergenInput} 
                    onChange={e => addItem('allergies', e.target.value, setAllergenInput)}
                    className="flex-1 p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500/20 outline-none text-slate-900 font-medium cursor-pointer"
                  >
                    <option value="">Select Allergen...</option>
                    {COMMON_ALLERGENS.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                   {formData.allergies.map((a, i) => (
                    <span key={i} className="px-4 py-1.5 bg-white border border-slate-200 text-slate-700 rounded-full text-xs font-semibold flex items-center gap-2 hover:border-red-200 hover:text-red-500 transition-colors group">
                      {a} <button type="button" onClick={() => removeItem('allergies', i)} className="text-slate-300 group-hover:text-red-400"><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'METRICS' && (
            <div className="space-y-8 animate-fade-in pb-8">
              {!formData.healthConditions.length && (
                <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                  <p className="text-slate-500 text-sm max-w-xs mx-auto font-bold uppercase tracking-widest opacity-50">Select conditions in the previous tab to unlock biomarker fields.</p>
                </div>
              )}

              {/* Diabetes Module */}
              {hasCondition('diabetes') && (
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 flex items-center gap-2"><Droplets className="w-4 h-4 text-emerald-500" /> Diabetes Markers</h4>
                    <div className="flex bg-slate-50 rounded-lg p-1 border border-slate-100">
                      {['mg/dL', 'mmol/L'].map(u => (
                        <button key={u} type="button" onClick={() => updateMetric('diabetes', 'unit', u)} className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase transition-all ${formData.healthMetrics.diabetes?.unit === u ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400'}`}>{u}</button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <MetricInput 
                      label="Sugar (Fasting)" 
                      unit={formData.healthMetrics.diabetes?.unit || 'mg/dL'} 
                      value={formData.healthMetrics.diabetes?.fastingSugar} 
                      onChange={(v: number) => updateMetric('diabetes', 'fastingSugar', v)} 
                      required={true}
                    />
                    <MetricInput 
                      label="Sugar (Post-Meal)" 
                      unit={formData.healthMetrics.diabetes?.unit || 'mg/dL'} 
                      value={formData.healthMetrics.diabetes?.postMealSugar} 
                      onChange={(v: number) => updateMetric('diabetes', 'postMealSugar', v)} 
                      required={true}
                    />
                  </div>
                </div>
              )}

              {/* Hypertension Module */}
              {(hasCondition('hypertension') || hasCondition('bp')) && (
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                  <h4 className="font-bold text-slate-800 flex items-center gap-2"><Activity className="w-4 h-4 text-rose-500" /> Blood Pressure</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <MetricInput 
                      label="Systolic" unit="mmHg" 
                      value={formData.healthMetrics.hypertension?.systolic} 
                      onChange={(v: number) => updateMetric('hypertension', 'systolic', v)} 
                      required={true}
                      step="1"
                    />
                    <MetricInput 
                      label="Diastolic" unit="mmHg" 
                      value={formData.healthMetrics.hypertension?.diastolic} 
                      onChange={(v: number) => updateMetric('hypertension', 'diastolic', v)} 
                      required={true}
                      step="1"
                    />
                  </div>
                </div>
              )}

              {/* Cholesterol Module */}
              {hasCondition('cholesterol') && (
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-4">
                   <div className="flex items-center justify-between">
                    <h4 className="font-bold text-slate-800 flex items-center gap-2"><Scale className="w-4 h-4 text-amber-500" /> Lipid Profile</h4>
                    <div className="flex bg-slate-50 rounded-lg p-1 border border-slate-100">
                      {['mg/dL', 'mmol/L'].map(u => (
                        <button key={u} type="button" onClick={() => updateMetric('cholesterol', 'unit', u)} className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase transition-all ${formData.healthMetrics.cholesterol?.unit === u ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400'}`}>{u}</button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <MetricInput 
                      label="LDL (Bad)" unit={formData.healthMetrics.cholesterol?.unit || 'mg/dL'} 
                      value={formData.healthMetrics.cholesterol?.ldl} 
                      onChange={(v: number) => updateMetric('cholesterol', 'ldl', v)} 
                      required={true}
                    />
                    <MetricInput 
                      label="HDL (Good)" unit={formData.healthMetrics.cholesterol?.unit || 'mg/dL'} 
                      value={formData.healthMetrics.cholesterol?.hdl} 
                      onChange={(v: number) => updateMetric('cholesterol', 'hdl', v)} 
                      required={true}
                    />
                  </div>
                </div>
              )}

              {/* Dynamic Notes Section for other conditions */}
              {conditionsWithoutModules.length > 0 && (
                <div className="space-y-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1">Condition Specific Details</p>
                  <div className="grid gap-4">
                    {conditionsWithoutModules.map((condition) => (
                      <div key={condition} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm space-y-3">
                        <h4 className="font-bold text-slate-800 flex items-center gap-2">
                          <StickyNote className="w-4 h-4 text-emerald-500" />
                          {condition} Notes
                        </h4>
                        <textarea
                          placeholder={`Add specific biomarkers or details related to your ${condition}...`}
                          value={formData.healthMetrics.conditionNotes?.[condition] || ''}
                          onChange={(e) => updateConditionNote(condition, e.target.value)}
                          className="w-full p-4 bg-slate-50 border border-slate-100 rounded-xl outline-none text-slate-900 text-sm font-medium focus:border-emerald-500 transition-colors min-h-[100px] resize-none"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'GOALS' && (
            <div className="space-y-6 animate-fade-in">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1 block flex items-center">
                  <RequiredDot /> Primary Health Goals
                </label>
                <textarea 
                  required 
                  value={formData.healthGoals} 
                  onChange={e => handleInputChange('healthGoals', e.target.value)} 
                  placeholder="e.g. Lose weight, manage fasting sugar, reduce potassium intake..." 
                  className="w-full p-4 bg-slate-50/50 border border-slate-200 rounded-2xl min-h-[150px] outline-none text-slate-900 font-medium leading-relaxed focus:border-emerald-500 transition-all" 
                />
              </div>
            </div>
          )}

          <div className="pt-4 flex gap-4">
            {activeTab !== 'BASICS' && (
              <button 
                type="button" 
                onClick={() => {
                  const idx = tabs.findIndex(t => t.id === activeTab);
                  setActiveTab(tabs[idx-1].id as TabType);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all active:scale-95"
              >
                Back
              </button>
            )}
            
            {activeTab !== 'GOALS' ? (
              <button 
                type="button" 
                onClick={navigateToNext}
                className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-200/50 hover:bg-emerald-700 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                Next <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button 
                type="submit" 
                className="flex-[2] py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-200/50 hover:bg-emerald-700 transition-all active:scale-95 flex items-center justify-center gap-2"
              >
                Save Profile <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
