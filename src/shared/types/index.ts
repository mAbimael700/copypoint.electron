export interface AppState {
    isOnline: boolean;
    lastUpdate: Date;
    userPreferences: UserPreferences;
}

export interface UserPreferences {
    theme: 'light' | 'dark' | 'system';
    language: string;
    notifications: boolean;
    autoUpdate: boolean;
}

// src/shared/constants/index.ts
export const APP_CONFIG = {
    APP_URL: 'https://app.copypoint.shop',
    APP_NAME: 'CopyPoint',
    MIN_WINDOW_WIDTH: 800,
    MIN_WINDOW_HEIGHT: 600,
    DEFAULT_WINDOW_WIDTH: 1200,
    DEFAULT_WINDOW_HEIGHT: 800
} as const;

export const EVENTS = {
    WINDOW_READY: 'window-ready',
    APP_STATE_CHANGED: 'app-state-changed',
    USER_PREFERENCES_CHANGED: 'user-preferences-changed'
} as const;