// O foco se perdeu (o elemento focado saiu da tela): nada focado, o <body> ou o próprio <main>
export function isFocusLost(): boolean {
  const active = document.activeElement;
  return active === null || active === document.body || active.tagName === 'MAIN';
}
