import Papa from 'papaparse';
import { TxnRow } from '../types';

const formatDate = (dateStr: string): string => {
  const d = new Date(dateStr);
  const pad = (n: number) => n.toString().padStart(2, '0');
  const month = pad(d.getMonth() + 1);
  const day = pad(d.getDate());
  const year = d.getFullYear();
  const hours = pad(d.getHours());
  const minutes = pad(d.getMinutes());
  const seconds = pad(d.getSeconds());
  return `${month}/${day}/${year} ${hours}:${minutes}:${seconds}`;
};

const formatNumber = (val: string | null): string => {
  if (!val) return '';
  const num = parseFloat(val);
  if (isNaN(num) || num === 0) return '';
  return Math.abs(num).toString();
};

export const formatAwakenCsv = (transactions: TxnRow[]): string => {
  const data = transactions.map((tx) => {
    // Rule: Fees only appear on sent rows
    const isSent = !!tx.sentQty && parseFloat(tx.sentQty) > 0;
    
    const feeQty = isSent ? formatNumber(tx.feeQty) : '';
    const feeCurrency = isSent ? (tx.feeCurrency || '') : '';

    return {
      'Date': formatDate(tx.date),
      'Received Quantity': formatNumber(tx.receivedQty),
      'Received Currency': tx.receivedCurrency || '',
      'Sent Quantity': formatNumber(tx.sentQty),
      'Sent Currency': tx.sentCurrency || '',
      'Fee Amount': feeQty,
      'Fee Currency': feeCurrency,
      'Transaction Hash': tx.txHash,
      'Notes': tx.notes || '',
      'Tag': tx.tag || ''
    };
  });

  return Papa.unparse(data, {
    quotes: false, // Awaken usually expects plain CSV, but quotes are safer. PapaParse default is usually fine.
    // If strict CSV needed: quotes: true or specific columns. 
    // Let's stick to default which quotes only when necessary.
  });
};
