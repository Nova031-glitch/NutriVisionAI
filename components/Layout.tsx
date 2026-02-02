
import React, { useState } from 'react';
import { 
  History, Leaf, Wifi, WifiOff, ChevronLeft, Trash2, 
  BookOpen, Info, Menu, X, ChevronRight, UserCircle,
  LayoutDashboard, Database
} from 'lucide-react';
import { AppView } from '../types';
import { ClearDataModal } from './ClearDataModal';
import { AppInfoModal } from './AppInfoModal';

interface LayoutProps {
  children: React.ReactNode;
  currentView: AppView;
  onChangeView: (view: AppView) => void;
  hasProfile: boolean;
  isOnlineMode: boolean;
  onToggleMode: () => void;
  onClearHistory: () => void;
  onFullReset: () => void;
  onBack?: () => void;
}

export const Layout: React.FC<LayoutProps> = ({ 
  children, 
  currentView, 
  onChangeView, 
  hasProfile,
  isOnlineMode,
  onToggleMode,
  onClearHistory,
  onFullReset,
  onBack
}) => {
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [isInfoModalOpen, setIsInfoModalOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Early return for onboarding view
  if (currentView === AppView.ONBOARDING) {
    return <div className="min-h-screen bg-slate-50">{children}</div>;
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full p-6 bg-white">
      {/* Brand Header */}
      <div 
        onClick={() => { onChangeView(AppView.DASHBOARD); setIsSidebarOpen(false); }}
        className="flex items-center gap-3 mb-8 px-2 cursor-pointer group"
      >
        <div className="bg-emerald-600 p-2 rounded-xl shadow-lg shadow-emerald-200 group-hover:scale-110 transition-transform">
          <Leaf className="w-6 h-6 text-white" />
        </div>
        <h1 className="text-xl font-black text-slate-800 tracking-tight">NutriVision</h1>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto no-scrollbar">
        {/* 1. Online/Offline Switch - Repositioned to top */}
        <button
          onClick={onToggleMode}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all border ${
            isOnlineMode 
              ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-100' 
              : 'bg-white text-slate-600 border-slate-200'
          }`}
        >
          {isOnlineMode ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
          <span className="text-sm">{isOnlineMode ? 'Online AI' : 'Offline Vision'}</span>
          <div className={`ml-auto w-2 h-2 rounded-full ${isOnlineMode ? 'bg-white animate-pulse' : 'bg-slate-300'}`} />
        </button>

        {/* 2. My Profile */}
        <button
          onClick={() => { onChangeView(AppView.ONBOARDING); setIsSidebarOpen(false); }}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl transition-all border ${
            (currentView as AppView) === AppView.ONBOARDING 
              ? 'bg-emerald-50 border-emerald-100 text-emerald-700' 
              : 'bg-slate-50 border-slate-100 text-slate-700 hover:border-emerald-200'
          }`}
        >
          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
            <UserCircle className="w-5 h-5" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-bold">My Profile</p>
            <p className="text-[10px] text-slate-400 font-bold uppercase">Settings</p>
          </div>
          <ChevronRight className="w-4 h-4 text-slate-300" />
        </button>

        {/* 3. Dashboard */}
        <button
          onClick={() => { onChangeView(AppView.DASHBOARD); setIsSidebarOpen(false); }}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all border ${
            currentView === AppView.DASHBOARD 
              ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm' 
              : 'bg-white text-slate-600 border-slate-100 hover:bg-slate-50'
          }`}
        >
          <LayoutDashboard className="w-5 h-5 text-emerald-500" />
          <span className="text-sm">Dashboard</span>
        </button>

        {/* 4. Scan History */}
        <button
          onClick={() => { onChangeView(AppView.HISTORY); setIsSidebarOpen(false); }}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all border ${
            currentView === AppView.HISTORY 
              ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm' 
              : 'bg-white text-slate-600 border-slate-100 hover:bg-slate-50'
          }`}
        >
          <History className="w-5 h-5 text-emerald-500" />
          <span className="text-sm">Scan History</span>
        </button>

        {/* 5. Database & Storage */}
        <button
          onClick={() => { onChangeView(AppView.STORAGE); setIsSidebarOpen(false); }}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all border ${
            currentView === AppView.STORAGE 
              ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm' 
              : 'bg-white text-slate-600 border-slate-100 hover:bg-slate-50'
          }`}
        >
          <Database className="w-5 h-5 text-emerald-500" />
          <span className="text-sm">Database & Storage</span>
        </button>

        {/* 6. Training Guide */}
        <button
          onClick={() => { onChangeView(AppView.TRAINING_GUIDE); setIsSidebarOpen(false); }}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all border ${
            currentView === AppView.TRAINING_GUIDE 
              ? 'bg-emerald-50 text-emerald-600 border-emerald-100 shadow-sm' 
              : 'bg-white text-slate-600 border-slate-100 hover:bg-slate-50'
          }`}
        >
          <BookOpen className="w-5 h-5 text-emerald-500" />
          <span className="text-sm">Training Guide</span>
        </button>

        {/* 7. How it works */}
        <button
          onClick={() => { setIsInfoModalOpen(true); setIsSidebarOpen(false); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-slate-600 bg-white border border-slate-100 hover:bg-slate-50 transition-all shadow-sm"
        >
          <Info className="w-5 h-5 text-emerald-500" />
          <span className="text-sm">How it works</span>
        </button>

        {/* 8. Clear Data */}
        <button
          onClick={() => { setIsClearModalOpen(true); setIsSidebarOpen(false); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold text-rose-500 bg-white border border-rose-100 hover:bg-rose-50 transition-all hover:border-rose-200 shadow-sm"
        >
          <Trash2 className="w-5 h-5" />
          <span className="text-sm">Clear Data</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Persistent Desktop Sidebar */}
      <aside className="hidden lg:block w-72 bg-white border-r border-slate-100 sticky top-0 h-screen shrink-0 overflow-y-auto no-scrollbar">
        <SidebarContent />
      </aside>

      {/* Mobile Menu Overlay */}
      {isSidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[60] animate-fade-in"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Mobile Drawer */}
      <aside className={`lg:hidden fixed top-0 left-0 h-full w-80 bg-white z-[70] shadow-2xl transition-transform duration-300 ease-out transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <button 
          onClick={() => setIsSidebarOpen(false)}
          className="absolute top-6 right-6 p-2 rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        <SidebarContent />
      </aside>

      {/* Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
        {/* Mobile Navbar */}
        <header className="lg:hidden bg-white border-b border-slate-100 sticky top-0 z-40 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 text-slate-600 hover:bg-slate-50 rounded-xl transition-colors"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div 
              onClick={() => onChangeView(AppView.DASHBOARD)}
              className="flex items-center gap-2 cursor-pointer"
            >
              <Leaf className="w-5 h-5 text-emerald-600" />
              <span className="font-black text-slate-800 tracking-tight">NutriVision</span>
            </div>
          </div>
          
          {onBack && (
            <button onClick={onBack} className="flex items-center gap-1 text-emerald-600 font-bold text-xs uppercase tracking-wider">
              <ChevronLeft className="w-4 h-4" />
              Back
            </button>
          )}
        </header>

        {/* Global Back Link for Desktop */}
        {onBack && (
          <div className="hidden lg:block max-w-4xl mx-auto w-full px-6 pt-6">
            <button 
              onClick={onBack}
              className="flex items-center gap-2 text-slate-400 hover:text-emerald-600 font-bold transition-all group"
            >
              <div className="bg-white p-2 rounded-xl border border-slate-100 shadow-sm group-hover:border-emerald-100 transition-colors">
                <ChevronLeft className="w-5 h-5" />
              </div>
              <span className="text-sm uppercase tracking-widest">Previous View</span>
            </button>
          </div>
        )}

        {/* Dynamic Content */}
        <main className={`flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 ${onBack ? 'pt-4' : 'lg:pt-10'}`}>
          {children}
        </main>
      </div>

      <ClearDataModal 
        isOpen={isClearModalOpen}
        onClose={() => setIsClearModalOpen(false)}
        onClearHistoryOnly={onClearHistory}
        onClearAll={onFullReset}
      />

      <AppInfoModal 
        isOpen={isInfoModalOpen}
        onClose={() => setIsInfoModalOpen(false)}
      />
    </div>
  );
};
