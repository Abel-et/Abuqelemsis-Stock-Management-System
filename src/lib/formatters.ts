export function formatCurrency(amount: number | string, lang: 'am' | 'en' = 'am'): string {
  const num = typeof amount === 'number' ? amount : parseFloat(amount) || 0;
  const formatted = num.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return lang === 'am' ? `${formatted} ብር` : `${formatted} ETB`;
}

