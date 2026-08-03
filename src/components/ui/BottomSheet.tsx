import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({ isOpen, onClose, title, children }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-end md:justify-start md:items-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#2d2d25]/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
        onClick={onClose}
      />

      {/* Sheet / Drawer Content Container */}
      <div className="relative bg-[#fcfcfb] rounded-t-3xl border-t border-[#e2e2d8] shadow-2xl max-h-[88vh] flex flex-col w-full z-10 overflow-hidden animate-in slide-in-from-bottom duration-200 md:h-full md:max-h-full md:w-[500px] md:max-w-xl md:rounded-none md:rounded-l-3xl md:border-t-0 md:border-l md:slide-in-from-right">
        {/* Mobile Drag Indicator */}
        <div className="w-full pt-3 pb-1 flex justify-center bg-[#f5f5f0] md:hidden cursor-pointer" onClick={onClose}>
          <div className="w-12 h-1.5 rounded-full bg-[#a3a395]" />
        </div>

        {/* Sheet Header */}
        {title && (
          <div className="px-5 py-3 border-b border-[#e2e2d8] bg-[#f5f5f0] flex items-center justify-between">
            <h3 className="font-serif font-bold text-[#2d2d2d] text-base">{title}</h3>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-[#e8e8df] text-[#7a7a6a] hover:text-[#2d2d2d] transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* Sheet Scrollable Body */}
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};
