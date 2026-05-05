import React from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { cn } from '../../utils/cn';

const DeleteConfirmModal = ({ isOpen, onClose, onConfirm, title, message, isLoading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-[#1e293b] w-full max-w-sm rounded-md border border-slate-700 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-6">
          <div className="flex items-center justify-center w-12 h-12 bg-rose-500/10 rounded-md text-rose-500 mb-4 mx-auto border border-rose-500/20">
            <AlertTriangle size={24} />
          </div>
          
          <h3 className="text-lg font-bold text-white text-center mb-2">
            {title || 'Delete Confirmation'}
          </h3>
          <p className="text-slate-400 text-sm text-center mb-6 leading-relaxed">
            {message || 'Are you sure you want to delete this item? This action cannot be undone.'}
          </p>

          <div className="flex space-x-3">
            <button
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 rounded-md text-sm font-bold bg-slate-800 text-white hover:bg-slate-700 transition-all active:scale-95 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 rounded-md text-sm font-bold bg-rose-500 text-white hover:bg-rose-600 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center space-x-2 shadow-lg shadow-rose-500/20"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Trash2 size={16} />
                  <span>Delete</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmModal;
