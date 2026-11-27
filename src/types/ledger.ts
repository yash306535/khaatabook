export type TransactionType = 'udhaar' | 'payment';

export type PaymentMethod = 'cash' | 'upi' | 'gpay' | 'phonepe' | 'paytm' | 'other';

export interface LedgerTransaction {
  id: string;
  customerId: string;
  type: TransactionType;
  amount: number;
  items: string[];
  paymentMethod?: PaymentMethod;
  rawTranscript: string;
  timestamp: number;
}

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  balance: number; // Positive = udhaar pending, 0 = settled
  lastUpdated: number;
  transactions: LedgerTransaction[];
}

export type VoiceIntent =
  | 'ADD_UDHAAR'
  | 'RECORD_PAYMENT'
  | 'QUERY_BALANCE'
  | 'SEND_REMINDERS'
  | 'UNDO_LAST'
  | 'EDIT_AMOUNT'
  | 'SIMULATE_NOISE'
  | 'UNKNOWN';

export interface ParsedVoiceCommand {
  intent: VoiceIntent;
  rawTranscript: string;
  customerQuery?: string;
  matchedCustomer?: Customer;
  isNewCustomer?: boolean;
  amount?: number;
  oldAmount?: number; // For EDIT_AMOUNT ("180 nahi 280 karo")
  items: string[];
  paymentMethod?: PaymentMethod;
  missingFields: ('customer' | 'amount')[];
  confidence: 'high' | 'medium' | 'low';
}

export interface ConfirmationState {
  id: string;
  transactionId?: string;
  customerId: string;
  customerName: string;
  type: TransactionType | 'query' | 'undo' | 'edit';
  amount?: number;
  items: string[];
  newBalance: number;
  rawTranscript: string;
  spokenReply: string;
  expiresAt: number; // Timestamp for 10s undo countdown
  canUndo: boolean;
}

export interface ClarificationState {
  rawTranscript: string;
  intent: 'ADD_UDHAAR' | 'RECORD_PAYMENT';
  missingFields: ('customer' | 'amount')[];
  partialCustomerQuery?: string;
  partialMatchedCustomer?: Customer;
  partialAmount?: number;
  partialItems: string[];
  partialPaymentMethod?: PaymentMethod;
  promptMessage: string;
}
