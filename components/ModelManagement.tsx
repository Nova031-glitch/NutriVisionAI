
import React, { useState, useEffect, useRef } from 'react';
import { Download, Trash2, CheckCircle2, AlertCircle, Database, Package, ShieldCheck, Info, Upload, FileJson, Server, Activity, Search, Clock, ChevronRight, HardDrive, UserCheck, Cpu, Lock } from 'lucide-react';
import { MODEL_CONFIGS } from '../services/offlineData';
import { dbService } from '../services/databaseService';
import { OfflineModelId, FoodAnalysisResult } from '../types';

interface ModelState {
  id: OfflineModelId;
  status: 'installed' | 'not_installed' | 'downloading';
  progress: number;
}

const MODEL_SIZES: Record<OfflineModelId, string> = {
  'uec100': '12.4 MB',
  'indian': '8.2 MB'
};

export const ModelManagement: React.FC = () => {
  const [models, setModels] = useState<ModelState[]>(() => {
    try {
      const saved = localStorage.getItem('nutri_installed_models');
      if (saved) return JSON.parse(saved);
    } catch (e) {}
    return [
      { id: 'uec100', status: 'installed', progress: 100 },
      { id: 'indian', status: 'not_installed', progress: 0 }
    ];
  });

  const [dbStats, setDbStats] = useState({ scans: 0, meals: 0, totalSize: '0 KB' });
  const [recentRecords, setRecentRecords] = useState<FoodAnalysisResult[]>([]);
  const importRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    localStorage.setItem('nutri_installed_models', JSON.stringify(models));
    const loadStats = async () => {
      const scans = await dbService.getScans();
      const meals = await dbService.getMeals();
      const all = [...scans, ...meals].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0)).slice(0, 8);
      setRecentRecords(all);
      const size = (JSON.stringify(scans).length + JSON.stringify(meals).length) / 1024;
      setDbStats({ 
        scans: scans.length, 
        meals: meals.length, 
        totalSize: size > 1024 ? `${(size/1024).toFixed(1)} MB` : `${size.toFixed(1)} KB` 
      });
    };
    loadStats();
  }, [models]);

  const handleDownload = (id: OfflineModelId) => {
    setModels(prev => prev.map(m => m.id === id ? { ...m, status: 'downloading', progress: 0 } : m));
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += Math.random() * 15;
      if (currentProgress >= 100) {
        currentProgress = 100;
        clearInterval(interval);
        setModels(prev => prev.map(m => m.id === id ? { ...m, status: 'installed', progress: 100 } : m));
      } else {
        setModels(prev => prev.map(m => m.id === id ? { ...m, progress: Math.round(currentProgress) } : m));
      }
    }, 300);
  };

  const handleRemove = (id: OfflineModelId) => {
    if (confirm(`Remove ${MODEL_CONFIGS[id].name} assets? Offline scanning for this cuisine will be disabled.`)) {
      setModels(prev => prev.map(m => m.id === id ? { ...m, status: 'not_installed', progress: 0 } : m));
    }
  };

  return (
    <div className="space-y-8 animate-fade-in pb-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">System Storage</h2>
          <p className="text-slate-500 text-sm font-medium">Manage your local database and AI assets</p>
        </div>
      </div>

      {/* Section 1: User Health Data (IndexedDB) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-emerald-600" />
                <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Private Local Database</h3>
            </div>
            <div className="flex items-center gap-1.5 text-emerald-600 text-[9px] font-black bg-emerald-50 px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" /> Encrypted Sandbox
            </div>
        </div>
        
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
            <div className="grid md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-100 bg-slate-50/30">
                <div className="p-8 flex flex-col items-center justify-center text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Engine</p>
                    <p className="text-lg font-black text-slate-800">IndexedDB</p>
                    <p className="text-[9px] text-slate-400 font-bold mt-1">BROWSER NATIVE</p>
                </div>
                <div className="p-8 flex flex-col items-center justify-center text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Entries</p>
                    <p className="text-3xl font-black text-slate-800">{dbStats.scans + dbStats.meals}</p>
                </div>
                <div className="p-8 flex flex-col items-center justify-center text-center">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Payload Size</p>
                    <p className="text-3xl font-black text-slate-800">{dbStats.totalSize}</p>
                </div>
            </div>
            
            <div className="p-6">
                <div className="flex items-center justify-between mb-4 px-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Database Content Registry</p>
                    <Info className="w-3 h-3 text-slate-300" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {recentRecords.length > 0 ? (
                        recentRecords.map((record, i) => (
                            <div key={i} className="flex items-center gap-3 p-3 bg-slate-50/50 rounded-2xl border border-slate-100 transition-all hover:bg-white hover:border-emerald-100 shadow-sm group">
                                <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-slate-400 group-hover:text-emerald-500 shadow-inner">
                                    <Activity className="w-4 h-4" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-[11px] font-black text-slate-800 truncate capitalize">{record.identifiedItem}</p>
                                    <p className="text-[8px] text-slate-400 font-bold uppercase">{new Date(record.timestamp || 0).toLocaleDateString()}</p>
                                </div>
                                <div className="text-[10px] font-black text-slate-300">#{i+1}</div>
                            </div>
                        ))
                    ) : (
                        <div className="col-span-2 py-8 text-center text-slate-300 italic text-xs font-bold uppercase tracking-widest">The local database is currently empty</div>
                    )}
                </div>
            </div>
        </div>
      </div>

      {/* Section 2: AI Assets (TensorFlow.js Models) */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 px-2">
            <Cpu className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Offline AI Brain Assets (Models)</h3>
        </div>
        
        <div className="grid gap-4">
          {models.map((model) => {
            const config = MODEL_CONFIGS[model.id];
            const size = MODEL_SIZES[model.id];
            return (
              <div key={model.id} className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col sm:flex-row items-center gap-6 transition-all hover:border-emerald-200">
                <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center text-slate-400 shrink-0 shadow-inner">
                  <Package className="w-10 h-10" />
                </div>
                <div className="flex-1 text-center sm:text-left min-w-0">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 mb-1">
                    <h3 className="font-black text-slate-800 text-xl truncate">{config.name}</h3>
                    <div className="flex items-center gap-2">
                        <span className="text-[9px] font-black px-2 py-1 rounded bg-slate-100 text-slate-500 uppercase tracking-wider">{size}</span>
                        <span className="text-[9px] font-black px-2 py-1 rounded bg-emerald-50 text-emerald-600 uppercase tracking-wider">Local Inference</span>
                    </div>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">Quantized YOLOv8 weight files optimized for on-device browser execution.</p>
                </div>
                <div className="shrink-0 w-full sm:w-auto">
                  {model.status === 'downloading' ? (
                    <div className="flex flex-col items-center sm:items-end gap-2">
                      <div className="w-full sm:w-32 h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-emerald-500 transition-all duration-300" style={{ width: `${model.progress}%` }} />
                      </div>
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Installing Model {model.progress}%</span>
                    </div>
                  ) : model.status === 'installed' ? (
                    <div className="flex items-center justify-center sm:justify-end gap-3">
                      <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest border border-emerald-100">
                        <CheckCircle2 className="w-4 h-4" /> Assets Loaded
                      </div>
                      <button onClick={() => handleRemove(model.id)} className="p-3 text-rose-500 hover:bg-rose-50 rounded-2xl transition-colors border border-transparent hover:border-rose-100 shadow-sm"><Trash2 className="w-5 h-5" /></button>
                    </div>
                  ) : (
                    <button onClick={() => handleDownload(model.id)} className="w-full sm:w-auto flex items-center justify-center gap-3 px-8 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[1.5rem] text-xs font-black uppercase tracking-widest shadow-xl shadow-emerald-100 transition-all active:scale-95"><Download className="w-4 h-4" /> Download Assets</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-900 text-white p-8 rounded-[2.5rem] flex flex-col md:flex-row gap-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 opacity-10">
            <HardDrive className="w-48 h-48 -mr-10 -mt-10" />
        </div>
        <div className="flex-1 space-y-4 relative z-10">
          <div className="flex items-center gap-2">
             <ShieldCheck className="w-6 h-6 text-emerald-400" />
             <h4 className="font-black text-lg uppercase tracking-tight">Your Data is Yours</h4>
          </div>
          <p className="text-sm font-medium leading-relaxed text-slate-300">
            NutriVision uses a <strong>Local-First Database (IndexedDB)</strong>. This means that unlike SQL databases (MySQL, Postgres) that live on a company's server, your database is 100% contained within your browser's local file system. It is a "real" database with indices and relational capabilities, but it never uploads your health records to the cloud.
          </p>
        </div>
        <div className="md:w-1/3 flex items-center justify-center relative z-10">
            <div className="p-6 bg-white/5 border border-white/10 rounded-3xl backdrop-blur-md text-center">
                <Database className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Database Context</p>
                <p className="text-sm font-bold">Local-Only Registry</p>
            </div>
        </div>
      </div>
    </div>
  );
};
