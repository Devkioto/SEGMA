export const formatCurrency = (value, currency = "USD") => {
  const symbols = {
    USD: "$",
    EUR: "€",
    MAD: "د.م",
  };

  const symbol = symbols[currency] || "$";

  return `${symbol} ${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const calculateTotal = (items) =>
  items.reduce((acc, item) => acc + item.price * item.quantity, 0);
