
import React from 'react';
import { 
  Database, Code, FileBox, FolderInput, AlertTriangle, 
  Check, ExternalLink, Play, Github, Layout, BookOpen,
  ChevronRight, Terminal, Cpu
} from 'lucide-react';

export const ModelTrainingGuide: React.FC = () => {
  return (
    <div className="space-y-10 animate-fade-in pb-20 max-w-5xl mx-auto w-full px-1">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white p-6 sm:p-10 rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl relative overflow-hidden w-full">
        <div className="absolute -right-20 -top-20 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 max-w-2xl">
          <div className="bg-emerald-500/20 text-emerald-400 px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest w-fit mb-4 border border-emerald-500/30">
            Developer Documentation
          </div>
          <h2 className="text-3xl sm:text-4xl font-black mb-4 tracking-tight leading-none">Train Your Custom Food Model</h2>
          <p className="text-slate-300 text-base sm:text-lg leading-relaxed">
            NutriVision AI supports edge-based inference. Learn how to train, convert, and deploy a custom YOLOv8 model for offline food recognition.
          </p>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr] w-full">
        {/* Sidebar Nav (Desktop Only) */}
        <aside className="hidden lg:block space-y-4">
          <div className="sticky top-24">
            <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-widest mb-4 px-2">Essential Tools</h3>
            <div className="space-y-2">
              <a href="https://roboflow.com" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-100 hover:border-emerald-200 transition-all group">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all">
                  <Database className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">Roboflow (Data)</span>
                <ExternalLink className="w-3 h-3 ml-auto text-slate-300" />
              </a>
              <a href="https://colab.research.google.com/github/ultralytics/ultralytics/blob/main/examples/tutorial.ipynb" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-100 hover:border-emerald-200 transition-all group">
                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all">
                  <Play className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">Google Colab</span>
                <ExternalLink className="w-3 h-3 ml-auto text-slate-300" />
              </a>
              <a href="https://docs.ultralytics.com/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-slate-100 hover:border-emerald-200 transition-all group">
                <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 group-hover:bg-slate-900 group-hover:text-white transition-all">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-slate-700">YOLOv8 Docs</span>
                <ExternalLink className="w-3 h-3 ml-auto text-slate-300" />
              </a>
            </div>

            <div className="mt-8 p-6 bg-emerald-600 rounded-[2rem] text-white shadow-lg shadow-emerald-200">
               <Cpu className="w-8 h-8 mb-4 opacity-50" />
               <p className="text-sm font-bold leading-tight">Ready to deploy?</p>
               <p className="text-[10px] mt-2 opacity-70">Custom models require TF.js conversion before upload.</p>
            </div>
          </div>
        </aside>

        {/* Detailed Steps */}
        <div className="space-y-12 min-w-0 w-full overflow-hidden">
          
          {/* Step 1 */}
          <section id="dataset" className="relative group w-full">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-lg shadow-emerald-200 group-hover:scale-110 transition-transform">1</div>
              <div className="space-y-4 pt-1 flex-1 min-w-0">
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">Data Collection & Labeling</h3>
                <p className="text-slate-600 leading-relaxed break-words">
                  Gather images of the dishes you want to recognize. Variety in lighting, angles, and backgrounds is crucial.
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                    <h4 className="font-bold text-emerald-800 text-sm mb-2">Annotation Strategy</h4>
                    <p className="text-xs text-emerald-700 leading-normal">
                      Use <strong>Roboflow</strong> for bounding box annotations. Export as YOLOv8 format.
                    </p>
                    <a href="https://roboflow.com" target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-[10px] font-black uppercase text-emerald-600 hover:underline">
                      Open Roboflow <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <h4 className="font-bold text-slate-800 text-sm mb-2">Export Format</h4>
                    <p className="text-xs text-slate-600 leading-normal">
                      Ensure you select <strong>YOLOv8 PyTorch</strong> when exporting your dataset.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Step 2 */}
          <section id="training" className="relative group w-full">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-lg shadow-indigo-200 group-hover:scale-110 transition-transform">2</div>
              <div className="space-y-4 pt-1 flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-2xl font-black text-slate-800 tracking-tight">Cloud Training</h3>
                  <a href="https://colab.research.google.com/github/ultralytics/ultralytics/blob/main/examples/tutorial.ipynb" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-3 py-1.5 bg-amber-100 text-amber-700 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-amber-200 transition-all">
                    <Play className="w-3 h-3" /> Open Notebook
                  </a>
                </div>
                <p className="text-slate-600 leading-relaxed break-words">
                  Train your model on <strong>Google Colab</strong> using the Ultralytics framework.
                </p>
                
                <div className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl w-full">
                  <div className="flex items-center gap-2 px-6 py-4 bg-slate-800/50 border-b border-white/5">
                    <div className="flex gap-1.5 shrink-0">
                      <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-4 truncate">training.py</span>
                  </div>
                  <div className="p-6 font-mono text-xs sm:text-sm overflow-x-auto whitespace-pre no-scrollbar">
<span className="text-emerald-400"># 1. Install & Import</span>
<span className="text-slate-300">!pip install ultralytics</span>
<span className="text-pink-400">from</span> ultralytics <span className="text-pink-400">import</span> YOLO

<span className="text-emerald-400"># 2. Train Nano Model</span>
model = YOLO(<span className="text-amber-300">'yolov8n.pt'</span>)
model.train(data=<span className="text-amber-300">'data.yaml'</span>, epochs=<span className="text-cyan-400">50</span>, imgsz=<span className="text-cyan-400">640</span>)
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Step 3 */}
          <section id="conversion" className="relative group w-full">
            <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
              <div className="w-12 h-12 rounded-2xl bg-amber-600 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-lg shadow-amber-200 group-hover:scale-110 transition-transform">3</div>
              <div className="space-y-4 pt-1 flex-1 min-w-0">
                <h3 className="text-2xl font-black text-slate-800 tracking-tight">Optimization (TF.js)</h3>
                <p className="text-slate-600 leading-relaxed break-words">
                  Convert the <code>.pt</code> weights into a <code>Graph Model</code> for browser execution.
                </p>

                <div className="bg-slate-900 rounded-3xl overflow-hidden shadow-2xl w-full">
                  <div className="flex items-center justify-between px-6 py-4 bg-slate-800/50 border-b border-white/5">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">terminal</span>
                  </div>
                  <div className="p-6 font-mono text-xs sm:text-sm text-slate-300 overflow-x-auto whitespace-nowrap no-scrollbar">
                    <div className="flex gap-4">
                      <span className="text-slate-500 shrink-0">$</span>
                      <span>yolo export model=best.pt format=tfjs imgsz=640</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* New Toolbox Footer */}
          <div className="pt-10 border-t border-slate-200">
            <h3 className="font-black text-slate-400 text-[10px] uppercase tracking-[0.2em] mb-8 text-center">Developer Toolbox</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <a 
                href="https://roboflow.com" 
                target="_blank" 
                rel="noopener noreferrer"
                className="group flex flex-col items-center justify-center p-8 bg-white border border-slate-100 rounded-[2rem] hover:border-emerald-200 hover:shadow-xl hover:shadow-emerald-50 transition-all text-center"
              >
                <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-all mb-4">
                  <Database className="w-6 h-6" />
                </div>
                <h4 className="font-black text-slate-800 text-sm mb-1">Roboflow</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Dataset Creation</p>
              </a>

              <a 
                href="https://colab.research.google.com/github/ultralytics/ultralytics/blob/main/examples/tutorial.ipynb" 
                target="_blank" 
                rel="noopener noreferrer"
                className="group flex flex-col items-center justify-center p-8 bg-white border border-slate-100 rounded-[2rem] hover:border-amber-200 hover:shadow-xl hover:shadow-amber-50 transition-all text-center"
              >
                <div className="w-14 h-14 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all mb-4">
                  <Play className="w-6 h-6" />
                </div>
                <h4 className="font-black text-slate-800 text-sm mb-1">Google Colab</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Model Training</p>
              </a>

              <a 
                href="https://docs.ultralytics.com/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="group flex flex-col items-center justify-center p-8 bg-white border border-slate-100 rounded-[2rem] hover:border-blue-200 hover:shadow-xl hover:shadow-blue-50 transition-all text-center"
              >
                <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all mb-4">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h4 className="font-black text-slate-800 text-sm mb-1">Ultralytics</h4>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Documentation</p>
              </a>
            </div>
            
            <div className="mt-8 flex justify-center">
              <a href="https://github.com/ultralytics/ultralytics" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 px-8 py-4 bg-slate-900 text-white rounded-full font-black text-[10px] uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-xl shadow-slate-200">
                <Github className="w-4 h-4" />
                Explore Source Code
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
