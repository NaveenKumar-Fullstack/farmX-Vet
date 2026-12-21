/** Dev-only logging. Never pass farm, farmer or clinical data to it. */
export const createLogger = (scope: string) => ({
  warn: (message: string, detail?: unknown) => {
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.warn(`[${scope}] ${message}`, detail ?? '');
    }
  },
});
