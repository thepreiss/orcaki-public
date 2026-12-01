import React from 'react';
import { useToastStore } from '../../stores/toastStore';
import { CheckCircle, WarningCircle, Warning, Info, X } from '@phosphor-icons/react';

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useToastStore();

  const getIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle size={20} weight="fill" />;
      case 'error':
        return <WarningCircle size={20} weight="fill" />;
      case 'warning':
        return <Warning size={20} weight="fill" />;
      case 'info':
      default:
        return <Info size={20} weight="fill" />;
    }
  };

  if (toasts.length === 0) return null;

  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          <div className="toast-icon">{getIcon(toast.type)}</div>
          <div className="toast-message">{toast.message}</div>
          <button 
            className="toast-close" 
            onClick={() => removeToast(toast.id)}
            aria-label="Fechar notificação"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
};
