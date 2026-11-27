import type { Customer } from '../types/ledger.ts';

const now = Date.now();
const min = 60 * 1000;
const hr = 60 * min;

export const SEED_CUSTOMERS: Customer[] = [
  {
    id: 'cust-ramesh',
    name: 'Ramesh Sharma',
    phone: '9876543210',
    balance: 460,
    lastUpdated: now - 35 * min,
    transactions: [
      {
        id: 'tx-r1',
        customerId: 'cust-ramesh',
        type: 'udhaar',
        amount: 280,
        items: ['5kg Aata', '1kg Dal'],
        rawTranscript: 'Ramesh bhai ke naam 5 kilo aata aur 1 kilo dal 280 udhaar',
        timestamp: now - 18 * hr,
      },
      {
        id: 'tx-r2',
        customerId: 'cust-ramesh',
        type: 'udhaar',
        amount: 180,
        items: ['2L Doodh', '1 Bread'],
        rawTranscript: 'Ramesh ko 2 litre doodh aur bread 180 rupaye likh do',
        timestamp: now - 35 * min,
      },
    ],
  },
  {
    id: 'cust-sunita',
    name: 'Sunita Devi',
    phone: '9820112233',
    balance: 150,
    lastUpdated: now - 2 * hr,
    transactions: [
      {
        id: 'tx-s1',
        customerId: 'cust-sunita',
        type: 'udhaar',
        amount: 450,
        items: ['1L Mustard Oil', '2kg Chawal'],
        rawTranscript: 'Sunita ji 1 litre tel aur 2 kilo chawal 450 udhaar',
        timestamp: now - 26 * hr,
      },
      {
        id: 'tx-s2',
        customerId: 'cust-sunita',
        type: 'payment',
        amount: 300,
        items: [],
        paymentMethod: 'upi',
        rawTranscript: 'Sunita ne 300 rupaye UPI kar diye',
        timestamp: now - 2 * hr,
      },
    ],
  },
  {
    id: 'cust-suresh',
    name: 'Suresh Patel',
    phone: '9811223344',
    balance: 840,
    lastUpdated: now - 4 * hr,
    transactions: [
      {
        id: 'tx-su1',
        customerId: 'cust-suresh',
        type: 'udhaar',
        amount: 840,
        items: ['10kg Rice', '2kg Sugar', 'Chai Patti'],
        rawTranscript: 'Suresh Patel 10 kilo chawal 2 kilo cheeni chai patti 840 likho',
        timestamp: now - 4 * hr,
      },
    ],
  },
  {
    id: 'cust-imran',
    name: 'Imran Khan',
    phone: '9898776655',
    balance: 0,
    lastUpdated: now - 1 * hr,
    transactions: [
      {
        id: 'tx-i1',
        customerId: 'cust-imran',
        type: 'udhaar',
        amount: 650,
        items: ['5kg Aata', '1L Refined Oil', 'Namak'],
        rawTranscript: 'Imran bhai 5 kilo aata tel namak 650 udhaar',
        timestamp: now - 20 * hr,
      },
      {
        id: 'tx-i2',
        customerId: 'cust-imran',
        type: 'payment',
        amount: 650,
        items: [],
        paymentMethod: 'gpay',
        rawTranscript: 'Imran ne 650 GPay kar diye',
        timestamp: now - 1 * hr,
      },
    ],
  },
  {
    id: 'cust-priya',
    name: 'Priya Nair',
    phone: '9765432109',
    balance: 320,
    lastUpdated: now - 5 * hr,
    transactions: [
      {
        id: 'tx-p1',
        customerId: 'cust-priya',
        type: 'udhaar',
        amount: 320,
        items: ['2pkt Coffee', '1kg Besan', 'Paneer'],
        rawTranscript: 'Priya ji 2 packet coffee 1 kilo besan paneer 320 likh do',
        timestamp: now - 5 * hr,
      },
    ],
  },
];
