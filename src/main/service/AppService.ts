// src/main/services/AppService.ts
import { app, Menu, shell, BrowserWindow, ipcMain, dialog } from 'electron';
import { WindowManager, WindowConfig } from '@window/WindowManager';

export interface AppConfig {
    windowConfig?: WindowConfig;
    enableDevTools?: boolean;
    enableMenu?: boolean;
}

export class AppService {
    private windowManager: WindowManager;
    private isInitialized = false;

    constructor(private config: AppConfig = {}) {
        this.windowManager = new WindowManager(config.windowConfig);
    }

    public async initialize(): Promise<void> {
        if (this.isInitialized) {
            console.log('AppService ya está inicializado');
            return;
        }

        console.log('Inicializando AppService...');
        try {
            console.log('Esperando a que la app esté lista...');
            await this.waitForAppReady();
            console.log('App lista, configurando eventos...');

            this.setupAppEvents();
            this.setupIpcHandlers();

            if (this.config.enableMenu !== false) {
                console.log('Creando menú de aplicación...');
                this.createApplicationMenu();
            }

            this.isInitialized = true;
            console.log('AppService inicializado correctamente');
        } catch (error) {
            console.error('Error durante la inicialización de AppService:', error);
            // @ts-ignore
            throw new Error(`Fallo en la inicialización: ${error.message}`);
        }
    }

    private setupIpcHandlers(): void {
        // Handler para abrir enlaces externos
        ipcMain.handle('open-external', async (event, url: string) => {
            try {
                await shell.openExternal(url);
            } catch (error) {
                console.error('Error opening external URL:', error);
            }
        });

        // Handler para mostrar mensajes
        ipcMain.handle('show-message-box', async (event, message: string) => {
            const mainWindow = this.windowManager.getMainWindow();
            if (mainWindow) {
                const result = await dialog.showMessageBox(mainWindow, {
                    type: 'info',
                    title: 'CopyPoint',
                    message: message,
                    buttons: ['OK']
                });
                return result.response;
            }
        });
    }

    public async createMainWindow(): Promise<BrowserWindow> {
        if (!this.isInitialized) {
            await this.initialize();
        }

        return this.windowManager.createMainWindow();
    }

    private async waitForAppReady(): Promise<void> {
        if (app.isReady()) return;

        return new Promise((resolve) => {
            app.whenReady().then(resolve);
        });
    }

    private setupAppEvents(): void {
        app.on('window-all-closed', () => {
            if (process.platform !== 'darwin') {
                app.quit();
            }
        });

        app.on('activate', async () => {
            if (!this.windowManager.isWindowOpen()) {
                await this.createMainWindow();
            }
        });

        // Prevenir múltiples instancias
        const gotTheLock = app.requestSingleInstanceLock();

        if (!gotTheLock) {
            app.quit();
        } else {
            app.on('second-instance', () => {
                const mainWindow = this.windowManager.getMainWindow();
                if (mainWindow) {
                    if (mainWindow.isMinimized()) mainWindow.restore();
                    mainWindow.focus();
                }
            });
        }
    }

    private createApplicationMenu(): void {
        const template: Electron.MenuItemConstructorOptions[] = [
            {
                label: 'Archivo',
                submenu: [
                    {
                        label: 'Recargar',
                        accelerator: 'CmdOrCtrl+R',
                        click: () => {
                            const mainWindow = this.windowManager.getMainWindow();
                            mainWindow?.reload();
                        }
                    },
                    {
                        label: 'Cerrar',
                        accelerator: process.platform === 'darwin' ? 'Cmd+W' : 'Ctrl+W',
                        click: () => {
                            this.windowManager.closeMainWindow();
                        }
                    },
                    { type: 'separator' },
                    {
                        label: 'Salir',
                        accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
                        click: () => {
                            app.quit();
                        }
                    }
                ]
            },
            {
                label: 'Ver',
                submenu: [
                    {
                        label: 'Pantalla completa',
                        accelerator: 'F11',
                        click: () => {
                            const mainWindow = this.windowManager.getMainWindow();
                            if (mainWindow) {
                                mainWindow.setFullScreen(!mainWindow.isFullScreen());
                            }
                        }
                    }
                ]
            }
        ];

        // Agregar herramientas de desarrollo en modo dev
        if (this.config.enableDevTools) {
            template[1].submenu = [
                ...(template[1].submenu as Electron.MenuItemConstructorOptions[]),
                { type: 'separator' },
                {
                    label: 'Herramientas de desarrollador',
                    accelerator: 'F12',
                    click: () => {
                        const mainWindow = this.windowManager.getMainWindow();
                        mainWindow?.webContents.toggleDevTools();
                    }
                }
            ];
        }

        Menu.setApplicationMenu(Menu.buildFromTemplate(template));
    }

    public getWindowManager(): WindowManager {
        return this.windowManager;
    }
}