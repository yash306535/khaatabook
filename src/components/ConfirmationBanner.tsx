import React, { useEffect, useState } from 'react';
import { Check, Pencil, RotateCcw, X } from 'lucide-react';
import type { ConfirmationState } from '../types/ledger.ts';
import { formatINR } from '../utils/formatters.ts';

interface ConfirmationBannerProps {
  confirmation: ConfirmationState;
  onUndo: () => void;
  onEditAmount: (newAmount: number) => void;
  onDismiss: () => void;
}

export const ConfirmationBanner: React.FC<ConfirmationBannerProps> = ({
  confirmation,
  onUndo,
  onEditAmount,
  onDismiss,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [isEditing, setIsEditing] = useState(false);
  const [draftAmount, setDraftAmount] = useState(
    confirmation.amount ? String(confirmation.amount) : ''
  );

  useEffect(() => {
    setIsEditing(false);
    setDraftAmount(confirmation.amount ? String(confirmation.amount) : '');
    const updateTimer = () => {
      const rem = Math.max(0, Math.ceil((confirmation.expiresAt - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem === 0 && !isEditing) {
        onDismiss();
      }
    };
    updateTimer();
    const id = window.setInterval(updateTimer, 500);
    return () => window.clearInterval(id);
  }, [confirmation, isEditing, onDismiss]);

  const isUdhaar = confirmation.type === 'udhaar' || confirmation.type === 'edit';
  const isPayment = confirmation.type === 'payment';
  const isUndo = confirmation.type === 'undo';

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(draftAmount, 10);
    if (!Number.isNaN(num) && num > 0) {
      onEditAmount(num);
      setIsEditing(false);
    }
  };

  return (
    <div className="bg-white border border-[#E5E2DC] rounded-[12px] p-3.5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              isUndo
                ? 'bg-[#5C6470]/15 text-[#5C6470]'
                : isPayment
                ? 'bg-[#0D7A4E]/15 text-[#0D7A4E]'
                : 'bg-[#C23B22]/12 text-[#C23B22]'
            }`}
          >
            {isUndo ? <RotateCcw className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center flex-wrap gap-1.5">
              <span className="text-sm font-bold text-[#14181F]">
                {confirmation.customerName}
              </span>
              {confirmation.amount !== undefined && confirmation.type !== 'query' && !isUndo && (
                <span
                  className={`font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-md ${
                    isPayment
                      ? 'bg-[#0D7A4E]/10 text-[#0D7A4E]'
                      : 'bg-[#C23B22]/10 text-[#C23B22]'
                  }`}
                >
                  {isPayment ? '-' : '+'}
                  {formatINR(confirmation.amount)}
                </span>
              )}
              {confirmation.type === 'query' && (
                <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-md bg-[#F7F6F2] text-[#14181F] border border-[#E5E2DC]">
                  Balance: {formatINR(confirmation.newBalance)}
                </span>
              )}
            </div>

            {confirmation.items.length > 0 && (
              <p className="text-xs text-[#5C6470] mt-0.5">
                {confirmation.items.join(', ')}
              </p>
            )}

            <p className="text-xs text-[#14181F]/80 mt-1 font-medium">
              {confirmation.spokenReply}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-[#5C6470] hover:text-[#14181F] p-1 rounded-md cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="mt-2.5 flex items-center gap-2">
          <input
            type="number"
            value={draftAmount}
            onChange={(e) => setDraftAmount(e.target.value)}
            className="font-mono-tabular w-28 px-2.5 py-1.5 text-sm border border-[#E5E2DC] rounded-lg focus:outline-none focus:border-[#0D7A4E]"
            placeholder="Amount"
            autoFocus
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-[#0D7A4E] text-white rounded-lg cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="px-2.5 py-1.5 text-xs font-semibold text-[#5C6470] cursor-pointer"
          >
            Cancel
          </button>
        </form>
      ) : (
        confirmation.canUndo && (
          <div className="mt-2.5 pt-2.5 border-t border-[#E5E2DC]/70 flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#5C6470]">
              New balance:{' '}
              <strong className="font-mono-tabular text-[#14181F]">
                {formatINR(confirmation.newBalance)}
              </strong>
            </span>
            <div className="flex items-center gap-2">
              {isUdhaar && (
                <button
                  type="button"
                  onClick={() => setIsEditing(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#14181F] bg-[#F7F6F2] hover:bg-[#ECEAE4] border border-[#E5E2DC] rounded-lg cursor-pointer"
                >
                  <Pencil className="w-3 h-3" />
                  Edit
                </button>
              )}
              <button
                type="button"
                onClick={onUndo}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#C23B22] bg-[#C23B22]/8 hover:bg-[#C23B22]/15 border border-[#C23B22]/20 rounded-lg cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Undo ({secondsLeft}s)
              </button>
            </div>
          </div>
        )
      )}
    </div>
  );
};
