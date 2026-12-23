// 214 → "$214", 192.6 → "$192.60"
export const money = (number) => "$" + (Number.isInteger(number) ? number : number.toFixed(2));
