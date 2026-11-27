import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  ClarificationState,
  ConfirmationState,
  Customer,
  LedgerTransaction,
  PaymentMethod,
} from '../types/ledger.ts';
import { SEED_CUSTOMERS } from '../utils/seedData.ts';
import { parseVoiceCommand, normalizeHinglishNumbers, normalizeScript } from '../utils/voiceParser.ts';
import { matchCustomerName } from '../utils/fuzzyMatch.ts';

const STORAGE_KEY = 'khaataflow_customers_v1';

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

function loadInitialCustomers(): Customer[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Customer[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors and fall back to seed data
  }
  return SEED_CUSTOMERS;
}

export function useVoiceLedger() {
  const [customers, setCustomers] = useState<Customer[]>(loadInitialCustomers);
  const [lang, setLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const [isMuted, setIsMuted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [audioLevels, setAudioLevels] = useState<number[]>(
    Array.from({ length: 12 }, () => 0.18)
  );
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [clarification, setClarification] = useState<ClarificationState | null>(null);
  const [noiseWarning, setNoiseWarning] = useState(false);
  const [highlightedCustomerId, setHighlightedCustomerId] = useState<string | null>(null);
  const [reminderSheetOpen, setReminderSheetOpen] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const customersRef = useRef<Customer[]>(customers);
  customersRef.current = customers;

  const clarificationRef = useRef<ClarificationState | null>(clarification);
  clarificationRef.current = clarification;

  const confirmationRef = useRef<ConfirmationState | null>(confirmation);
  confirmationRef.current = confirmation;

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
    } catch {
      // Ignore quota errors
    }
  }, [customers]);

  const isSpeechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (isMuted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        const voices = window.speechSynthesis.getVoices();
        const preferred =
          voices.find((v) => v.lang === lang) ||
          voices.find((v) => v.lang === 'en-IN') ||
          voices.find((v) => v.lang === 'hi-IN');
        if (preferred) {
          utterance.voice = preferred;
          utterance.lang = preferred.lang;
        } else {
          utterance.lang = lang;
        }
        utterance.rate = 1.05;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      } catch {
        // Ignore TTS errors in restricted browsers
      }
    },
    [isMuted, lang]
  );

  const flashCustomerHighlight = useCallback((customerId: string) => {
    setHighlightedCustomerId(customerId);
    window.setTimeout(() => {
      setHighlightedCustomerId((curr) => (curr === customerId ? null : curr));
    }, 1900);
  }, []);

  const commitTransaction = useCallback(
    (params: {
      customerId?: string;
      newCustomerName?: string;
      type: 'udhaar' | 'payment';
      amount: number;
      items: string[];
      paymentMethod?: PaymentMethod;
      rawTranscript: string;
    }) => {
      const now = Date.now();
      const txId = `tx-${now}-${Math.random().toString(36).slice(2, 6)}`;
      let targetCustomerId = params.customerId;
      let targetCustomerName = params.newCustomerName ?? 'Customer';
      let updatedBalance = 0;

      setCustomers((prev) => {
        if (targetCustomerId) {
          return prev.map((c) => {
            if (c.id !== targetCustomerId) return c;
            targetCustomerName = c.name;
            const delta = params.type === 'udhaar' ? params.amount : -params.amount;
            updatedBalance = Math.max(0, c.balance + delta);
            const newTx: LedgerTransaction = {
              id: txId,
              customerId: c.id,
              type: params.type,
              amount: params.amount,
              items: params.items,
              paymentMethod: params.paymentMethod,
              rawTranscript: params.rawTranscript,
              timestamp: now,
            };
            return {
              ...c,
              balance: updatedBalance,
              lastUpdated: now,
              transactions: [newTx, ...c.transactions],
            };
          });
        }

        // Create new customer
        const newId = `cust-${now}`;
        targetCustomerId = newId;
        updatedBalance = params.type === 'udhaar' ? params.amount : 0;
        const newTx: LedgerTransaction = {
          id: txId,
          customerId: newId,
          type: params.type,
          amount: params.amount,
          items: params.items,
          paymentMethod: params.paymentMethod,
          rawTranscript: params.rawTranscript,
          timestamp: now,
        };
        const newCust: Customer = {
          id: newId,
          name: targetCustomerName,
          balance: updatedBalance,
          lastUpdated: now,
          transactions: [newTx],
        };
        return [newCust, ...prev];
      });

      // Compute synchronously for confirmation banner & TTS
      const existing = params.customerId
        ? customersRef.current.find((c) => c.id === params.customerId)
        : undefined;
      const finalName = existing ? existing.name : targetCustomerName;
      const finalId = existing ? existing.id : targetCustomerId ?? `cust-${now}`;
      const finalBalance = existing
        ? Math.max(
            0,
            existing.balance + (params.type === 'udhaar' ? params.amount : -params.amount)
          )
        : params.type === 'udhaar'
        ? params.amount
        : 0;

      const firstName = finalName.split(' ')[0];
      const spokenReply =
        params.type === 'udhaar'
          ? `${firstName}: ${params.amount} rupaye likh diya, total ${finalBalance}.`
          : `${firstName}: ${params.amount} rupaye jama ho gaye, baaki ${finalBalance}.`;

      setConfirmation({
        id: `conf-${now}`,
        transactionId: txId,
        customerId: finalId,
        customerName: finalName,
        type: params.type,
        amount: params.amount,
        items: params.items,
        newBalance: finalBalance,
        rawTranscript: params.rawTranscript,
        spokenReply,
        expiresAt: now + 10_000,
        canUndo: true,
      });

      setClarification(null);
      setNoiseWarning(false);
      flashCustomerHighlight(finalId);
      speak(spokenReply);
    },
    [flashCustomerHighlight, speak]
  );

  const undoLast = useCallback(() => {
    const conf = confirmationRef.current;
    if (!conf || !conf.canUndo || !conf.transactionId) return;

    const txId = conf.transactionId;
    const custId = conf.customerId;

    setCustomers((prev) =>
      prev
        .map((c) => {
          if (c.id !== custId) return c;
          const remaining = c.transactions.filter((t) => t.id !== txId);
          // Recompute balance from transaction history
          const recomputed = remaining
            .slice()
            .reverse()
            .reduce((bal, t) => {
              return t.type === 'udhaar'
                ? bal + t.amount
                : Math.max(0, bal - t.amount);
            }, 0);
          return {
            ...c,
            balance: recomputed,
            transactions: remaining,
            lastUpdated: remaining[0]?.timestamp ?? c.lastUpdated,
          };
        })
        .filter((c) => c.transactions.length > 0)
    );

    const firstName = conf.customerName.split(' ')[0];
    const spoken = `${firstName} ki pichli entry hata di.`;
    setConfirmation({
      id: `conf-undo-${Date.now()}`,
      customerId: custId,
      customerName: conf.customerName,
      type: 'undo',
      amount: conf.amount,
      items: [],
      newBalance: 0,
      rawTranscript: 'Undo last entry',
      spokenReply: spoken,
      expiresAt: Date.now() + 4000,
      canUndo: false,
    });
    speak(spoken);
  }, [speak]);

  const editConfirmationAmount = useCallback(
    (newAmount: number) => {
      const conf = confirmationRef.current;
      if (!conf || !conf.transactionId || newAmount <= 0) return;

      const txId = conf.transactionId;
      const custId = conf.customerId;
      let updatedBal = conf.newBalance;

      setCustomers((prev) =>
        prev.map((c) => {
          if (c.id !== custId) return c;
          const updatedTxs = c.transactions.map((t) =>
            t.id === txId ? { ...t, amount: newAmount } : t
          );
          const recomputed = updatedTxs
            .slice()
            .reverse()
            .reduce((bal, t) => {
              return t.type === 'udhaar'
                ? bal + t.amount
                : Math.max(0, bal - t.amount);
            }, 0);
          updatedBal = recomputed;
          return {
            ...c,
            balance: recomputed,
            transactions: updatedTxs,
            lastUpdated: Date.now(),
          };
        })
      );

      const firstName = conf.customerName.split(' ')[0];
      const spoken = `${firstName}: amount ${newAmount} rupaye update kar diya.`;
      setConfirmation({
        ...conf,
        type: 'edit',
        amount: newAmount,
        newBalance: updatedBal,
        spokenReply: spoken,
        expiresAt: Date.now() + 10_000,
      });
      flashCustomerHighlight(custId);
      speak(spoken);
    },
    [flashCustomerHighlight, speak]
  );

  const resolveClarification = useCallback(
    (override: { customer?: Customer; newCustomerName?: string; amount?: number }) => {
      const clar = clarificationRef.current;
      if (!clar) return;

      const resolvedCustomer = override.customer ?? clar.partialMatchedCustomer;
      const resolvedNewName =
        override.newCustomerName ??
        (!resolvedCustomer ? clar.partialCustomerQuery : undefined);
      const resolvedAmount = override.amount ?? clar.partialAmount;

      const missing: ('customer' | 'amount')[] = [];
      if (!resolvedCustomer && !resolvedNewName) missing.push('customer');
      if (!resolvedAmount || resolvedAmount <= 0) missing.push('amount');

      if (missing.length > 0) {
        const promptMessage = missing.includes('customer')
          ? 'Kis ke naam par likhna hai?'
          : 'Kitne rupaye likhne hain?';
        setClarification({
          ...clar,
          missingFields: missing,
          partialMatchedCustomer: resolvedCustomer,
          partialCustomerQuery: resolvedNewName,
          partialAmount: resolvedAmount,
          promptMessage,
        });
        speak(promptMessage);
        return;
      }

      commitTransaction({
        customerId: resolvedCustomer?.id,
        newCustomerName: resolvedNewName,
        type: clar.intent === 'RECORD_PAYMENT' ? 'payment' : 'udhaar',
        amount: resolvedAmount!,
        items: clar.partialItems,
        paymentMethod: clar.partialPaymentMethod,
        rawTranscript: clar.rawTranscript,
      });
    },
    [commitTransaction, speak]
  );

  const processTranscript = useCallback(
    (transcript: string) => {
      const trimmed = transcript.trim();
      if (!trimmed) return;

      // If we are waiting for a missing field (e.g. customer name or amount), try resolving it first
      const activeClar = clarificationRef.current;
      if (activeClar) {
        const normalized = normalizeHinglishNumbers(normalizeScript(trimmed));
        const numMatch = normalized.match(/\b(\d+)\b/);
        const nameMatch = matchCustomerName(normalized, customersRef.current);

        if (
          activeClar.missingFields.includes('customer') &&
          (nameMatch.customer || (!numMatch && normalized.length >= 2))
        ) {
          resolveClarification({
            customer: nameMatch.customer,
            newCustomerName: nameMatch.customer
              ? undefined
              : trimmed.replace(/\b(bhai|ji|didi)\b/gi, '').trim(),
            amount: numMatch ? parseInt(numMatch[1], 10) : undefined,
          });
          return;
        }

        if (activeClar.missingFields.includes('amount') && numMatch) {
          resolveClarification({
            amount: parseInt(numMatch[1], 10),
          });
          return;
        }
      }

      const parsed = parseVoiceCommand(trimmed, customersRef.current);

      if (parsed.intent === 'SIMULATE_NOISE') {
        setNoiseWarning(true);
        setClarification(null);
        speak('Shoor zyada hai, please speak closer to the mic.');
        return;
      }

      if (parsed.intent === 'UNDO_LAST') {
        undoLast();
        return;
      }

      if (parsed.intent === 'EDIT_AMOUNT' && parsed.amount) {
        editConfirmationAmount(parsed.amount);
        return;
      }

      if (parsed.intent === 'SEND_REMINDERS') {
        setReminderSheetOpen(true);
        setNoiseWarning(false);
        speak('Udhaar waalon ki WhatsApp list khol di hai.');
        return;
      }

      if (parsed.intent === 'QUERY_BALANCE') {
        if (!parsed.matchedCustomer) {
          setClarification({
            rawTranscript: trimmed,
            intent: 'ADD_UDHAAR',
            missingFields: ['customer'],
            partialItems: [],
            promptMessage: 'Kis customer ka hisab dekhna hai?',
          });
          speak('Kis customer ka hisab dekhna hai?');
          return;
        }
        const c = parsed.matchedCustomer;
        const firstName = c.name.split(' ')[0];
        const spoken =
          c.balance > 0
            ? `${firstName} ka ${c.balance} rupaye baaki hai.`
            : `${firstName} ka hisab clear hai, zero baaki.`;
        setConfirmation({
          id: `conf-q-${Date.now()}`,
          customerId: c.id,
          customerName: c.name,
          type: 'query',
          amount: c.balance,
          items: [],
          newBalance: c.balance,
          rawTranscript: trimmed,
          spokenReply: spoken,
          expiresAt: Date.now() + 8000,
          canUndo: false,
        });
        setNoiseWarning(false);
        flashCustomerHighlight(c.id);
        speak(spoken);
        return;
      }

      // ADD_UDHAAR or RECORD_PAYMENT
      if (parsed.missingFields.length > 0) {
        const promptMessage = parsed.missingFields.includes('customer')
          ? 'Kis ke naam par likhna hai?'
          : 'Kitne rupaye likhne hain?';
        setClarification({
          rawTranscript: trimmed,
          intent: parsed.intent === 'RECORD_PAYMENT' ? 'RECORD_PAYMENT' : 'ADD_UDHAAR',
          missingFields: parsed.missingFields,
          partialMatchedCustomer: parsed.matchedCustomer,
          partialCustomerQuery: parsed.customerQuery,
          partialAmount: parsed.amount,
          partialItems: parsed.items,
          partialPaymentMethod: parsed.paymentMethod,
          promptMessage,
        });
        setNoiseWarning(false);
        speak(promptMessage);
        return;
      }

      commitTransaction({
        customerId: parsed.matchedCustomer?.id,
        newCustomerName: parsed.matchedCustomer ? undefined : parsed.customerQuery,
        type: parsed.intent === 'RECORD_PAYMENT' ? 'payment' : 'udhaar',
        amount: parsed.amount!,
        items: parsed.items,
        paymentMethod: parsed.paymentMethod,
        rawTranscript: trimmed,
      });
    },
    [commitTransaction, editConfirmationAmount, flashCustomerHighlight, resolveClarification, speak, undoLast]
  );

  const stopAudioMeter = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAudioLevels(Array.from({ length: 12 }, () => 0.18));
  }, []);

  const startAudioMeter = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(data);
        const bars = Array.from({ length: 12 }, (_, i) => {
          const val = data[i + 1] ?? 0;
          return Math.max(0.18, Math.min(1, val / 170));
        });
        setAudioLevels(bars);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // Fallback animated bars when getUserMedia isn't permitted
      const tickFallback = () => {
        setAudioLevels(
          Array.from({ length: 12 }, () => 0.25 + Math.random() * 0.65)
        );
        rafRef.current = requestAnimationFrame(tickFallback);
      };
      rafRef.current = requestAnimationFrame(tickFallback);
    }
  }, []);

  const stopListening = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore
    }
    setIsListening(false);
    setInterimTranscript('');
    stopAudioMeter();
  }, [stopAudioMeter]);

  const startListening = useCallback(() => {
    setNoiseWarning(false);
    if (!isSpeechSupported) {
      setNoiseWarning(true);
      return;
    }

    try {
      const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
      const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
      const rec = new SpeechRec();
      rec.lang = lang;
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      rec.onresult = (event: SpeechRecognitionEventLike) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res[0]?.transcript ?? '';
          if (res.isFinal) {
            finalText += text + ' ';
          } else {
            interim += text;
          }
        }
        setInterimTranscript(interim || finalText);
        if (finalText.trim()) {
          stopListening();
          processTranscript(finalText.trim());
        }
      };

      rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
        stopListening();
        if (event.error === 'no-speech' || event.error === 'audio-capture') {
          setNoiseWarning(true);
          speak('Shoor zyada hai, please speak closer to the mic.');
        }
      };

      rec.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
        stopAudioMeter();
      };

      recognitionRef.current = rec;
      setIsListening(true);
      startAudioMeter();
      rec.start();
    } catch {
      setIsListening(false);
      stopAudioMeter();
    }
  }, [isSpeechSupported, lang, processTranscript, speak, startAudioMeter, stopAudioMeter, stopListening]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  const markCustomerPaid = useCallback(
    (customerId: string, method: PaymentMethod = 'upi') => {
      const cust = customersRef.current.find((c) => c.id === customerId);
      if (!cust || cust.balance <= 0) return;
      commitTransaction({
        customerId: cust.id,
        type: 'payment',
        amount: cust.balance,
        items: [],
        paymentMethod: method,
        rawTranscript: `${cust.name.split(' ')[0]} ne ${cust.balance} ${method.toUpperCase()} kar diye`,
      });
    },
    [commitTransaction]
  );

  const resetDemo = useCallback(() => {
    setCustomers(SEED_CUSTOMERS);
    setConfirmation(null);
    setClarification(null);
    setNoiseWarning(false);
    setHighlightedCustomerId(null);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_CUSTOMERS));
  }, []);

  const totalUdhaarPending = useMemo(
    () => customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0),
    [customers]
  );

  const collectedToday = useMemo(() => {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const startMs = startOfDay.getTime();
    return customers.reduce((sum, c) => {
      const todayPayments = c.transactions
        .filter((t) => t.type === 'payment' && t.timestamp >= startMs)
        .reduce((s, t) => s + t.amount, 0);
      return sum + todayPayments;
    }, 0);
  }, [customers]);

  return {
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
  };
}
