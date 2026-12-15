export type Par = { i: number; j: number; de: number };
export const LIMITE_ATENCAO = 10;

// Usa os valores completos, antes do arredondamento exibido na interface.
export function paresComAtencao(matriz: number[][]): Par[] {
  const pares: Par[] = [];
  for (let i = 1; i < matriz.length; i++) {
    for (let j = 0; j < i; j++) {
      const de = matriz[i][j];
      if (de < LIMITE_ATENCAO) pares.push({ i, j, de });
    }
  }
  return pares.sort((a, b) => a.de - b.de);
}
