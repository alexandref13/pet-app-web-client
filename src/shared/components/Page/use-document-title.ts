import { useEffect } from 'react';

const APP_NAME = 'Pet App';

// Título da aba do navegador: "<página> · Pet App" (Page e o AuthCard das telas sem sessão)
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · ${APP_NAME}`;
  }, [title]);
}
