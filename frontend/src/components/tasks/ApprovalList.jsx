import React, { useState } from 'react';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  ArrowRight,
  User,
  Calendar,
  MessageSquare,
  AlertTriangle,
  Check,
  X
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../utils/cn';
import { useTasks } from '../../hooks/useTasks';

const ApprovalList = ({ projectId, project }) => {
  const { tasks, approveTask, isLoading } = useTasks(projectId, { fetchOnMount: false });
  const [confirmAction, setConfirmAction] = useState(null); // { taskId, status, title }

  const pendingTasks = tasks.filter(t => t.approvalStatus === 'pending' || !t.isApproved);

  const handleAction = async () => {
    if (!confirmAction) return;
    try {
      await approveTask({ taskId: confirmAction.taskId, status: confirmAction.status });
      setConfirmAction(null);
    } catch (err) {
      console.error(`Failed to ${confirmAction.status} task:`, err);
    }
  };

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-500">
        <Clock className="animate-pulse mb-4 text-primary" size={40} />
        <p className="text-lg">Loading task requests...</p>
      </div>
    );
  }

  if (pendingTasks.length === 0) {
    return (
      <div className="py-32 flex flex-col items-center justify-center text-center px-6 border-2 border-dashed border-slate-800 rounded-md animate-in fade-in zoom-in-95 duration-500">
        <div className="w-20 h-20 bg-slate-900/50 rounded-md flex items-center justify-center text-slate-600 mb-6 border border-slate-800 shadow-inner">
          <CheckCircle size={40} />
        </div>
        <h3 className="text-2xl font-bold text-white mb-2 tracking-tight uppercase">Queue is Clear!</h3>
        <p className="text-slate-500 max-w-sm text-sm font-medium">There are no pending task requests requiring your attention right now.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-white mb-2 uppercase tracking-tighter">Pending Approvals</h2>
          <p className="text-slate-500 text-sm font-bold uppercase tracking-widest opacity-60">Review task creation requests from your team.</p>
        </div>
        <div className="bg-primary/10 border border-primary/20 text-primary px-6 py-3 rounded-md font-black text-xs uppercase tracking-widest shadow-lg shadow-primary/5">
          {pendingTasks.length} Request{pendingTasks.length !== 1 ? 's' : ''}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {pendingTasks.map((task) => (
          <div 
            key={task._id} 
            className="group bg-[#1e293b] border border-white/5 p-8 rounded-md hover:border-primary/30 transition-all shadow-2xl hover:shadow-primary/5 relative overflow-hidden"
          >
            {/* Background Accent */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-[80px] -mr-32 -mt-32 pointer-events-none group-hover:bg-primary/10 transition-colors" />
            
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10 relative z-10">
              <div className="space-y-5 flex-1">
                <div className="flex items-center space-x-4">
                  <span className={cn(
                    "px-4 py-1.5 rounded-md text-[10px] font-black uppercase tracking-[0.2em] border shadow-inner",
                    task.priority === 'critical' ? "text-rose-400 border-rose-400/20 bg-rose-400/10" :
                    task.priority === 'high' ? "text-orange-400 border-orange-400/20 bg-orange-400/10" : 
                    "text-blue-400 border-blue-400/20 bg-blue-400/10"
                  )}>
                    {task.priority || 'medium'}
                  </span>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-[0.2em] bg-slate-900/50 px-3 py-1 rounded-md border border-white/5 shadow-inner">
                    {task.type || 'task'}
                  </span>
                </div>

                <h3 className="text-2xl font-bold text-white group-hover:text-primary transition-colors tracking-tight">{task.title}</h3>
                <p className="text-slate-400 text-sm font-medium line-clamp-2 leading-relaxed opacity-80 italic">
                  "{task.description || 'No description provided.'}"
                </p>

                <div className="flex flex-wrap items-center gap-8 text-slate-500 pt-2">
                  <div className="flex items-center space-x-3 text-[11px] font-black uppercase tracking-widest">
                    <div className="w-8 h-8 rounded-md bg-slate-900 flex items-center justify-center border border-white/5 shadow-inner text-primary">
                      <User size={14} />
                    </div>
                    <span>Origin: <span className="text-slate-200 ml-1">{(task.createdBy?.name) || 'Unknown User'}</span></span>
                  </div>
                  {task.dueDate && (
                    <div className="flex items-center space-x-3 text-[11px] font-black uppercase tracking-widest">
                       <div className="w-8 h-8 rounded-md bg-slate-900 flex items-center justify-center border border-white/5 shadow-inner text-indigo-400">
                        <Calendar size={14} />
                      </div>
                      <span>Deadline: <span className="text-slate-200 ml-1">{format(new Date(task.dueDate), 'MMM d, yyyy')}</span></span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center space-x-4 lg:flex-col lg:items-stretch lg:space-x-0 lg:space-y-4 lg:w-48">
                <button 
                  onClick={() => setConfirmAction({ taskId: task._id, status: 'approved', title: task.title })}
                  className="flex-1 flex items-center justify-center space-x-3 bg-emerald-500 hover:bg-emerald-600 text-white font-black py-4 rounded-md transition-all shadow-xl shadow-emerald-500/20 active:scale-95 text-xs uppercase tracking-widest group/btn"
                >
                  <CheckCircle size={20} className="group-hover/btn:scale-110 transition-transform" />
                  <span>Approve</span>
                </button>
                <button 
                  onClick={() => setConfirmAction({ taskId: task._id, status: 'rejected', title: task.title })}
                  className="flex-1 flex items-center justify-center space-x-3 bg-slate-800/50 hover:bg-rose-500/10 hover:text-rose-500 text-slate-400 font-black py-4 rounded-md transition-all active:scale-95 group/reject border border-white/5 hover:border-rose-500/30 text-xs uppercase tracking-widest"
                >
                  <XCircle size={20} className="group-hover/reject:scale-110 transition-transform" />
                  <span>Reject</span>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4 animate-in fade-in duration-300">
           <div className={cn(
             "w-full max-w-sm rounded-md border shadow-2xl p-10 text-center animate-in zoom-in-95 duration-300",
             confirmAction.status === 'approved' ? "bg-slate-900 border-emerald-500/20 shadow-emerald-500/5" : "bg-slate-900 border-rose-500/20 shadow-rose-500/5"
           )}>
              <div className={cn(
                "w-20 h-20 rounded-md flex items-center justify-center mx-auto mb-8 shadow-inner",
                confirmAction.status === 'approved' ? "bg-emerald-500/10 text-emerald-500" : "bg-rose-500/10 text-rose-500"
              )}>
                {confirmAction.status === 'approved' ? <CheckCircle size={40} strokeWidth={2.5} /> : <AlertTriangle size={40} strokeWidth={2.5} />}
              </div>
              
              <h3 className="text-2xl font-black text-white mb-3 uppercase tracking-tighter">
                {confirmAction.status === 'approved' ? 'Confirm Approval?' : 'Confirm Rejection?'}
              </h3>
              <p className="text-slate-400 text-sm font-medium mb-10 leading-relaxed px-2">
                Are you sure you want to {confirmAction.status} the request for <span className="text-white font-bold tracking-tight">"{confirmAction.title}"</span>?
              </p>

              <div className="flex space-x-4">
                <button 
                  onClick={() => setConfirmAction(null)}
                  className="flex-1 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white py-4 rounded-md font-black transition-all active:scale-95 text-[10px] uppercase tracking-[0.2em]"
                >
                  Go Back
                </button>
                <button 
                  onClick={handleAction}
                  className={cn(
                    "flex-1 text-white py-4 rounded-md font-black transition-all shadow-xl active:scale-95 text-[10px] uppercase tracking-[0.2em] transform",
                    confirmAction.status === 'approved' ? "bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/20" : "bg-rose-500 hover:bg-rose-600 shadow-rose-500/20"
                  )}
                >
                  Confirm
                </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default ApprovalList;
