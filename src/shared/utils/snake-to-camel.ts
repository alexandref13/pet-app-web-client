// "address.zip_code" -> "address.zipCode" (cada segmento do caminho)
export function snakeToCamelPath(path: string): string {
  return path
    .split('.')
    .map((segment) => segment.replace(/_([a-z0-9])/g, (_, char: string) => char.toUpperCase()))
    .join('.');
}
