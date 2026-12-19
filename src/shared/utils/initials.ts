// Primeiras letras das duas primeiras palavras do nome ("Mel Maria" → "MM"); "?" sem letra nenhuma (pets e conta)
export function nameInitials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? '')
    .join('');
  return letters ? letters.toLocaleUpperCase('pt-BR') : '?';
}
