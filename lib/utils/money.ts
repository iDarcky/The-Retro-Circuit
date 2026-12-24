/** US dollars as people write them: $1,300, $199.99. */
export const money = (n: number) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
