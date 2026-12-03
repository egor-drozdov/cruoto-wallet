import React from 'react';
import { X } from 'lucide-react';
import { L } from '../../i18n';
import { Portal } from '../ui/Portal';

export const Sheet: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({ title, onClose, children }) => (
  <Portal><div
    className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4"
    style={{ backgroundColor: 'var(--scrim)' }}
    onClick={onClose}
  >
    <div
      className="w-full max-w-[430px] cru-sheet sheetin p-5 max-h-[88vh] overflow-y-auto space-y-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-10 h-1 rounded-full mx-auto -mt-1" style={{ backgroundColor: 'var(--bd2)' }} />
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[18px] font-bold">{title}</h3>
        <button onClick={onClose} aria-label={L('Close')} className="tap cru-icon-btn">
          <X className="w-5 h-5" />
        </button>
      </div>
      {children}
    </div>
  </div></Portal>
);
