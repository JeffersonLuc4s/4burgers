const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** 2400 -> "R$ 24,00" */
export const emReais = (centavos: number): string => reais.format(centavos / 100);
