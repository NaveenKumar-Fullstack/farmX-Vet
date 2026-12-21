/** Release switches. Video has no backend yet, so it is only on while the app runs on mock data. */
export const DATA_SOURCE: 'mock' | 'api' = 'mock';
export const IS_MOCK: boolean = DATA_SOURCE === 'mock';
export const FEATURES = {video: IS_MOCK};
