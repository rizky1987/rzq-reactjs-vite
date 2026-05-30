'use client';

import { createContext, useContext } from 'react';

export type SessionData = {
  userId: string;
  email: string;
  role: string;
  branchId: string | null;
};

type SessionContextValue = {
  session: SessionData | null;
  loading: boolean;
};

export const SessionContext = createContext<SessionContextValue>({
  session: null,
  loading: true,
});

export function useSessionContext(): SessionContextValue {
  return useContext(SessionContext);
}
