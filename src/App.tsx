import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  MessageCircle,
  RotateCcw,
  Search,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useVoiceLedger } from './hooks/useVoiceLedger.ts';
import { formatINR } from './utils/formatters.ts';
import { LedgerRow } from './components/LedgerRow.tsx';
import { ConfirmationBanner } from './components/ConfirmationBanner.tsx';
import { ClarificationCard } from './components/ClarificationCard.tsx';
import { ReminderSheet } from './components/ReminderSheet.tsx';
import { CustomerDetailSheet } from './components/CustomerDetailSheet.tsx';
import { VoiceControlDock } from './components/VoiceControlDock.tsx';

type FilterTab = 'all' | 'due' | 'settled';

const JUDGE_PRESETS = [
  {
    title: 'Add Udhaar (Hinglish + Fuzzy Name)',
    phrase: 'Rames bhai ke naam par 2 kilo aata aur 1 litre tel, 180 rupaye udhaar likh do',
  },
  {
    title: 'Regional Number ("dedh sau")',
    phrase: 'Sunita ko dedh sau rupaye ka doodh likho',
  },
  {
    title: 'Record GPay Payment',
    phrase: 'Ramesh ne 500 rupaye GPay kar diye',
  },
  {
    title: 'Query Customer Balance',
    phrase: 'Suresh ka kitna baaki hai?',
  },
  {
    title: 'Voice Correction ("180 nahi 280")',
    phrase: '180 nahi 280 karo',
  },
  {
    title: 'Missing Info Recovery',
    phrase: '2 kilo chawal likh do',
  },
  {
    title: 'WhatsApp Reminders',
    phrase: 'Sab udhaar waalon ko WhatsApp reminder bhej do',
  },
  {
    title: 'Undo Last Entry',
    phrase: 'Galat hai, pichla entry hatao',
  },
];

export function App() {
  const {
    customers,
    totalUdhaarPending,
    collectedToday,
    lang,
    setLang,
    isMuted,
    setIsMuted,
    isListening,
    isSpeechSupported,
    interimTranscript,
    audioLevels,
    confirmation,
    setConfirmation,
    clarification,
    setClarification,
    noiseWarning,
    setNoiseWarning,
    highlightedCustomerId,
    reminderSheetOpen,
    setReminderSheetOpen,
    toggleListening,
    startListening,
    processTranscript,
    resolveClarification,
    undoLast,
    editConfirmationAmount,
    markCustomerPaid,
    resetDemo,
  } = useVoiceLedger();

  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) ?? null,
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers
      .filter((c) => {
        if (filterTab === 'due' && c.balance <= 0) return false;
        if (filterTab === 'settled' && c.balance > 0) return false;
        if (q && !c.name.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => b.lastUpdated - a.lastUpdated);
  }, [customers, filterTab, searchQuery]);

  const dueCount = useMemo(
    () => customers.filter((c) => c.balance > 0).length,
    [customers]
  );

  return (
    <div className="min-h-screen bg-[#ECEAE4] flex items-start justify-center sm:py-6 sm:px-4">
      <div className="w-full max-w-[1000px] flex items-start justify-center gap-6">
        {/* Core 440px Mobile-First App Shell */}
        <main className="w-full max-w-[440px] min-h-screen sm:min-h-[820px] sm:max-h-[90vh] bg-[#F7F6F2] sm:rounded-[16px] sm:border sm:border-[#E5E2DC] sm:shadow-sm flex flex-col overflow-hidden">
          {/* Header */}
          <header className="bg-white border-b border-[#E5E2DC] px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-[8px] bg-[#0D7A4E] text-white flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-extrabold tracking-tight text-[#14181F]">
                    KhaataFlow
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#0D7A4E]/10 text-[#0D7A4E] border border-[#0D7A4E]/20 whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#0D7A4E]" />
                    Voice Ready • Hinglish
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setIsMuted((m) => !m)}
                className="p-1.5 rounded-lg border border-[#E5E2DC] text-[#5C6470] hover:text-[#14181F] bg-[#F7F6F2] cursor-pointer"
                title={isMuted ? 'Unmute voice reply' : 'Mute voice reply'}
                aria-label={isMuted ? 'Unmute voice reply' : 'Mute voice reply'}
              >
                {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                onClick={resetDemo}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] hover:bg-[#ECEAE4] text-[11px] font-semibold text-[#5C6470] hover:text-[#14181F] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Demo
              </button>
            </div>
          </header>

          {/* Compact 2-Column Financial Strip */}
          <section className="px-3.5 pt-3.5 shrink-0">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-white border border-[#E5E2DC] rounded-[12px] p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6470]">
                  Total Udhaar Pending
                </div>
                <div className="font-mono-tabular text-xl font-bold text-[#C23B22] mt-1">
                  {formatINR(totalUdhaarPending)}
                </div>
              </div>
              <div className="bg-white border border-[#E5E2DC] rounded-[12px] p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#5C6470]">
                  Collected Today
                </div>
                <div className="font-mono-tabular text-xl font-bold text-[#0D7A4E] mt-1">
                  {formatINR(collectedToday)}
                </div>
              </div>
            </div>
          </section>

          {/* Search & Filter Bar */}
          <section className="px-3.5 pt-3 shrink-0 space-y-2.5">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#5C6470] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search customer..."
                  className="w-full pl-8 pr-3 py-2 text-xs bg-white border border-[#E5E2DC] rounded-[10px] focus:outline-none focus:border-[#0D7A4E]"
                />
              </div>
              <button
                type="button"
                onClick={() => setReminderSheetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white hover:bg-[#ECEAE4]/50 text-[#14181F] border border-[#E5E2DC] rounded-[10px] cursor-pointer shrink-0"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#0D7A4E]" />
                Remind ({dueCount})
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${customers.length})` },
                  { id: 'due', label: `Udhaar Due (${dueCount})` },
                  { id: 'settled', label: `Settled (${customers.length - dueCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    filterTab === tab.id
                      ? 'bg-[#14181F] text-white'
                      : 'bg-white text-[#5C6470] border border-[#E5E2DC] hover:text-[#14181F]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </section>

          {/* Scrollable Ledger Body */}
          <section className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5">
            {/* High Background Noise Warning */}
            {noiseWarning && (
              <div className="bg-[#D97706]/10 border border-[#D97706]/40 rounded-[12px] p-3.5 flex items-center justify-between gap-3 animate-pulse">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-[#9A5204]">
                      Shoor zyada hai — please speak closer to the mic
                    </div>
                    <div className="text-[11px] text-[#5C6470] mt-0.5">
                      High shop noise detected or mic unavailable.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNoiseWarning(false);
                    startListening();
                  }}
                  className="px-3 py-1.5 text-xs font-semibold bg-[#D97706] text-white rounded-lg cursor-pointer shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Missing Field Clarification Card */}
            {clarification && (
              <ClarificationCard
                clarification={clarification}
                customers={customers}
                onResolve={resolveClarification}
                onCancel={() => setClarification(null)}
              />
            )}

            {/* 10-Second Undo Confirmation Banner */}
            {confirmation && (
              <ConfirmationBanner
                confirmation={confirmation}
                onUndo={undoLast}
                onEditAmount={editConfirmationAmount}
                onDismiss={() => setConfirmation(null)}
              />
            )}

            {/* Customer Ledger Rows */}
            <div className="space-y-2">
              {filteredCustomers.length === 0 ? (
                <div className="bg-white border border-[#E5E2DC] rounded-[12px] p-6 text-center text-xs text-[#5C6470]">
                  No matching customers found.
                </div>
              ) : (
                filteredCustomers.map((customer) => (
                  <LedgerRow
                    key={customer.id}
                    customer={customer}
                    isHighlighted={highlightedCustomerId === customer.id}
                    onSelect={(c) => setSelectedCustomerId(c.id)}
                  />
                ))
              )}
            </div>
          </section>

          {/* Bottom Voice Control Dock */}
          <VoiceControlDock
            isListening={isListening}
            isSpeechSupported={isSpeechSupported}
            interimTranscript={interimTranscript}
            audioLevels={audioLevels}
            lang={lang}
            onToggleLang={() => setLang((l) => (l === 'en-IN' ? 'hi-IN' : 'en-IN'))}
            onToggleListen={toggleListening}
            onSimulatePhrase={processTranscript}
          />
        </main>

        {/* Desktop-Only Demo Guide / Judge Presets Panel */}
        <aside className="hidden xl:block w-[320px] bg-white border border-[#E5E2DC] rounded-[14px] p-4 shadow-sm">
          <div className="text-xs font-bold uppercase tracking-wider text-[#0D7A4E]">
            Demo Guide • Judge Presets
          </div>
          <h2 className="text-base font-bold text-[#14181F] mt-1">
            Test Voice Without a Mic
          </h2>
          <p className="text-xs text-[#5C6470] mt-1 leading-relaxed">
            Click any Hinglish command below to run the deterministic parser, update the ledger, and hear the 2-second TTS confirmation.
          </p>

          <div className="mt-3.5 space-y-2">
            {JUDGE_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => processTranscript(preset.phrase)}
                className="w-full text-left p-2.5 rounded-[10px] bg-[#F7F6F2] hover:bg-[#ECEAE4]/80 border border-[#E5E2DC] transition-colors cursor-pointer"
              >
                <div className="text-xs font-bold text-[#14181F]">{preset.title}</div>
                <div className="text-[11px] text-[#5C6470] mt-0.5 italic">
                  "{preset.phrase}"
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>

      {/* Bottom Sheets */}
      {selectedCustomer && (
        <CustomerDetailSheet
          customer={selectedCustomer}
          onClose={() => setSelectedCustomerId(null)}
          onMarkPaid={(id) => markCustomerPaid(id, 'upi')}
        />
      )}

      {reminderSheetOpen && (
        <ReminderSheet
          customers={customers}
          onClose={() => setReminderSheetOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
