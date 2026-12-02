/** Shape of the API the Electron preload exposes as window.nilDesktop (see electron/preload.cjs). */

export type TaxWorkbookApi = {
  /** Current bytes of NIL-Tax-Logic.xlsx in the user's data folder. */
  read: () => Promise<Uint8Array>;
  /** Opens the workbook in Excel. Resolves with an error message, or null on success. */
  open: () => Promise<string | null>;
  /** Calls back when the workbook is saved. Returns an unsubscribe function. */
  onChange: (callback: () => void) => () => void;
};

export type NilDesktopApi = {
  isDesktop: true;
  platform: string;
  windowControl: (action: "minimize" | "maximize" | "close") => void;
  taxWorkbook?: TaxWorkbookApi;
};

declare global {
  interface Window {
    nilDesktop?: NilDesktopApi;
  }
}

/** The desktop API when running inside the NIL desktop window, otherwise null. */
export function getDesktopApi(): NilDesktopApi | null {
  if (typeof window === "undefined") return null;
  return window.nilDesktop?.isDesktop ? window.nilDesktop : null;
}
