"use client";

import { createContext } from "react";

/** ID des angemeldeten Nutzers; undefined = wird geprüft, null = abgemeldet. */
export const AuthContext = createContext<string | null | undefined>(undefined);
