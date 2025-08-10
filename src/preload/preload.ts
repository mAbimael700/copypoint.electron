// src/preload/preload.ts
import { contextBridge, ipcRenderer } from 'electron';

// Define la API que estará disponible en el renderer
export interface ElectronAPI {
    platform: string;
    version: string;
    openExternal: (url: string) => Promise<void>;
    showMessageBox: (message: string) => Promise<void>;
    sendMessage: (channel: string, data?: any) => void;
    onMessage: (channel: string, callback: Function) => void;
    getVersion: () => NodeJS.ProcessVersions;
    getPlatform: () => string;
    isElectron: () => boolean;
    isDevelopment: () => boolean;
}

// Verificar que contextBridge esté disponible
if (typeof contextBridge !== 'undefined') {
    console.log('Preload script cargado correctamente');

    try {
        // Exponer APIs seguras al contexto del renderer
        contextBridge.exposeInMainWorld('electronAPI', {
            // Métodos para comunicación con el proceso principal
            sendMessage: (channel: string, data?: any) => {
                // Lista blanca de canales permitidos
                const validChannels = ['app-ready', 'window-close', 'app-minimize', 'app-maximize'];
                if (validChannels.includes(channel)) {
                    ipcRenderer.send(channel, data);
                }
            },

            // Métodos para recibir mensajes
            onMessage: (channel: string, callback: Function) => {
                const validChannels = ['app-message', 'window-state-changed'];
                if (validChannels.includes(channel)) {
                    ipcRenderer.on(channel, (event, ...args) => callback(...args));
                }
            },

            // Información del sistema
            getVersion: () => process.versions,
            getPlatform: () => process.platform,

            // Métodos utilitarios
            isElectron: () => true,
            isDevelopment: () => process.env.NODE_ENV === 'development'
        });

        console.log('APIs del preload expuestas correctamente');
    } catch (error) {
        console.error('Error exponiendo APIs del preload:', error);
    }
} else {
    console.error('contextBridge no está disponible - verificar configuración de seguridad');
}

// Manejar errores del preload
window.addEventListener('error', (event) => {
    console.error('Error en el preload:', event.error);
});

// Notificar que el preload está listo
window.addEventListener('DOMContentLoaded', () => {
    console.log('DOM cargado, preload listo');
});



declare global {
    interface Window {
        electronAPI: ElectronAPI;
    }
}