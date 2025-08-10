// src/main/window/WindowManager.ts
import { BrowserWindow, app } from 'electron';
import path from 'path';
import fs from 'fs';

export interface WindowConfig {
    width: number;
    height: number;
    minWidth?: number;
    minHeight?: number;
    webSecurity?: boolean;
}

export class WindowManager {
    private mainWindow: BrowserWindow | null = null;
    private readonly defaultConfig: WindowConfig = {
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        webSecurity: true
    };

    // @ts-ignore
    constructor(private config: WindowConfig = {}) {
        this.config = { ...this.defaultConfig, ...config };
    }

    public async createMainWindow(): Promise<BrowserWindow> {
        if (this.mainWindow) {
            return this.mainWindow;
        }

        console.log('Creando ventana principal...');

        // Calcular ruta correcta al preload script basado en la estructura de tu build
        const preloadPath = this.getPreloadPath();
        console.log('Ruta del preload script:', preloadPath);
        console.log('Preload script existe:', fs.existsSync(preloadPath));

        this.mainWindow = new BrowserWindow({
            width: this.config.width,
            height: this.config.height,
            minWidth: this.config.minWidth,
            minHeight: this.config.minHeight,
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                webSecurity: this.config.webSecurity,
                preload: preloadPath,
                // Añadir estas opciones para mejor seguridad
                sandbox: false, // Cambiar a true si no necesitas Node.js APIs en el preload
            },
            show: true // No mostrar hasta que esté lista
        });

        await this.loadApplication();
        this.setupWindowEvents();

        // Mostrar cuando esté lista para evitar flash blanco
        this.mainWindow.once('ready-to-show', () => {
            this.mainWindow?.show();
        });

        return this.mainWindow;
    }

    private getPreloadPath(): string {
        // En desarrollo, los archivos están en dist/
        // En producción, podrían estar en un lugar diferente
        const isDev = process.env.NODE_ENV === 'development';

        if (isDev) {
            // Para desarrollo: dist/preload/preload.js
            const devPreloadPath = path.join(process.cwd(), 'dist', 'preload', 'preload.js');
            if (fs.existsSync(devPreloadPath)) {
                return devPreloadPath;
            }
        }

        // Fallback: intentar diferentes rutas posibles
        const possiblePaths = [
            path.join(__dirname, '../preload/preload.js'),
            path.join(__dirname, '../../preload/preload.js'),
            path.join(__dirname, '../../../dist/preload/preload.js'),
            path.join(process.cwd(), 'dist/preload/preload.js'),
            path.join(app.getAppPath(), 'dist/preload/preload.js')
        ];

        for (const possiblePath of possiblePaths) {
            console.log('Verificando ruta preload:', possiblePath);
            if (fs.existsSync(possiblePath)) {
                return possiblePath;
            }
        }

        // Si no encontramos el archivo, usar la ruta de desarrollo como fallback
        const fallbackPath = path.join(process.cwd(), 'dist/preload/preload.js');
        console.warn('No se encontró el preload script, usando fallback:', fallbackPath);
        return fallbackPath;
    }

    private async loadApplication(): Promise<void> {
        if (!this.mainWindow) return;

        try {
            console.log('Cargando URL: https://app.copypoint.shop');

            // Agregar manejador para errores de carga
            this.mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
                console.error(`Error cargando página: ${errorCode} - ${errorDescription}`);
                this.loadErrorPage(errorDescription);
            });

            // Agregar timeout para la carga
            const loadPromise = this.mainWindow.loadURL('https://app.copypoint.shop');
            const timeoutPromise = new Promise((_, reject) => {
                setTimeout(() => reject(new Error('Timeout cargando la página')), 30000);
            });

            await Promise.race([loadPromise, timeoutPromise]);
            console.log('URL cargada correctamente');

            // Inyectar nuestro renderer después de cargar la página
            await this.injectRenderer();
        } catch (error) {
            console.error('Error loading application:', error);
            await this.loadErrorPage((error as Error).message);
        }
    }

    private async loadErrorPage(errorMessage: string): Promise<void> {
        if (!this.mainWindow) return;

        try {
            const errorHtml = `
                <!DOCTYPE html>
                <html lang="es">
                <head>
                    <title>Error de conexión</title>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline';">
                    <style>
                        body { 
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
                            text-align: center; 
                            padding: 40px; 
                            background: #f5f5f5;
                            margin: 0;
                        }
                        .container {
                            max-width: 500px;
                            margin: 0 auto;
                            background: white;
                            padding: 40px;
                            border-radius: 8px;
                            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                        }
                        h1 { 
                            color: #d32f2f; 
                            margin-bottom: 20px;
                        }
                        button { 
                            background: #2196f3; 
                            color: white; 
                            border: none; 
                            padding: 12px 24px; 
                            border-radius: 6px; 
                            cursor: pointer; 
                            font-size: 16px; 
                            margin-top: 20px;
                            transition: background 0.2s;
                        }
                        button:hover { 
                            background: #1976d2; 
                        }
                        .error { 
                            color: #757575; 
                            margin: 20px 0; 
                            padding: 15px; 
                            background: #f5f5f5; 
                            border-radius: 4px;
                            font-family: monospace;
                            font-size: 14px;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <h1>No se pudo conectar al servicio</h1>
                        <p>La aplicación no pudo conectarse a CopyPoint.</p>
                        <div class="error">${errorMessage}</div>
                        <button onclick="location.reload()">Reintentar</button>
                    </div>
                </body>
                </html>
            `;

            await this.mainWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(errorHtml)}`);
            console.log('Página de error cargada como fallback');
        } catch (error) {
            console.error('Error cargando página de error:', error);
        }
    }

    private async injectRenderer(): Promise<void> {
        if (!this.mainWindow) return;

        try {
            // Esperar a que la página esté completamente cargada
            if (this.mainWindow.webContents.isLoading()) {
                console.log('Esperando a que el DOM esté listo...');
                await new Promise<void>((resolve) => {
                    this.mainWindow!.webContents.once('dom-ready', () => {
                        console.log('DOM listo');
                        resolve();
                    });
                });
            } else {
                console.log('DOM ya está listo');
            }

            // Calcular la ruta correcta del renderer
            const rendererPath = this.getRendererPath();
            console.log('Ruta del renderer script:', rendererPath);
            console.log('Renderer script existe:', fs.existsSync(rendererPath));

            if (!fs.existsSync(rendererPath)) {
                console.warn('El archivo renderer no existe, saltando inyección');
                return;
            }

            // Leer el contenido del renderer y ejecutarlo directamente
            const rendererContent = fs.readFileSync(rendererPath, 'utf8');

            await this.mainWindow.webContents.executeJavaScript(`
                (function() {
                    try {
                        console.log('Ejecutando renderer...');
                        ${rendererContent}
                        console.log('Renderer ejecutado correctamente');
                        return 'Renderer ejecutado correctamente';
                    } catch (e) {
                        console.error('Error ejecutando renderer:', e);
                        return 'Error: ' + e.message;
                    }
                })();
            `);

            console.log('Renderer inyectado correctamente');
        } catch (error) {
            console.error('Error inyectando renderer:', error);
        }
    }

    private getRendererPath(): string {
        // Similar lógica al preload
        const isDev = process.env.NODE_ENV === 'development';

        if (isDev) {
            const devRendererPath = path.join(process.cwd(), 'dist', 'renderer', 'renderer.js');
            if (fs.existsSync(devRendererPath)) {
                return devRendererPath;
            }
        }

        const possiblePaths = [
            path.join(__dirname, '../renderer/renderer.js'),
            path.join(__dirname, '../../renderer/renderer.js'),
            path.join(__dirname, '../../../dist/renderer/renderer.js'),
            path.join(process.cwd(), 'dist/renderer/renderer.js'),
            path.join(app.getAppPath(), 'dist/renderer/renderer.js')
        ];

        for (const possiblePath of possiblePaths) {
            if (fs.existsSync(possiblePath)) {
                return possiblePath;
            }
        }

        return path.join(process.cwd(), 'dist/renderer/renderer.js');
    }

    private setupWindowEvents(): void {
        if (!this.mainWindow) return;

        this.mainWindow.on('closed', () => {
            this.mainWindow = null;
        });

        // Prevenir navegación a dominios externos
        this.mainWindow.webContents.on('will-navigate', (event, navigationUrl) => {
            const parsedUrl = new URL(navigationUrl);
            const allowedDomains = ['app.copypoint.shop', 'copypoint.shop'];

            if (!allowedDomains.includes(parsedUrl.hostname)) {
                console.log('Navegación bloqueada a:', navigationUrl);
                event.preventDefault();
            }
        });

        // Manejar nuevas ventanas
        this.mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            const parsedUrl = new URL(url);
            const allowedDomains = ['app.copypoint.shop', 'copypoint.shop'];

            if (!allowedDomains.includes(parsedUrl.hostname)) {
                console.log('Ventana nueva bloqueada:', url);
                return { action: 'deny' };
            }

            return { action: 'allow' };
        });
    }

    public getMainWindow(): BrowserWindow | null {
        return this.mainWindow;
    }

    public closeMainWindow(): void {
        if (this.mainWindow) {
            this.mainWindow.close();
        }
    }

    public isWindowOpen(): boolean {
        return this.mainWindow !== null && !this.mainWindow.isDestroyed();
    }
}