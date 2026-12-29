// 214 → "$214", 192.6 → "$192.60", 3468 → "$3,468"
export const money = (number) => "$" + number.toLocaleString("en-US",
  { minimumFractionDigits: Number.isInteger(number) ? 0 : 2, maximumFractionDigits: 2 });
