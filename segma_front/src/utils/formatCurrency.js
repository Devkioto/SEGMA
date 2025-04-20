export const formatCurrency = (value, currency = "USD") => {
    const symbols = {
      USD: "$",
      EUR: "€",
      MAD: "د.م",
    };
  
    const symbol = symbols[currency] || "$";
  
    return `${symbol}${value.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };
  