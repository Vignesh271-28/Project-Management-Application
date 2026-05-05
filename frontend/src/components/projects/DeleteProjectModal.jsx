import React, { useState } from 'react';
import { X, AlertTriangle, Trash2 } from 'lucide-react';
import { cn } from '../../utils/cn';

const DeleteProjectModal = ({ isOpen, onClose, onConfirm, projectName }) => {
  const [inputValue, setInputValue] = useState('');
  const isMatch = inputValue.trim().toLowerCase() === projectName?.trim().toLowerCase();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-[#1e293b] w-full max-w-md rounded-md border border-rose-500/20 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col">
        {/* Header */}
        <div className="px-8 pt-8 pb-4 text-center">
          {/* <div className="w-16 h-16 bg-rose-500/10 rounded-md flex items-center justify-center text-rose-500 mx-auto mb-6">
            <AlertTriangle size={32} />
          </div> */}
          <h2 className="text-2xl font-bold text-white mb-2">Delete Project?</h2>
          <p className="text-slate-400 text-sm leading-relaxed">
            This action is <span className="text-rose-400 font-bold">irreversible</span>. All tasks, files, and discussions within this project will be deleted forever.
          </p>
        </div>

        {/* Content */}
        <div className="p-8 pt-4 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-bold text-slate-500 tracking-widest text-center">
              TYPE <span className="text-white">"{projectName}"</span> TO CONFIRM
            </p>
            <input 
              type="text"
              autoFocus
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Enter project name..."
              className="w-full bg-slate-900/50 border border-slate-700 text-white px-5 py-4 rounded-md focus:ring-2 focus:ring-rose-500/50 focus:border-rose-500 outline-none transition-all placeholder:text-slate-700 text-center font-semibold"
            />
          </div>

          <div className="flex space-x-4">
            <button 
              onClick={() => {
                setInputValue('');
                onClose();
              }}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-white py-4 rounded-md font-bold transition-all active:scale-95"
            >
              Cancel
            </button>
            <button 
              disabled={!isMatch}
              onClick={() => {
                onConfirm();
                setInputValue('');
              }}
              className={cn(
                "flex-1 flex items-center justify-center space-x-2 py-4 rounded-md font-bold transition-all active:scale-95",
                isMatch 
                  ? "bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/20" 
                  : "bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700/50"
              )}
            >
              <Trash2 size={18} />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* Footer info */}
        {/* <div className="bg-rose-500/5 p-4 text-center border-t border-rose-500/10">
          <p className="text-[10px] font-bold text-rose-500/60 uppercase tracking-widest">
            Danger Zone
          </p>
        </div> */}
      </div>
    </div>
  );
};

export default DeleteProjectModal;
