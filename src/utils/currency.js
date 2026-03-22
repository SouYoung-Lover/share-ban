// Hardcoded exchange rate: 1 USD = 4,100 KHR (Cambodian Riel)
export const USD_TO_RIEL = 4100;

/**
 * Format a USD price into the selected display currency.
 * @param {number} usdAmount - Price in USD
 * @param {string} currency  - 'USD' or 'RIEL'
 * @returns {string}         - e.g. "$5.00" or "៛20,500"
 */
export function formatPrice(usdAmount, currency = 'USD') {
  const amount = parseFloat(usdAmount) || 0;
  if (currency === 'RIEL') {
    const riel = Math.round(amount * USD_TO_RIEL);
    return `៛${riel.toLocaleString('en-US')}`;
  }
  return `$${amount.toFixed(2)}`;
}
