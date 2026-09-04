// Round to 2 decimal places safely
const round2 = (num) => {
  return Math.round((Number(num || 0) + Number.EPSILON) * 100) / 100;
};

// Format amount to Indian Rupee representation (e.g. ₹1,25,000.00)
const formatINR = (amount, includeSymbol = true) => {
  const rounded = round2(amount);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rounded);

  return includeSymbol ? `₹${formatted}` : formatted;
};

module.exports = {
  round2,
  formatINR,
};
