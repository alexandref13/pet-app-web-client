// Só o que um teste usa do Node (ler tokens.css do disco, porque o Vitest troca CSS por texto vazio).
// Declaração mínima em vez de @types/node: assim process/Buffer continuam fora do programa do app.
declare module 'node:fs' {
  export function readFileSync(path: string, encoding: 'utf8'): string;
  // Arquivo binário (os WAV dos avisos de agendamento)
  export function readFileSync(path: string): Uint8Array;
}
