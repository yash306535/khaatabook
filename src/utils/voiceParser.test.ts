import test from 'node:test';
import assert from 'node:assert/strict';
import { parseVoiceCommand } from './voiceParser.ts';
import { SEED_CUSTOMERS } from './seedData.ts';

test('parses ADD_UDHAAR with items, amount, and fuzzy customer', () => {
  const res = parseVoiceCommand(
    'Rames bhai ke naam par 2 kilo aata aur 1 litre tel, 180 rupaye udhaar likh do',
    SEED_CUSTOMERS
  );
  assert.equal(res.intent, 'ADD_UDHAAR');
  assert.equal(res.matchedCustomer?.name, 'Ramesh Sharma');
  assert.equal(res.amount, 180);
  assert.deepEqual(res.items, ['2kg Aata', '1L Tel']);
  assert.equal(res.missingFields.length, 0);
});

test('parses Hinglish number words like dedh sau', () => {
  const res = parseVoiceCommand(
    'Sunita ko dedh sau rupaye ka doodh likho',
    SEED_CUSTOMERS
  );
  assert.equal(res.intent, 'ADD_UDHAAR');
  assert.equal(res.matchedCustomer?.name, 'Sunita Devi');
  assert.equal(res.amount, 150);
  assert.deepEqual(res.items, ['Doodh']);
  assert.equal(res.missingFields.length, 0);
});

test('parses RECORD_PAYMENT with GPay and Cash', () => {
  const r1 = parseVoiceCommand('Ramesh ne 500 rupaye GPay kar diye', SEED_CUSTOMERS);
  assert.equal(r1.intent, 'RECORD_PAYMENT');
  assert.equal(r1.matchedCustomer?.name, 'Ramesh Sharma');
  assert.equal(r1.amount, 500);
  assert.equal(r1.paymentMethod, 'gpay');

  const r2 = parseVoiceCommand('Suresh gave 300 cash', SEED_CUSTOMERS);
  assert.equal(r2.intent, 'RECORD_PAYMENT');
  assert.equal(r2.matchedCustomer?.name, 'Suresh Patel');
  assert.equal(r2.amount, 300);
  assert.equal(r2.paymentMethod, 'cash');
});

test('parses QUERY_BALANCE', () => {
  const r1 = parseVoiceCommand('Suresh ka kitna baaki hai?', SEED_CUSTOMERS);
  assert.equal(r1.intent, 'QUERY_BALANCE');
  assert.equal(r1.matchedCustomer?.name, 'Suresh Patel');

  const r2 = parseVoiceCommand('Imran balance check', SEED_CUSTOMERS);
  assert.equal(r2.intent, 'QUERY_BALANCE');
  assert.equal(r2.matchedCustomer?.name, 'Imran Khan');
});

test('parses SEND_REMINDERS, UNDO_LAST, and EDIT_AMOUNT', () => {
  const rem = parseVoiceCommand(
    'Sab udhaar waalon ko WhatsApp reminder bhej do',
    SEED_CUSTOMERS
  );
  assert.equal(rem.intent, 'SEND_REMINDERS');

  const undo = parseVoiceCommand('Galat hai, pichla entry hatao', SEED_CUSTOMERS);
  assert.equal(undo.intent, 'UNDO_LAST');

  const edit = parseVoiceCommand('180 nahi 280 karo', SEED_CUSTOMERS);
  assert.equal(edit.intent, 'EDIT_AMOUNT');
  assert.equal(edit.oldAmount, 180);
  assert.equal(edit.amount, 280);
});

test('detects missing customer and missing amount', () => {
  const res = parseVoiceCommand('2 kilo chawal likh do', SEED_CUSTOMERS);
  assert.equal(res.intent, 'ADD_UDHAAR');
  assert.deepEqual(res.items, ['2kg Chawal']);
  assert.ok(res.missingFields.includes('customer'));
  assert.ok(res.missingFields.includes('amount'));
});
