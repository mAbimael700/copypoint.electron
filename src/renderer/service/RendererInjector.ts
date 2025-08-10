// src/renderer/services/RendererInjector.ts
export interface InjectionConfig {
    enableElectronBridge?: boolean;
    enableOfflineSupport?: boolean;
    enableKeyboardShortcuts?: boolean;
    customCSS?: string;
    customJS?: string;
}

export class RendererInjector {
    private config: Required<InjectionConfig>;

    constructor(config: InjectionConfig = {}) {
        // Set defaults and merge with provided config
        this.config = {
            enableElectronBridge: true,
            enableOfflineSupport: true,
            enableKeyboardShortcuts: true,
            customCSS: '',
            customJS: '',
            ...config
        };
    }

    public async inject(): Promise<void> {
        await this.waitForDocumentReady();

        if (this.config.enableElectronBridge) {
            this.injectElectronBridge();
        }

        if (this.config.enableOfflineSupport) {
            this.injectOfflineSupport();
        }

        if (this.config.enableKeyboardShortcuts) {
            this.injectKeyboardShortcuts();
        }

        if (this.config.customCSS) {
            this.injectCustomCSS(this.config.customCSS);
        }

        if (this.config.customJS) {
            this.injectCustomJS(this.config.customJS);
        }
    }

    private async waitForDocumentReady(): Promise<void> {
        return new Promise((resolve) => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                document.addEventListener('DOMContentLoaded', () => resolve());
            }
        });
    }

    private injectElectronBridge(): void {
        // Crear objeto global para comunicación con tu web app
        (window as any).electronBridge = {
            isElectron: true,
            platform: window.electronAPI?.platform,
            version: window.electronAPI?.version,

            // Métodos disponibles para tu web app
            showNotification: (title: string, body: string) => {
                if (window.electronAPI) {
                    window.electronAPI.showMessageBox(`${title}: ${body}`);
                }
            },

            openExternal: (url: string) => {
                if (window.electronAPI) {
                    window.electronAPI.openExternal(url);
                }
            },

            // Método para que tu web app sepa que está en Electron
            getEnvironment: () => ({
                isElectron: true,
                platform: window.electronAPI?.platform,
                version: window.electronAPI?.version
            })
        };

        console.log('Electron bridge inyectado correctamente');
    }

    private injectOfflineSupport(): void {
        const offlineCSS = `
      .offline-indicator {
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
      }
      
      body.offline .offline-indicator {
        display: block;
      }
      
      body:not(.offline) .offline-indicator {
        display: none;
      }
    `;

        this.injectCustomCSS(offlineCSS);

        // Crear indicador de offline
        const offlineIndicator = document.createElement('div');
        offlineIndicator.className = 'offline-indicator';
        offlineIndicator.textContent = 'Sin conexión a internet';
        document.body.appendChild(offlineIndicator);

        // Eventos de conectividad
        const updateOnlineStatus = () => {
            if (navigator.onLine) {
                document.body.classList.remove('offline');
            } else {
                document.body.classList.add('offline');
            }
        };

        window.addEventListener('online', updateOnlineStatus);
        window.addEventListener('offline', updateOnlineStatus);
        updateOnlineStatus(); // Estado inicial
    }

    private injectKeyboardShortcuts(): void {
        document.addEventListener('keydown', (event) => {
            // F5 o Ctrl+R para recargar
            if (event.key === 'F5' ||
                ((event.ctrlKey || event.metaKey) && event.key === 'r')) {
                event.preventDefault();
                window.location.reload();
            }

            // Ctrl+Shift+R para hard reload
            if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key === 'R') {
                event.preventDefault();
                window.location.reload();
            }

            // ESC para salir de pantalla completa
            if (event.key === 'Escape') {
                // Tu web app puede escuchar este evento
                document.dispatchEvent(new CustomEvent('electronEscape'));
            }
        });
    }

    private injectCustomCSS(css: string): void {
        const style = document.createElement('style');
        style.textContent = css;
        document.head.appendChild(style);
    }

    private injectCustomJS(js: string): void {
        const script = document.createElement('script');
        script.textContent = js;
        document.head.appendChild(script);
    }
}

// Exportar instancia por defecto
export const defaultInjector = new RendererInjector({
    enableElectronBridge: true,
    enableOfflineSupport: true,
    enableKeyboardShortcuts: true,
    customCSS: `
    /* Estilos personalizados para mejorar la experiencia en Electron */
    body {
      -webkit-user-select: text;
      -webkit-app-region: no-drag;
    }
    
    /* Mejorar el scrollbar en WebKit */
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
  `
});