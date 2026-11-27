import React, { useState } from 'react';
import { Keyboard, Mic, MicOff, Send, Volume2 } from 'lucide-react';

interface VoiceControlDockProps {
  isListening: boolean;
  isSpeechSupported: boolean;
  interimTranscript: string;
  audioLevels: number[];
  lang: 'en-IN' | 'hi-IN';
  onToggleLang: () => void;
  onToggleListen: () => void;
  onSimulatePhrase: (phrase: string) => void;
}

const QUICK_CHIPS = [
  { label: 'Ramesh 2kg aata 180 udhaar', value: 'Ramesh 2kg aata 180 udhaar' },
  { label: 'Ramesh ne 500 GPay diye', value: 'Ramesh ne 500 GPay diye' },
  { label: 'Suresh ka kitna baaki hai?', value: 'Suresh ka kitna baaki hai?' },
  { label: '2 kilo chawal likh do', value: '2 kilo chawal likh do', isWarn: true },
  { label: 'Simulate Noisy Shop', value: 'Simulate Noisy Shop', isWarn: true },
];

export const VoiceControlDock: React.FC<VoiceControlDockProps> = ({
  isListening,
  isSpeechSupported,
  interimTranscript,
  audioLevels,
  lang,
  onToggleLang,
  onToggleListen,
  onSimulatePhrase,
}) => {
  const [showTextInput, setShowTextInput] = useState(false);
  const [typedCommand, setTypedCommand] = useState('');

  const handleSubmitTyped = (e: React.FormEvent) => {
    e.preventDefault();
    if (!typedCommand.trim()) return;
    onSimulatePhrase(typedCommand.trim());
    setTypedCommand('');
  };

  return (
    <div className="sticky bottom-0 z-20 bg-[#F7F6F2]/95 backdrop-blur-sm border-t border-[#E5E2DC] pt-2.5 pb-3.5 px-3.5">
      {/* Quick-Test Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C6470] shrink-0 mr-0.5">
          Try Voice:
        </span>
        {QUICK_CHIPS.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => onSimulatePhrase(chip.value)}
            className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              chip.isWarn
                ? 'bg-[#D97706]/8 text-[#9A5204] border-[#D97706]/25 hover:bg-[#D97706]/15'
                : 'bg-white text-[#14181F] border-[#E5E2DC] hover:border-[#0D7A4E]/50 hover:text-[#0D7A4E]'
            }`}
          >
            "{chip.label}"
          </button>
        ))}
      </div>

      {/* Optional manual Hinglish command input */}
      {showTextInput && (
        <form onSubmit={handleSubmitTyped} className="mb-2.5 flex items-center gap-2">
          <input
            type="text"
            value={typedCommand}
            onChange={(e) => setTypedCommand(e.target.value)}
            placeholder='Type Hinglish e.g. "Sunita ko dedh sau doodh likho"'
            className="flex-1 px-3 py-2 text-xs bg-white border border-[#E5E2DC] rounded-[10px] focus:outline-none focus:border-[#0D7A4E]"
            autoFocus
          />
          <button
            type="submit"
            className="p-2 bg-[#0D7A4E] text-white rounded-[10px] cursor-pointer"
            aria-label="Send command"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      )}

      {/* Live Waveform / Transcript Strip when listening */}
      {isListening && (
        <div className="mb-2.5 bg-white border border-[#0D7A4E]/35 rounded-[10px] px-3 py-2 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1 h-5">
            {audioLevels.map((lvl, idx) => (
              <span
                key={idx}
                className="w-1 rounded-full bg-[#0D7A4E] transition-all duration-75"
                style={{ height: `${Math.round(lvl * 20)}px` }}
              />
            ))}
          </div>
          <span className="text-xs font-medium text-[#14181F] truncate flex-1">
            {interimTranscript || 'Sun raha hoon... boliye'}
          </span>
        </div>
      )}

      {/* Main Mic Bar */}
      <div className="flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onToggleLang}
          className="px-2.5 py-2 rounded-[10px] bg-white border border-[#E5E2DC] text-xs font-semibold text-[#14181F] hover:bg-[#ECEAE4]/60 cursor-pointer shrink-0"
          title="Switch Speech Recognition Language"
        >
          {lang === 'en-IN' ? 'EN-IN' : 'HI-IN'}
        </button>

        <button
          type="button"
          onClick={onToggleListen}
          className={`relative flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-[12px] font-semibold text-sm transition-all cursor-pointer shadow-sm ${
            isListening
              ? 'bg-[#C23B22] text-white'
              : 'bg-[#0D7A4E] hover:bg-[#0B6641] text-white'
          }`}
        >
          {isListening && (
            <span className="absolute inset-0 rounded-[12px] border-2 border-[#C23B22] animate-pulse-ring pointer-events-none" />
          )}
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" />
              <span>Stop Listening</span>
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" />
              <span>
                {isSpeechSupported ? 'Bol kar Likho (Tap Mic)' : 'Mic Unavailable (Use Chips)'}
              </span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => setShowTextInput((v) => !v)}
          className={`p-2.5 rounded-[10px] border cursor-pointer shrink-0 ${
            showTextInput
              ? 'bg-[#14181F] text-white border-[#14181F]'
              : 'bg-white text-[#5C6470] border-[#E5E2DC] hover:text-[#14181F]'
          }`}
          title="Type a Hinglish command"
          aria-label="Toggle text command input"
        >
          {showTextInput ? <Volume2 className="w-4 h-4" /> : <Keyboard className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
};
