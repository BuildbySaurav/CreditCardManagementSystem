// Formatting and safe CSV export helpers

export function formatCurrency(amount, currency = 'USD') {
  const numeric = Number(amount ?? 0);
  const safeCurrency = currency === 'INR' ? 'INR' : 'USD';
  if (Number.isNaN(numeric)) return safeCurrency === 'INR' ? '₹0.00' : '$0.00';
  return new Intl.NumberFormat(safeCurrency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency',
    currency: safeCurrency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numeric);
}

export function formatPdfCurrency(amount, currency = 'INR') {
  const numeric = Number(amount ?? 0);
  const safeCurrency = currency === 'USD' ? 'USD' : 'INR';
  const formatted = new Intl.NumberFormat(safeCurrency === 'INR' ? 'en-IN' : 'en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(numeric) ? 0 : numeric);
  return `${safeCurrency} ${formatted}`;
}

export function getTransactionSenderInfo(txn) {
  if (!txn) return { name: '—', maskedAccount: '—' };
  if (txn.sender_name || txn.sender_masked_account) {
    return {
      name: txn.sender_name || txn.profiles?.full_name || 'Cardholder',
      maskedAccount: txn.sender_masked_account || txn.credit_cards?.masked_card_number || 'XXXX XXXX ----',
    };
  }
  return {
    name: txn.profiles?.full_name || 'Account Holder',
    maskedAccount: txn.credit_cards?.masked_card_number || txn.credit_cards?.card_reference || 'XXXX XXXX ----',
  };
}

export function getTransactionReceiverInfo(txn) {
  if (!txn) return { name: '—', maskedAccount: '—' };
  if (txn.receiver_name || txn.receiver_masked_account) {
    return {
      name: txn.receiver_name || txn.merchant_name || 'Recipient',
      maskedAccount: txn.receiver_masked_account || 'XXXX XXXX ----',
    };
  }
  return {
    name: txn.merchant_name || 'Merchant',
    maskedAccount: txn.merchant_category || 'Demo Merchant',
  };
}

export function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatExpiry(month, year, revealed = true) {
  if (!revealed) return '••/••••';
  const mm = String(month || '').padStart(2, '0');
  return `${mm}/${year}`;
}

export function formatCardDisplayNumber(card, revealed = false) {
  if (!card) return '•••• •••• •••• ••••';
  const lastFour = card.last_four || String(card.masked_card_number || '').slice(-4) || '0000';
  if (!revealed) {
    return `•••• •••• •••• ${lastFour}`;
  }
  return card.masked_card_number || `4532 •••• •••• ${lastFour}`;
}

export function calculateUtilization(creditLimit, outstandingBalance) {
  const limit = Number(creditLimit || 0);
  const balance = Number(outstandingBalance || 0);
  if (limit <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((balance / limit) * 1000) / 10));
}

export function escapeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  // Mitigate CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportToCsv(filename, columns, rows) {
  const headerLine = columns.map((col) => escapeCsvCell(col.label)).join(',');
  const dataLines = rows.map((row) =>
    columns
      .map((col) => {
        const val = typeof col.accessor === 'function' ? col.accessor(row) : row[col.key];
        return escapeCsvCell(val);
      })
      .join(',')
  );
  const csvContent = [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.setAttribute('download', filename);
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
