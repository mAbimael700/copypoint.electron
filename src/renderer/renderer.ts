// src/renderer/renderer.ts
import { ElectronAPI } from '@preload/preload';

// @ts-ignore
interface ElectronWindow extends Window {
    electronAPI?: ElectronAPI;
    electron?: any;
}

class RendererManager {
    private electronAPI: ElectronAPI | undefined;
    private isDevelopment: boolean | undefined;

    constructor() {
        // Verificar que la API de Electron esté disponible
        const win = window as ElectronWindow;
        if (!win.electronAPI) {
            console.warn('Electron API no está disponible - ejecutándose en navegador web');
            return;
        }

        this.electronAPI = win.electronAPI;
        this.isDevelopment = this.checkDevelopmentMode();

        console.log('Inicializando RendererManager...');
        this.initialize();
    }

    private checkDevelopmentMode(): boolean {
        // Verificar si estamos en modo desarrollo
        return window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1' ||
            window.location.protocol === 'file:';
    }

    private async initialize(): Promise<void> {
        // Esperar a que el documento esté completamente cargado
        await this.waitForDocumentReady();

        console.log('DOM listo, configurando funcionalidades...');

        this.setupEventListeners();
        this.injectElectronFeatures();
        this.createElectronBridge();

        // Dar tiempo a que la web app se cargue antes de mostrar info
        setTimeout(() => {
            this.showElectronInfo();
        }, 1000);

        console.log('RendererManager inicializado correctamente');
    }

    private waitForDocumentReady(): Promise<void> {
        return new Promise((resolve) => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                const onReady = () => {
                    document.removeEventListener('DOMContentLoaded', onReady);
                    window.removeEventListener('load', onReady);
                    resolve();
                };
                document.addEventListener('DOMContentLoaded', onReady);
                window.addEventListener('load', onReady);
            }
        });
    }

    private setupEventListeners(): void {
        // Manejar errores no capturados
        window.addEventListener('error', (event) => {
            console.error('Error en renderer:', event.error);
        });

        window.addEventListener('unhandledrejection', (event) => {
            console.error('Promise rechazado:', event.reason);
        });

        // Eventos de conectividad
        this.setupConnectivityEvents();

        // Manejar enlaces externos
        this.setupExternalLinks();

        // Atajos de teclado
        this.setupKeyboardShortcuts();
    }

    private setupConnectivityEvents(): void {
        const updateOnlineStatus = () => {
            const isOnline = navigator.onLine;
            document.body.classList.toggle('offline', !isOnline);

            console.log(`Estado de conexión: ${isOnline ? 'online' : 'offline'}`);

            // Crear/actualizar indicador visual
            this.updateOfflineIndicator(!isOnline);
        };

        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);

        // Estado inicial
        updateOnlineStatus();
    }

    private updateOfflineIndicator(isOffline: boolean): void {
        let indicator = document.getElementById('offline-indicator');

        if (isOffline && !indicator) {
            // Crear indicador
            indicator = document.createElement('div');
            indicator.id = 'offline-indicator';
            indicator.textContent = 'Sin conexión a internet';
            indicator.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                background: #ff4444;
                color: white;
                text-align: center;
                padding: 8px;
                z-index: 10000;
                font-size: 14px;
                transform: translateY(-100%);
                transition: transform 0.3s ease;
            `;
            document.body.appendChild(indicator);

            // Animación de entrada
            setTimeout(() => {
                indicator!.style.transform = 'translateY(0)';
            }, 10);

        } else if (!isOffline && indicator) {
            // Remover indicador con animación
            indicator.style.transform = 'translateY(-100%)';
            setTimeout(() => {
                indicator?.remove();
            }, 300);
        }
    }

    private setupExternalLinks(): void {
        document.addEventListener('click', (event) => {
            const target = event.target as HTMLElement;
            const link = target.closest('a[href]') as HTMLAnchorElement;

            if (link && link.href && this.isExternalLink(link.href)) {
                event.preventDefault();
                console.log('Abriendo enlace externo:', link.href);
                this.electronAPI?.openExternal(link.href);
            }
        });
    }

    private isExternalLink(href: string): boolean {
        try {
            const url = new URL(href);
            const currentHostname = window.location.hostname;

            // Considerar externo si es diferente dominio y no es un enlace local
            return url.hostname !== currentHostname &&
                !url.hostname.includes('localhost') &&
                !url.hostname.includes('127.0.0.1');
        } catch {
            return false;
        }
    }

    private setupKeyboardShortcuts(): void {
        document.addEventListener('keydown', (event) => {
            // Ctrl/Cmd + R para recargar
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'r' && !event.shiftKey) {
                event.preventDefault();
                console.log('Recargando aplicación...');
                window.location.reload();
                return;
            }

            // Ctrl/Cmd + Shift + R para hard reload
            if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'r') {
                event.preventDefault();
                console.log('Hard reload...');
                window.location.reload();
                return;
            }

            // F5 para recargar
            if (event.key === 'F5') {
                event.preventDefault();
                console.log('Recargando aplicación (F5)...');
                window.location.reload();
                return;
            }

            // ESC - disparar evento personalizado
            if (event.key === 'Escape') {
                document.dispatchEvent(new CustomEvent('electronEscape'));
            }

            // DevTools en desarrollo (Ctrl/Cmd + Shift + I)
            if (this.isDevelopment &&
                (event.ctrlKey || event.metaKey) &&
                event.shiftKey &&
                event.key.toLowerCase() === 'i') {
                event.preventDefault();
                console.log('DevTools shortcut detectado');
            }
        });
    }

    private injectElectronFeatures(): void {
        // Inyectar CSS para mejorar la experiencia
        const style = document.createElement('style');
        style.textContent = `
            /* Estilos para Electron */
            body {
                -webkit-user-select: text;
                -webkit-app-region: no-drag;
            }
            
            /* Scrollbar personalizado */
            ::-webkit-scrollbar {
                width: 8px;
            }
            
            ::-webkit-scrollbar-track {
                background: #f1f1f1;
            }
            
            ::-webkit-scrollbar-thumb {
                background: #888;
                border-radius: 4px;
            }
            
            ::-webkit-scrollbar-thumb:hover {
                background: #555;
            }
            
            /* Clase offline para el body */
            body.offline {
                filter: grayscale(0.3);
            }
        `;
        document.head.appendChild(style);
    }

    private createElectronBridge(): void {
        // Crear puente global para que la web app pueda usar
        const win = window as any;
        win.electronBridge = {
            isElectron: true,
            platform: this.electronAPI?.platform,
            version: this.electronAPI?.version,
            isDevelopment: this.isDevelopment,

            // Métodos disponibles
            showNotification: (title: string, body: string) => {
                this.electronAPI?.showMessageBox(`${title}: ${body}`);
            },

            showMessage: (message: string) => {
                this.electronAPI?.showMessageBox(message);
            },

            openExternal: (url: string) => {
                this.electronAPI?.openExternal(url);
            },

            getEnvironment: () => ({
                isElectron: true,
                platform: this.electronAPI?.platform,
                version: this.electronAPI?.version,
                isDevelopment: this.isDevelopment
            }),

            // Método para que la web app registre callbacks
            onElectronReady: (callback: (info: any) => void) => {
                callback({
                    platform: this.electronAPI?.platform,
                    version: this.electronAPI?.version,
                    isDevelopment: this.isDevelopment
                });
            }
        };

        // Disparar evento para notificar que Electron está listo
        const electronReadyEvent = new CustomEvent('electronReady', {
            detail: {
                platform: this.electronAPI?.platform,
                version: this.electronAPI?.version,
                isDevelopment: this.isDevelopment
            }
        });

        document.dispatchEvent(electronReadyEvent);
        console.log('Puente Electron creado y evento disparado');
    }

    private showElectronInfo(): void {
        if (!this.isDevelopment) return;

        const info = document.createElement('div');
        info.id = 'electron-info';
        info.style.cssText = `
            position: fixed;
            top: 10px;
            right: 10px;
            background: rgba(0, 0, 0, 0.8);
            color: white;
            padding: 8px 12px;
            border-radius: 6px;
            font-family: monospace;
            font-size: 11px;
            z-index: 10000;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.3s ease;
        `;

        info.innerHTML = `
            <div>Electron v${this.electronAPI?.version}</div>
            <div>Platform: ${this.electronAPI?.platform}</div>
            <div style="color: #4CAF50;">Dev Mode</div>
        `;

        document.body.appendChild(info);

        // Animación de entrada
        setTimeout(() => {
            info.style.opacity = '0.9';
        }, 10);

        // Ocultar después de 4 segundos
        setTimeout(() => {
            info.style.opacity = '0';
            setTimeout(() => {
                info.remove();
            }, 300);
        }, 4000);
    }
}

// Función para inicializar de forma segura
function initializeRenderer() {
    try {
        console.log('Iniciando Renderer...');
        new RendererManager();
    } catch (error) {
        console.error('Error al inicializar RendererManager:', error);

        // Intentar nuevamente después de un delay
        setTimeout(() => {
            console.log('Reintentando inicialización...');
            try {
                new RendererManager();
            } catch (retryError) {
                console.error('Fallo en segundo intento:', retryError);
            }
        }, 1000);
    }
}

// Inicializar cuando el script se carga
initializeRenderer();