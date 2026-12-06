import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
} from 'lucide-react';
import { TableSkeleton } from './Skeleton';
import { Button } from './Button';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  sortValue?: (row: T) => string | number;
  width?: string;
  className?: string;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  /** Built-in search input */
  searchable?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchFilter?: (row: T, query: string) => boolean;
  /** Optional toolbar slot (e.g. status filter tabs, bulk actions) */
  toolbarLeft?: React.ReactNode;
  toolbarRight?: React.ReactNode;
  /** Pagination */
  pageSize?: number;
  /** Row selection */
  selectable?: boolean;
  selectedKeys?: Set<string>;
  onSelectionChange?: (keys: Set<string>) => void;
  /** Empty state */
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ReactNode;
  emptyAction?: React.ReactNode;
  className?: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  onRowClick,
  searchable = false,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  searchFilter,
  toolbarLeft,
  toolbarRight,
  pageSize = 10,
  selectable = false,
  selectedKeys,
  onSelectionChange,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching the current view.',
  emptyIcon,
  emptyAction,
  className = '',
}: DataTableProps<T>) {
  const [internalSearch, setInternalSearch] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const activeSearch = searchValue !== undefined ? searchValue : internalSearch;

  const handleSearch = (val: string) => {
    setPage(1);
    if (onSearchChange) onSearchChange(val);
    else setInternalSearch(val);
  };

  const filtered = useMemo(() => {
    const safeData = Array.isArray(data) ? data : [];
    const q = activeSearch.trim().toLowerCase();
    if (!q || !searchFilter) return safeData;
    return safeData.filter((row) => searchFilter(row, q));
  }, [data, activeSearch, searchFilter]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col?.sortValue) return filtered;
    const getVal = col.sortValue;
    return [...filtered].sort((a, b) => {
      const av = getVal(a);
      const bv = getVal(b);
      if (av === bv) return 0;
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv), undefined, { numeric: true });
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    if (pageSize <= 0) return sorted;
    const start = (currentPage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, currentPage, pageSize]);

  const toggleSort = (col: DataTableColumn<T>) => {
    if (!col.sortable || !col.sortValue) return;
    if (sortKey === col.key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortDir('asc');
    }
  };

  const allOnPageSelected =
    selectable &&
    paged.length > 0 &&
    paged.every((r) => selectedKeys?.has(rowKey(r)));

  const toggleAllOnPage = () => {
    if (!onSelectionChange || !selectedKeys) return;
    const next = new Set(selectedKeys);
    if (allOnPageSelected) {
      paged.forEach((r) => next.delete(rowKey(r)));
    } else {
      paged.forEach((r) => next.add(rowKey(r)));
    }
    onSelectionChange(next);
  };

  const toggleRow = (id: string) => {
    if (!onSelectionChange || !selectedKeys) return;
    const next = new Set(selectedKeys);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    onSelectionChange(next);
  };

  const showToolbar = Boolean(toolbarLeft || toolbarRight || searchable);

  return (
    <div
      className={`bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] rounded-[8px] overflow-hidden ${className}`}
      style={{ boxShadow: 'var(--nc-shadow-panel)' }}
    >
      {showToolbar && (
        <div className="px-4 py-3 border-b border-[var(--nc-border-subtle)] flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[var(--nc-bg-secondary)]">
          <div className="flex flex-wrap items-center gap-2 min-w-0">{toolbarLeft}</div>
          <div className="flex flex-wrap items-center gap-2">
            {searchable && (
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-3.5 h-3.5 text-[var(--nc-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={activeSearch}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full h-[34px] pl-8 pr-3 rounded-[6px] bg-[var(--nc-bg-surface)] border border-[var(--nc-border)] text-[13px] text-[var(--nc-text-primary)] placeholder:text-[var(--nc-text-muted)] focus:outline-none focus:border-[var(--nc-primary)]"
                />
              </div>
            )}
            {toolbarRight}
          </div>
        </div>
      )}

      {loading && data.length === 0 ? (
        <TableSkeleton rows={5} cols={columns.length + (selectable ? 1 : 0)} />
      ) : error ? (
        <div className="p-10 text-center space-y-3" role="alert">
          <AlertTriangle className="w-7 h-7 text-[var(--nc-danger)] mx-auto" />
          <div className="text-[14px] font-semibold text-[var(--nc-text-primary)]">
            Unable to load data
          </div>
          <p className="text-[13px] text-[var(--nc-text-secondary)] max-w-md mx-auto">{error}</p>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry} leftIcon={<RefreshCw className="w-3.5 h-3.5" />}>
              Retry
            </Button>
          )}
        </div>
      ) : sorted.length === 0 ? (
        <div className="p-10 text-center space-y-2.5">
          {emptyIcon && <div className="flex justify-center text-[var(--nc-text-muted)]">{emptyIcon}</div>}
          <h3 className="text-[14px] font-semibold text-[var(--nc-text-primary)]">{emptyTitle}</h3>
          <p className="text-[13px] text-[var(--nc-text-secondary)] max-w-md mx-auto">
            {emptyDescription}
          </p>
          {emptyAction && <div className="pt-2">{emptyAction}</div>}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--nc-border)] bg-[var(--nc-bg-secondary)]">
                  {selectable && (
                    <th className="w-10 py-2.5 px-4">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleAllOnPage}
                        aria-label="Select all rows on current page"
                        className="rounded border-[var(--nc-border)] accent-[var(--nc-primary)] cursor-pointer"
                      />
                    </th>
                  )}
                  {columns.map((col) => {
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                    const isSorted = sortKey === col.key;
                    return (
                      <th
                        key={col.key}
                        style={col.width ? { width: col.width } : undefined}
                        className={`py-2.5 px-4 text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--nc-text-muted)] whitespace-nowrap ${alignClass} ${col.className || ''}`}
                      >
                        {col.sortable && col.sortValue ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(col)}
                            className={`inline-flex items-center gap-1 hover:text-[var(--nc-text-primary)] transition-colors cursor-pointer ${
                              col.align === 'right' ? 'flex-row-reverse' : ''
                            }`}
                          >
                            <span>{col.header}</span>
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="w-3 h-3 text-[var(--nc-primary)]" />
                              ) : (
                                <ArrowDown className="w-3 h-3 text-[var(--nc-primary)]" />
                              )
                            ) : (
                              <ArrowUpDown className="w-3 h-3 opacity-50" />
                            )}
                          </button>
                        ) : (
                          col.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nc-border-subtle)] text-[13px]">
                {paged.map((row) => {
                  const id = rowKey(row);
                  const selected = selectable && selectedKeys?.has(id);
                  return (
                    <tr
                      key={id}
                      onClick={onRowClick ? () => onRowClick(row) : undefined}
                      className={`transition-colors ${
                        selected
                          ? 'bg-[var(--nc-selection-bg)]/40'
                          : onRowClick
                            ? 'hover:bg-[var(--nc-bg-hover)] cursor-pointer'
                            : 'hover:bg-[var(--nc-bg-secondary)]/60'
                      }`}
                    >
                      {selectable && (
                        <td
                          className="w-10 py-3 px-4"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(selected)}
                            onChange={() => toggleRow(id)}
                            aria-label={`Select row ${id}`}
                            className="rounded border-[var(--nc-border)] accent-[var(--nc-primary)] cursor-pointer"
                          />
                        </td>
                      )}
                      {columns.map((col) => {
                        const alignClass =
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                              ? 'text-center'
                              : 'text-left';
                        return (
                          <td
                            key={col.key}
                            className={`py-3 px-4 text-[var(--nc-text-primary)] align-middle ${alignClass} ${col.className || ''}`}
                          >
                            {col.render(row)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pageSize > 0 && sorted.length > pageSize && (
            <div className="px-4 py-2.5 border-t border-[var(--nc-border-subtle)] bg-[var(--nc-bg-secondary)] flex items-center justify-between text-[12px] text-[var(--nc-text-muted)] nc-tabular">
              <span>
                Showing {(currentPage - 1) * pageSize + 1}–
                {Math.min(currentPage * pageSize, sorted.length)} of {sorted.length}
              </span>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="xs"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </Button>
                <span className="px-2 font-mono text-[12px] text-[var(--nc-text-secondary)]">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="xs"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
