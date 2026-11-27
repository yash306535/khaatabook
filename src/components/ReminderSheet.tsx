import React from 'react';
import { MessageCircle, X } from 'lucide-react';
import type { Customer } from '../types/ledger.ts';
import { formatINR } from '../utils/formatters.ts';

interface ReminderSheetProps {
  customers: Customer[];
  onClose: () => void;
}

export const ReminderSheet: React.FC<ReminderSheetProps> = ({
  customers,
  onClose,
}) => {
  const dueCustomers = customers.filter((c) => c.balance > 0);

  const buildWhatsAppUrl = (c: Customer) => {
    const firstName = c.name.split(' ')[0];
    const message = `Namaste ${firstName} ji, aapka ₹${c.balance} udhaar baaki hai. Kripya UPI se payment karein. Dhanyavaad!`;
    const phone = c.phone ? `91${c.phone.replace(/\D/g, '')}` : '';
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/35 p-0 sm:p-4">
      <div className="w-full max-w-[440px] bg-[#F7F6F2] rounded-t-[16px] sm:rounded-[14px] border border-[#E5E2DC] max-h-[82vh] flex flex-col overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-4 py-3.5 bg-white border-b border-[#E5E2DC]">
          <div>
            <h2 className="text-base font-bold text-[#14181F]">
              WhatsApp Udhaar Reminders
            </h2>
            <p className="text-xs text-[#5C6470]">
              {dueCustomers.length} customer{dueCustomers.length === 1 ? '' : 's'} with pending balance
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reminders"
            className="p-1.5 rounded-lg text-[#5C6470] hover:bg-[#F7F6F2] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 space-y-2.5 overflow-y-auto">
          {dueCustomers.length === 0 ? (
            <div className="bg-white border border-[#E5E2DC] rounded-[12px] p-6 text-center text-sm text-[#5C6470]">
              Sabhi customers ka hisab clear hai! Koi udhaar baaki nahi hai.
            </div>
          ) : (
            dueCustomers.map((c) => {
              const firstName = c.name.split(' ')[0];
              const preview = `Namaste ${firstName} ji, aapka ${formatINR(c.balance)} udhaar baaki hai. Kripya UPI se payment karein.`;
              return (
                <div
                  key={c.id}
                  className="bg-white border border-[#E5E2DC] rounded-[12px] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#14181F]">{c.name}</span>
                    <span className="font-mono-tabular text-sm font-bold text-[#C23B22]">
                      {formatINR(c.balance)}
                    </span>
                  </div>
                  <p className="text-xs text-[#5C6470] bg-[#F7F6F2] border border-[#E5E2DC]/80 rounded-lg p-2.5 mt-2 italic">
                    "{preview}"
                  </p>
                  <div className="mt-2.5 flex justify-end">
                    <a
                      href={buildWhatsAppUrl(c)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#0D7A4E] hover:bg-[#0B6641] text-white rounded-lg transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Send via WhatsApp
                    </a>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
