
import React, { useState, useRef } from 'react';
import { Camera, Scan, Loader2, Layers, X, Plus, Sparkles, Database, ChevronRight, Info, Wifi, WifiOff } from 'lucide-react';
import { OfflineModelId } from '../types';
import { MODEL_CONFIGS } from '../services/offlineData';

interface ScannerProps {
  onScan: (images: string[], mode: 'auto' | 'dish' | 'label', modelId?: OfflineModelId) => void;
  isLoading: boolean;
  isOnline: boolean;
  onToggleMode: () => void;
  selectedModel: OfflineModelId;
  onSelectModel: (id: OfflineModelId) => void;
}

export const Scanner: React.FC<ScannerProps> = ({ 
  onScan, 
  isLoading, 
  isOnline,
  onToggleMode,
  selectedModel,
  onSelectModel
}) => {
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (files && files.length > 0) {
      const remainingSlots = 5 - selectedImages.length;
      
      if (remainingSlots <= 0) {
        alert("You can only scan up to 5 images at once.");
        if (fileInputRef.current) fileInputRef.current.value = '';
        return;
      }

      const filesToProcess = Array.from(files).slice(0, remainingSlots) as File[];
      
      const fileReaders: Promise<string>[] = [];
      filesToProcess.forEach(file => {
        fileReaders.push(new Promise((resolve) => {
           const reader = new FileReader();
           reader.onloadend = () => {
             const base64String = reader.result as string;
             const base64Data = base64String.split(',')[1];
             resolve(base64Data);
           };
           reader.readAsDataURL(file);
        }));
      });

      Promise.all(fileReaders).then(newImages => {
        setSelectedImages(prev => [...prev, ...newImages]);
      });
      
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  };

  const triggerInput = () => {
    fileInputRef.current?.click();
  };
  
  const handleAnalyze = () => {
      onScan(selectedImages, 'auto', selectedModel);
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] space-y-6 animate-fade-in">
        <div className="relative">
          <div className="w-20 h-20 rounded-full border-4 border-emerald-50 border-t-emerald-600 animate-spin" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Scan className="w-8 h-8 text-emerald-600/40" />
          </div>
        </div>
        <div className="text-center">
          <h3 className="text-xl font-black text-slate-800 tracking-tight">Analyzing Results...</h3>
          <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">Applying clinical intelligence</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center space-y-8 py-8 animate-fade-in opacity-100 min-h-[500px]">
      <div className="text-center space-y-1">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight">Food Scan</h2>
        <p className="text-slate-500 text-sm font-medium">Identify nutrients from your meal or label</p>
      </div>

      {/* Mode Switcher & Configuration */}
      <div className="w-full max-w-sm flex flex-col items-center gap-6">
        <div className="bg-slate-100 p-1 rounded-2xl w-full flex relative shadow-inner">
           <button 
              onClick={() => !isOnline && onToggleMode()}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest z-10 transition-all ${isOnline ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
           >
              <Wifi className="w-3.5 h-3.5" /> Online
           </button>
           <button 
              onClick={() => isOnline && onToggleMode()}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest z-10 transition-all ${!isOnline ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500'}`}
           >
              <WifiOff className="w-3.5 h-3.5" /> Offline
           </button>
        </div>

        {isOnline ? (
          <div className="bg-emerald-50 text-emerald-700 px-5 py-2 rounded-full text-[10px] font-black uppercase tracking-[0.15em] flex items-center gap-2 border border-emerald-100 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            AI Detection Active
          </div>
        ) : (
          <div className="w-full space-y-4">
             <div className="bg-amber-50 text-amber-700 px-6 py-2.5 rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 border border-amber-100 shadow-sm">
              <Database className="w-4 h-4" />
              Offline Vision Mode
            </div>
            
             <div className="w-full relative">
               <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400">
                 <Layers className="w-4 h-4" />
               </div>
               <select
                 value={selectedModel}
                 onChange={(e) => onSelectModel(e.target.value as OfflineModelId)}
                 className="w-full pl-11 pr-4 py-3.5 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 shadow-sm focus:ring-2 focus:ring-emerald-500/20 outline-none appearance-none transition-all"
               >
                 {Object.values(MODEL_CONFIGS).map(config => (
                   <option key={config.id} value={config.id}>{config.name}</option>
                 ))}
               </select>
               <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-300">
                  <ChevronRight className="w-4 h-4 rotate-90" />
               </div>
            </div>
          </div>
        )}
      </div>

      {/* Image Input Area */}
      {selectedImages.length > 0 ? (
        <div className="w-full max-w-md space-y-6 px-4">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                {selectedImages.map((img, idx) => (
                    <div key={idx} className="relative aspect-square rounded-2xl overflow-hidden shadow-md border-2 border-white group bg-slate-100">
                        <img src={`data:image/jpeg;base64,${img}`} alt="preview" className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                           <button 
                              onClick={() => removeImage(idx)}
                              className="bg-white text-rose-500 p-2 rounded-xl shadow-xl hover:scale-110 active:scale-95 transition-all"
                            >
                              <X className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                ))}
                {selectedImages.length < 5 && (
                    <button 
                        onClick={triggerInput}
                        className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 hover:border-emerald-300 bg-white hover:bg-emerald-50 flex flex-col items-center justify-center gap-1 transition-all text-slate-300 hover:text-emerald-500 shadow-sm"
                    >
                        <Plus className="w-6 h-6" />
                        <span className="text-[8px] font-black uppercase tracking-widest">Add</span>
                    </button>
                )}
            </div>

            <button 
                onClick={handleAnalyze}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-[2rem] shadow-xl shadow-emerald-200/50 flex items-center justify-center gap-3 transition-all transform active:scale-[0.98] uppercase text-xs tracking-widest"
            >
                <Camera className="w-5 h-5" />
                Analyze {selectedImages.length} Image{selectedImages.length > 1 ? 's' : ''}
            </button>
        </div>
      ) : (
        <div
            onClick={triggerInput}
            className="w-full max-w-[280px] h-[280px] border-2 border-dashed border-emerald-200/60 hover:border-emerald-400 bg-white rounded-[2.5rem] flex flex-col items-center justify-center cursor-pointer transition-all hover:bg-emerald-50/40 shadow-sm hover:shadow-md group relative overflow-hidden"
        >
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.02] group-hover:opacity-[0.04] transition-opacity pointer-events-none">
              <Scan className="w-48 h-48 text-emerald-900" />
            </div>
            
            <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 group-hover:bg-emerald-100 transition-all mb-4 z-10 border border-emerald-100/50">
              <Camera className="w-7 h-7 text-emerald-600" />
            </div>
            
            <div className="text-center z-10 px-4">
              <p className="font-black text-slate-800 uppercase text-[10px] tracking-[0.2em] mb-1">Tap to Scan</p>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Upload up to 5 images</p>
            </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="bg-white/60 backdrop-blur-sm border border-slate-100 p-5 rounded-[2rem] flex gap-4 text-slate-600 text-[10px] max-w-[320px] font-bold uppercase tracking-wide leading-relaxed shadow-sm">
        <div className="bg-emerald-50 p-2 rounded-xl h-fit shadow-inner shrink-0">
          <Info className="w-3.5 h-3.5 text-emerald-500" />
        </div>
        <p className="opacity-80">
          Auto-Detection: The system will automatically identify if the image is a meal or a nutrition label and provide the appropriate health analysis.
        </p>
      </div>
    </div>
  );
};
