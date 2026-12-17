"use client";
import { useState } from "react";

export const PAGE_SIZES = [7, 12, 24, 48];

export function usePagination<T>(rows: T[], resetKey: string) {
  const [state, setState] = useState({ key: resetKey, page: 1, pageSize: PAGE_SIZES[0] });
  const pageCount = Math.max(1, Math.ceil(rows.length / state.pageSize));
  const page = state.key === resetKey ? Math.min(state.page, pageCount) : 1;
  if (state.key !== resetKey || state.page !== page) {
    setState({ ...state, key: resetKey, page });
  }
  const offset = (page - 1) * state.pageSize;
  return {
    page, pageCount, pageSize: state.pageSize, total: rows.length, offset,
    rows: rows.slice(offset, offset + state.pageSize),
    onPageChange: (next: number) => setState({ ...state, key: resetKey, page: Math.min(Math.max(1, next), pageCount) }),
    onPageSizeChange: (size: number) => setState({ key: resetKey, page: 1, pageSize: size }),
  };
}
