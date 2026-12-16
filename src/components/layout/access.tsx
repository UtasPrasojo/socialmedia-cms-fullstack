"use client";

import { createContext, useContext } from "react";

const AdminContext = createContext(false);
export function useIsAdmin() {
  return useContext(AdminContext);
}

export function AccessProvider({ value, children }: { value: boolean; children: React.ReactNode }) {
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}
