import React from 'react';
import { AlertTriangle, Trash2, History } from 'lucide-react';

interface ClearDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClearHistoryOnly: () => void;
  onClearAll: () => void;
}

export const ClearDataModal: React.FC<ClearDataModalProps> = ({
  isOpen,
  onClose,
  onClearHistoryOnly,
  onClearAll
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl transform transition-all scale-100">
        <div className="flex items-center gap-3 mb-4">
          <div className="bg-amber-100 p-2 rounded-full">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>
          <h3 className="font-bold text-lg text-slate-800">Clear Data Options</h3>
        </div>

        <p className="text-sm text-slate-600 mb-6">
          Please select what data you would like to remove from this device.
        </p>

        <div className="space-y-3 mb-6">
          {/* Option 1: Clear History Only */}
          <button
            onClick={() => { onClearHistoryOnly(); onClose(); }}
            className="w-full text-left p-4 border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-emerald-200 transition-all group"
          >
            <div className="font-bold text-sm mb-1 flex items-center gap-2 text-slate-700 group-hover:text-emerald-700">
              <History className="w-4 h-4" />
              Clear History & Logs Only
            </div>
            <div className="text-xs text-slate-500">
              Removes scan history and food logs. Your profile settings remain safe.
            </div>
          </button>

          {/* Option 2: Clear Everything */}
          <button
            onClick={() => { onClearAll(); onClose(); }}
            className="w-full text-left p-4 border border-red-100 rounded-xl hover:bg-red-50 hover:border-red-200 transition-all group"
          >
            <div className="font-bold text-sm mb-1 flex items-center gap-2 text-slate-700 group-hover:text-red-700">
              <Trash2 className="w-4 h-4" />
              Factory Reset (Clear Everything)
            </div>
            <div className="text-xs text-slate-500">
              Erases ALL data including your profile, history, and settings. You will be logged out.
            </div>
          </button>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};