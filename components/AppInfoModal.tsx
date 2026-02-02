import React from 'react';
import { CloudLightning, Cpu, Wifi, WifiOff, X, Check, Server, Zap, Brain, ScanLine } from 'lucide-react';

interface AppInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AppInfoModal: React.FC<AppInfoModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-3xl w-full max-w-4xl h-auto max-h-[90vh] overflow-hidden flex flex-col shadow-2xl relative">
        
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h2 className="text-2xl font-bold text-slate-800">System Architecture</h2>
            <p className="text-sm text-slate-500">How NutriVision AI processes your food</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="w-6 h-6 text-slate-500" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50">
          <div className="grid md:grid-cols-2 gap-6">
            
            {/* Online Mode Card */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-emerald-100 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
              
              <div className="relative z-10 flex items-center gap-3 mb-6">
                <div className="bg-emerald-100 p-3 rounded-xl text-emerald-600">
                  <CloudLightning className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Online Mode</h3>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full w-fit mt-1">
                    <Wifi className="w-3 h-3" /> Cloud Processing
                  </div>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">AI Engine / LLM</p>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <Brain className="w-4 h-4 text-purple-500" />
                    Google Gemini 2.5 Flash
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">Technique</p>
                  <p className="text-sm text-slate-600">
                    Multimodal Generative AI analysis. The image is sent to the cloud where a massive LLM analyzes visual features, context, and text (OCR) simultaneously.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                 <div className="flex items-start gap-2 text-sm text-slate-600">
                   <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                   <span><strong>High Accuracy:</strong> Can recognize almost any food, cuisine, or complex mixed dish.</span>
                 </div>
                 <div className="flex items-start gap-2 text-sm text-slate-600">
                   <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                   <span><strong>Deep Reasoning:</strong> Understands context (e.g., "sugar is bad for diabetes").</span>
                 </div>
                 <div className="flex items-start gap-2 text-sm text-slate-600">
                   <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                   <span><strong>Zero-Shot OCR:</strong> Reads complex nutrition labels accurately without training.</span>
                 </div>
                 <div className="flex items-start gap-2 text-sm text-slate-500 mt-4 pt-4 border-t border-slate-100">
                   <Server className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                   <span>Requires internet connection & API calls.</span>
                 </div>
              </div>
            </div>

            {/* Offline Mode Card */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-32 h-32 bg-slate-100 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>

              <div className="relative z-10 flex items-center gap-3 mb-6">
                <div className="bg-slate-800 p-3 rounded-xl text-white">
                  <Cpu className="w-8 h-8" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-slate-800">Offline Mode</h3>
                   <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full w-fit mt-1">
                    <WifiOff className="w-3 h-3" /> On-Device (Edge)
                  </div>
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">AI Engine</p>
                  <p className="font-bold text-slate-700 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    TensorFlow.js + YOLOv8
                  </p>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase mb-1">Technique</p>
                  <p className="text-sm text-slate-600">
                    Real-time Object Detection using a quantized YOLOv8 model running directly in the browser via WebGL. OCR is handled by Tesseract.js (WASM).
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                 <div className="flex items-start gap-2 text-sm text-slate-600">
                   <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                   <span><strong>Privacy First:</strong> Images never leave your device. Analysis happens locally.</span>
                 </div>
                 <div className="flex items-start gap-2 text-sm text-slate-600">
                   <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                   <span><strong>Zero Latency:</strong> Instant results without network delays.</span>
                 </div>
                 <div className="flex items-start gap-2 text-sm text-slate-600">
                   <Check className="w-4 h-4 text-emerald-500 mt-0.5 flex-shrink-0" />
                   <span><strong>No Internet Needed:</strong> Works in remote areas or airplane mode.</span>
                 </div>
                 <div className="flex items-start gap-2 text-sm text-amber-600 mt-4 pt-4 border-t border-slate-100">
                   <ScanLine className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                   <span>Limited to trained dataset (e.g., 80 specific foods). Less flexible than Cloud AI.</span>
                 </div>
              </div>
            </div>

          </div>

          <div className="mt-8 bg-blue-50 p-4 rounded-xl border border-blue-100 text-sm text-blue-800 flex gap-3">
             <div className="bg-white p-2 rounded-full h-fit shadow-sm">
                <Brain className="w-5 h-5 text-blue-600" />
             </div>
             <div>
               <p className="font-bold mb-1">Why use both?</p>
               <p>
                 NutriVision AI uses a <strong>Hybrid Architecture</strong>. Use Online mode for detailed analysis of complex meals. Switch to Offline mode for speed, privacy, or when scanning specific items (like Indian foods) without a connection.
               </p>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};