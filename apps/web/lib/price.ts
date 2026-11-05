/** A price as a number, from how the site writes it, such as `2 490 Kč`. */
export const numericPrice = (price: string) => Number(price.replace(/[^\d]/g, ''));
