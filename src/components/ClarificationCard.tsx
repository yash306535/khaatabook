import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { ClarificationState, Customer } from '../types/ledger.ts';

interface ClarificationCardProps {
  clarification: ClarificationState;
  customers: Customer[];
  onResolve: (override: { customer?: Customer; amount?: number }) => void;
  onCancel: () => void;
}

export const ClarificationCard: React.FC<ClarificationCardProps> = ({
  clarification,
  customers,
  onResolve,
  onCancel,
}) => {
  const [amountInput, setAmountInput] = useState(
    clarification.partialAmount ? String(clarification.partialAmount) : ''
  );

  const needsCustomer = clarification.missingFields.includes('customer');
  const needsAmount = clarification.missingFields.includes('amount');

  const handleAmountSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseInt(amountInput, 10);
    if (!Number.isNaN(val) && val > 0) {
      onResolve({ amount: val });
    }
  };

  return (
    <div className="bg-[#D97706]/8 border border-[#D97706]/35 rounded-[12px] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#D97706]">
              {needsCustomer && needsAmount
                ? 'Customer Name & Amount missing'
                : needsCustomer
                ? 'Customer Name missing'
                : 'Amount missing'}
            </div>
            <p className="text-sm font-semibold text-[#14181F] mt-0.5">
              {clarification.promptMessage}
            </p>
            {clarification.partialItems.length > 0 && (
              <p className="text-xs text-[#5C6470] mt-0.5">
                Items heard: <strong>{clarification.partialItems.join(', ')}</strong>
              </p>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel clarification"
          className="text-[#5C6470] hover:text-[#14181F] p-1 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {needsCustomer && (
        <div className="mt-3">
          <div className="text-[11px] font-medium text-[#5C6470] mb-1.5">
            Tap customer or speak name:
          </div>
          <div className="flex flex-wrap gap-1.5">
            {customers.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onResolve({ customer: c })}
                className="px-2.5 py-1 text-xs font-semibold bg-white hover:bg-[#F7F6F2] text-[#14181F] border border-[#E5E2DC] rounded-lg cursor-pointer"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {needsAmount && (
        <form onSubmit={handleAmountSubmit} className="mt-3 flex items-center gap-2">
          <input
            type="number"
            value={amountInput}
            onChange={(e) => setAmountInput(e.target.value)}
            placeholder="Enter ₹ amount"
            className="font-mono-tabular flex-1 px-3 py-1.5 text-sm bg-white border border-[#E5E2DC] rounded-lg focus:outline-none focus:border-[#D97706]"
          />
          <button
            type="submit"
            className="px-3 py-1.5 text-xs font-semibold bg-[#D97706] text-white rounded-lg cursor-pointer"
          >
            Confirm ₹
          </button>
        </form>
      )}
    </div>
  );
};
