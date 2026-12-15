"use client";

import { Fragment, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Search,
} from "lucide-react";

export interface DataTableColumn<T> {
  /** Unique id for this column. Used for sorting and CSV headers. */
  id: string;
  header: string;
  /** Plain value for search, sort and CSV. Skip it for an action-only column. */
  value?: (row: T) => string | number | null | undefined;
  /** Custom cell output. Defaults to the plain value. */
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  searchable?: boolean;
  csv?: boolean;
  className?: string;
  headerClassName?: string;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId: (row: T, index: number) => string;
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
  searchPlaceholder?: string;
  /** Use this text for search instead of the column values. */
  searchText?: (row: T) => string;
  initialPageSize?: number;
  pageSizeOptions?: number[];
  exportFileName?: string;
  /** Extra filter controls shown next to the search box. */
  toolbar?: ReactNode;
  expandedRowId?: string | null;
  renderExpandedRow?: (row: T) => ReactNode;
}

type SortDirection = "asc" | "desc";

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function downloadCsv(fileName: string, header: string[], lines: string[][]) {
  const content = [
    header.map(csvCell),
    ...lines.map((line) => line.map(csvCell)),
  ]
    .map((line) => line.join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + content], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName.endsWith(".csv") ? fileName : `${fileName}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  error = null,
  emptyMessage = "No results found.",
  searchPlaceholder = "Search...",
  searchText,
  initialPageSize = 10,
  pageSizeOptions = [10, 20, 50],
  exportFileName = "export.csv",
  toolbar,
  expandedRowId = null,
  renderExpandedRow,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [sortId, setSortId] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(initialPageSize);

  useEffect(() => {
    setPage(1);
  }, [search, pageSize, sortId, sortDir]);

  const searchableColumns = useMemo(
    () => columns.filter((c) => c.searchable !== false && c.value),
    [columns],
  );

  const csvColumns = useMemo(
    () => columns.filter((c) => c.csv !== false && c.value),
    [columns],
  );

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((row) => {
      const text =
        searchText?.(row) ??
        searchableColumns.map((c) => String(c.value?.(row) ?? "")).join(" ");
      return text.toLowerCase().includes(query);
    });
  }, [rows, search, searchText, searchableColumns]);

  const sortedRows = useMemo(() => {
    if (!sortId) return filteredRows;
    const column = columns.find((c) => c.id === sortId);
    if (!column?.value) return filteredRows;

    const factor = sortDir === "asc" ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const av = column.value?.(a);
      const bv = column.value?.(b);
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * factor;
      }
      return (
        String(av ?? "").localeCompare(String(bv ?? ""), undefined, {
          numeric: true,
          sensitivity: "base",
        }) * factor
      );
    });
  }, [filteredRows, columns, sortId, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);

  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);
  const startIndex = (currentPage - 1) * pageSize;
  const pageRows = sortedRows.slice(startIndex, startIndex + pageSize);
  const endIndex = Math.min(startIndex + pageSize, sortedRows.length);

  const toggleSort = (column: DataTableColumn<T>) => {
    if (column.sortable === false || !column.value) return;
    if (sortId === column.id) {
      setSortDir((dir) => (dir === "asc" ? "desc" : "asc"));
    } else {
      setSortId(column.id);
      setSortDir("asc");
    }
  };

  const handleExport = () => {
    if (csvColumns.length === 0 || sortedRows.length === 0) return;
    const header = csvColumns.map((c) => c.header);
    const lines = sortedRows.map((row) =>
      csvColumns.map((c) => String(c.value?.(row) ?? "")),
    );
    downloadCsv(exportFileName, header, lines);
  };

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md">
      <div className="flex flex-col gap-3 border-b border-white/10 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="absolute top-1/2 left-3 -translate-y-1/2 text-gray-500"
            size={16}
          />
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-white/10 bg-white/5 py-2.5 pr-4 pl-10 text-sm text-white placeholder-gray-500 transition-all outline-none focus:border-blue-500/40"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {toolbar}
          <button
            type="button"
            onClick={handleExport}
            disabled={sortedRows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white/70 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Download size={14} />
            Export CSV
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
        </div>
      ) : error ? (
        <div className="px-4 py-10 text-center text-sm text-red-400">
          {error}
        </div>
      ) : sortedRows.length === 0 ? (
        <div className="px-4 py-16 text-center text-sm text-gray-500">
          {emptyMessage}
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead className="border-b border-white/10 bg-white/5">
                <tr>
                  {columns.map((column) => {
                    const canSort =
                      column.sortable !== false && Boolean(column.value);
                    const isSorted = sortId === column.id;
                    return (
                      <th
                        key={column.id}
                        scope="col"
                        className={`px-4 py-3 text-xs font-bold tracking-widest whitespace-nowrap text-gray-500 uppercase ${column.headerClassName ?? ""}`}
                      >
                        {canSort ? (
                          <button
                            type="button"
                            onClick={() => toggleSort(column)}
                            className="inline-flex items-center gap-1.5 transition-colors hover:text-white"
                          >
                            {column.header}
                            {isSorted ? (
                              sortDir === "asc" ? (
                                <ArrowUp size={13} />
                              ) : (
                                <ArrowDown size={13} />
                              )
                            ) : (
                              <ArrowUpDown size={13} />
                            )}
                          </button>
                        ) : (
                          column.header
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {pageRows.map((row, index) => {
                  const rowId = getRowId(row, startIndex + index);
                  const expanded =
                    expandedRowId === rowId && Boolean(renderExpandedRow);
                  return (
                    <Fragment key={rowId}>
                      <tr className="transition-colors hover:bg-white/[0.03]">
                        {columns.map((column) => (
                          <td
                            key={column.id}
                            className={`px-4 py-4 align-middle ${column.className ?? ""}`}
                          >
                            {column.render
                              ? column.render(row)
                              : String(column.value?.(row) ?? "—")}
                          </td>
                        ))}
                      </tr>
                      {expanded && renderExpandedRow && (
                        <tr className="bg-white/[0.02]">
                          <td
                            colSpan={columns.length}
                            className="px-4 py-4 sm:px-6"
                          >
                            {renderExpandedRow(row)}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 text-xs text-gray-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Showing {sortedRows.length === 0 ? 0 : startIndex + 1}–{endIndex}{" "}
              of {sortedRows.length}
              {sortedRows.length !== rows.length
                ? ` (${rows.length} total)`
                : ""}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2">
                <span>Rows per page</span>
                <select
                  value={pageSize}
                  onChange={(e) => setPageSize(Number(e.target.value))}
                  className="rounded-lg border border-white/10 bg-[#0f172a] px-2 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                >
                  {pageSizeOptions.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  aria-label="Previous page"
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:bg-white/10 disabled:opacity-30"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="min-w-[70px] text-center">
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  aria-label="Next page"
                  className="rounded-lg border border-white/10 bg-white/5 p-2 text-gray-400 transition-colors hover:bg-white/10 disabled:opacity-30"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
