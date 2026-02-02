
import React from 'react';
import { FoodAnalysisResult, UserProfile } from '../types';
import { CheckCircle, AlertTriangle, AlertOctagon, Info, Flame, Scale, Activity, ShieldAlert, CheckCircle2, Ban, Gauge, Utensils, ShieldCheck, Soup, Beaker, Stethoscope } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ResultCardProps {
  result: FoodAnalysisResult;
  userProfile: UserProfile;
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white p-3 border border-slate-100 shadow-lg rounded-lg">
        <p className="font-bold text-slate-700 mb-1">{label}</p>
        <p className="text-sm font-medium" style={{ color: payload[0].payload.fill }}>
          {payload[0].value}g
        </p>
      </div>
    );
  }
  return null;
};

export const ResultCard: React.FC<ResultCardProps> = ({ result, userProfile }) => {
  const { nutrition, healthAnalysis, identifiedItem, ingredients, imageUrl } = result;

  const barData = [
    { name: 'Protein', grams: nutrition.protein, fill: '#10b981' },
    { name: 'Carbs', grams: nutrition.carbs, fill: '#f59e0b' },
    { name: 'Fats', grams: nutrition.fats, fill: '#ef4444' },
    { name: 'Sugar', grams: nutrition.sugar || 0, fill: '#8b5cf6' },
    { name: 'Fiber', grams: nutrition.fiber || 0, fill: '#06b6d4' },
  ];

  const allergenAlerts = healthAnalysis.allergenAlerts || [];
  const diseaseImpacts = healthAnalysis.diseaseImpacts || [];

  const getVerdictStyles = (verdict: string) => {
    switch (verdict) {
      case 'EAT': return {
        bg: 'bg-emerald-600',
        lightBg: 'bg-emerald-50',
        text: 'text-emerald-700',
        icon: <CheckCircle2 className="w-8 h-8 text-white" />,
        label: 'Safe to Eat'
      };
      case 'LIMIT': return {
        bg: 'bg-amber-500',
        lightBg: 'bg-amber-50',
        text: 'text-amber-700',
        icon: <Gauge className="w-8 h-8 text-white" />,
        label: 'Limit Portion'
      };
      case 'AVOID': return {
        bg: 'bg-rose-600',
        lightBg: 'bg-rose-50',
        text: 'text-rose-700',
        icon: <Ban className="w-8 h-8 text-white" />,
        label: 'Should Avoid'
      };
      default: return {
        bg: 'bg-slate-600',
        lightBg: 'bg-slate-50',
        text: 'text-slate-700',
        icon: <Info className="w-8 h-8 text-white" />,
        label: 'Review Info'
      };
    }
  };

  const getIngredientStatusStyles = (status: string) => {
    switch (status) {
      case 'safe': return { bg: 'bg-emerald-50', border: 'border-emerald-100', text: 'text-emerald-700', icon: <CheckCircle className="w-4 h-4 text-emerald-500" /> };
      case 'caution': return { bg: 'bg-amber-50', border: 'border-amber-100', text: 'text-amber-700', icon: <AlertTriangle className="w-4 h-4 text-amber-500" /> };
      case 'warning': return { bg: 'bg-rose-50', border: 'border-rose-100', text: 'text-rose-700', icon: <AlertOctagon className="w-4 h-4 text-rose-500" /> };
      default: return { bg: 'bg-slate-50', border: 'border-slate-100', text: 'text-slate-700', icon: <Info className="w-4 h-4 text-slate-400" /> };
    }
  };

  const vStyles = getVerdictStyles(healthAnalysis.consumptionVerdict);

  return (
    <div className="space-y-6 pb-12 animate-fade-in-up">
      {/* 1. Picture Preview */}
      <div className="relative rounded-[2.5rem] overflow-hidden shadow-2xl h-80 w-full border border-white group">
        {imageUrl ? (
          <img src={`data:image/jpeg;base64,${imageUrl}`} alt={identifiedItem} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full bg-slate-200 flex items-center justify-center">
            <Utensils className="w-12 h-12 text-slate-400" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 p-8 pointer-events-none">
          <p className="text-white/70 text-[10px] font-black uppercase tracking-[0.3em] mb-1">Identified Item</p>
          <h1 className="text-white text-4xl font-black capitalize tracking-tight drop-shadow-lg">{identifiedItem}</h1>
        </div>
      </div>

      {/* 1.5. Personalized Context Badges */}
      {userProfile.healthConditions.length > 0 && (
        <div className="flex flex-col gap-2 px-2 animate-fade-in">
          <div className="flex items-center gap-2 mb-1">
            <Stethoscope className="w-3 h-3 text-slate-400" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Profile-Aware Analysis For:</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {userProfile.healthConditions.map((condition, idx) => (
              <div 
                key={idx} 
                className="bg-white border border-slate-200 px-3 py-1.5 rounded-2xl flex items-center gap-2 shadow-sm transition-all hover:border-emerald-200 group"
              >
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 group-hover:animate-pulse" />
                <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">{condition}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. Primary Verdict Card */}
      <div className={`${vStyles.lightBg} rounded-[2.5rem] overflow-hidden border border-white shadow-xl shadow-slate-200/50`}>
         <div className={`${vStyles.bg} p-6 text-white flex items-center justify-between`}>
            <div className="flex items-center gap-4">
              <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                {vStyles.icon}
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mb-0.5">Clinical Recommendation</p>
                <h2 className="text-3xl font-black tracking-tight">{vStyles.label}</h2>
              </div>
            </div>
            <div className="bg-white/20 px-4 py-2 rounded-2xl backdrop-blur-md">
               <span className="text-2xl font-black">{healthAnalysis.healthScore}</span>
               <span className="text-[10px] font-bold uppercase ml-1 opacity-70">Score</span>
            </div>
         </div>
         <div className="p-8">
            <p className={`${vStyles.text} font-bold text-sm leading-relaxed italic`}>
              "{healthAnalysis.verdictReason}"
            </p>
         </div>
      </div>

      {/* 3. SUBTLE ALLERGEN ALERT */}
      {allergenAlerts.length > 0 && (
        <div className="bg-rose-50 p-4 rounded-3xl border border-rose-100 flex items-start gap-4 shadow-sm animate-fade-in">
          <div className="bg-rose-100 p-2 rounded-xl text-rose-600">
            <AlertOctagon className="w-5 h-5 shrink-0" />
          </div>
          <div className="space-y-1">
            <h2 className="font-black text-[10px] text-rose-900 uppercase tracking-widest leading-none">Allergy Warning</h2>
            <div className="flex flex-wrap gap-2 pt-1">
              {allergenAlerts.map((alert, idx) => (
                <div key={idx} className="bg-white border border-rose-200 px-3 py-1 rounded-xl flex items-center gap-2 shadow-sm">
                   <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                   <p className="font-bold text-[10px] text-rose-700 leading-tight uppercase tracking-wide">{alert.replace(/Contains /i, '')}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Clinical Impact Analysis */}
      {(diseaseImpacts.length > 0 || healthAnalysis.healthScore >= 80) && (
        <div className="bg-white border border-slate-100 shadow-sm rounded-3xl overflow-hidden animate-fade-in">
           <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-slate-800" />
                <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest">Biological Profile Analysis</h3>
              </div>
           </div>
           <div className="p-6 space-y-4">
              {diseaseImpacts.length > 0 ? (
                <div className="space-y-4">
                  {diseaseImpacts.map((impact, idx) => (
                     <div key={`disease-${idx}`} className="bg-amber-50 border-l-8 border-amber-500 p-5 rounded-r-2xl flex items-start gap-4 shadow-sm">
                        <Activity className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="text-amber-900 font-black text-[11px] uppercase tracking-[0.2em] mb-1">CLINICAL IMPACT</p>
                          <p className="text-amber-700 font-bold text-sm leading-relaxed">{impact}</p>
                        </div>
                     </div>
                  ))}
                </div>
              ) : healthAnalysis.healthScore >= 80 ? (
                <div className="flex items-center gap-3 text-emerald-600 p-5 bg-emerald-50 rounded-2xl border border-emerald-100 shadow-inner">
                  <ShieldCheck className="w-6 h-6" />
                  <p className="text-sm font-bold">Optimal Bio-Compatibility: This food aligns perfectly with your documented clinical markers and physiological needs.</p>
                </div>
              ) : null}
           </div>
        </div>
      )}

      {/* 5. Ingredient Breakdown */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
        <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest mb-6 flex items-center gap-2">
            <Soup className="w-5 h-5 text-slate-400" /> Ingredient Analysis
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {ingredients && ingredients.length > 0 ? (
            ingredients.map((ing, idx) => {
              const sStyles = getIngredientStatusStyles(ing.status);
              return (
                <div key={idx} className={`p-4 rounded-2xl border ${sStyles.border} ${sStyles.bg} flex flex-col gap-2 transition-all hover:scale-[1.02]`}>
                  <div className="flex items-center justify-between">
                    <span className={`font-bold text-sm ${sStyles.text} truncate pr-2`}>{ing.name}</span>
                    <div className="shrink-0">{sStyles.icon}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Beaker className="w-3 h-3 text-slate-400" />
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider leading-tight">{ing.impact}</span>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 py-4 text-center text-slate-400 text-xs font-bold uppercase italic tracking-widest">No individual ingredients identified</div>
          )}
        </div>
      </div>

      {/* 6. Nutritional Profile */}
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100">
        <h3 className="font-black text-slate-800 text-sm uppercase tracking-widest mb-8 flex items-center gap-2">
            <Scale className="w-5 h-5 text-slate-400" /> Nutritional Profile
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
            <div className="bg-slate-50 p-5 rounded-3xl flex flex-col items-center justify-center border border-slate-100">
                <Flame className="w-5 h-5 text-orange-500 mb-1.5" />
                <span className="text-2xl font-black text-slate-800">{nutrition.calories}</span>
                <span className="text-[10px] text-slate-400 font-black uppercase">kcal</span>
            </div>
             <div className="bg-slate-50 p-5 rounded-3xl flex flex-col items-center justify-center border border-slate-100">
                <span className="text-xl font-black text-emerald-600">{nutrition.protein}g</span>
                <span className="text-[10px] text-slate-400 font-black uppercase">Protein</span>
            </div>
             <div className="bg-slate-50 p-5 rounded-3xl flex flex-col items-center justify-center border border-slate-100">
                <span className="text-xl font-black text-amber-600">{nutrition.carbs}g</span>
                <span className="text-[10px] text-slate-400 font-black uppercase">Carbs</span>
            </div>
             <div className="bg-slate-50 p-5 rounded-3xl flex flex-col items-center justify-center border border-slate-100">
                <span className="text-xl font-black text-rose-600">{nutrition.fats}g</span>
                <span className="text-[10px] text-slate-400 font-black uppercase">Fats</span>
            </div>
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b', fontWeight: 700}} />
              <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#64748b', fontWeight: 700}} />
              <Tooltip content={<CustomTooltip />} cursor={{fill: '#f8fafc'}} />
              <Bar dataKey="grams" radius={[6, 6, 0, 0]}>
                {barData.map((entry, index) => <Cell key={index} fill={entry.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
