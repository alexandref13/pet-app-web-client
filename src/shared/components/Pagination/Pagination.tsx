import { Button } from '@/shared/components/Button/Button';

import styles from './Pagination.module.css';

type PaginationProps = {
  // 1-based
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  // Carregando a outra página: os botões ignoram cliques
  isBusy?: boolean;
};

// aria-disabled (não disabled): o foco não se perde ao chegar numa ponta
export function Pagination({ page, totalPages, onPageChange, isBusy = false }: PaginationProps) {
  if (totalPages <= 1) return null;
  const isFirst = page <= 1;
  const isLast = page >= totalPages;

  return (
    <nav aria-label="Paginação" className={styles.pagination}>
      <Button
        label="Página anterior"
        variant="secondary"
        aria-disabled={isFirst || undefined}
        onClick={() => {
          if (!isFirst && !isBusy) onPageChange(page - 1);
        }}
      />
      <p className={styles.position}>
        Página {page} de {totalPages}
      </p>
      <Button
        label="Próxima página"
        variant="secondary"
        aria-disabled={isLast || undefined}
        onClick={() => {
          if (!isLast && !isBusy) onPageChange(page + 1);
        }}
      />
    </nav>
  );
}
