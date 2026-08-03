import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface ConfirmationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDanger?: boolean;
  loading?: boolean;
}

export const ConfirmationDialog: React.FC<ConfirmationDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDanger = false,
  loading = false
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-[#2d2d25]/80 backdrop-blur-xs" onClick={onClose} />

      <div className="relative bg-[#fcfcfb] rounded-2xl shadow-2xl border border-[#e2e2d8] max-w-md w-full p-5 overflow-hidden z-10 space-y-4 animate-in zoom-in-95 duration-150">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                isDanger ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'
              }`}
            >
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-serif font-bold text-[#2d2d2d] text-base">{title}</h3>
            </div>
          </div>
          <button onClick={onClose} className="text-[#a3a395] hover:text-[#2d2d2d]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-[#5a5a40] leading-relaxed">{message}</p>

        <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e2e2d8]">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="px-4 py-2 border border-[#e2e2d8] bg-[#f5f5f0] text-[#5a5a40] text-xs font-semibold rounded-xl hover:bg-[#e8e8df]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-4 py-2 text-xs font-bold rounded-xl shadow-xs transition disabled:opacity-50 ${
              isDanger
                ? 'bg-red-700 hover:bg-red-800 text-white'
                : 'bg-[#5a5a40] hover:bg-[#4a4a33] text-white'
            }`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
