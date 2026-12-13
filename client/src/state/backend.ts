import { useEffect, useState } from "react";
import { getBackendMode, onBackendMode, type BackendMode } from "../api";

/** "server" when the Express API answered its health check, otherwise "local" (demo data in this browser). */
export function useBackendMode(): BackendMode {
  const [mode, setMode] = useState<BackendMode>(getBackendMode());
  useEffect(() => onBackendMode(setMode), []);
  return mode;
}
