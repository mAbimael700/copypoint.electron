import {AppConfig, AppService} from "@main/service/AppService";
import * as path from 'path';
import * as fs from 'fs';

// Configurar manejadores globales de errores
process.on('uncaughtException', (error) => {
    console.error('Excepción no capturada:', error);
    console.error('Stack trace:', error.stack);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Promise rechazada no manejada:', reason);
    console.error('Promise:', promise);
});

class Application {
    private appService: AppService;

    constructor() {
        console.log('Iniciando aplicación CopyPoint Desktop...');
        console.log('Directorio de trabajo:', process.cwd());
        console.log('NODE_ENV:', process.env.NODE_ENV || 'no definido');
        console.log('__dirname:', __dirname);
        console.log('process.argv:', process.argv);

        // Verificar estructura de directorios con más detalle
        this.checkDirectories();
        this.checkExecutableFiles();

        const config: AppConfig = {
            windowConfig: {
                width: 1400,
                height: 900,
                minWidth: 1000,
                minHeight: 600,
                webSecurity: true
            },
            enableDevTools: process.env.NODE_ENV === 'development' || true, // Forzar DevTools para depuración
            enableMenu: true
        };

        console.log('Configuración:', JSON.stringify(config, null, 2));
        this.appService = new AppService(config);
    }

    private checkDirectories(): void {
        console.log('\n=== VERIFICACIÓN DE DIRECTORIOS ===');

        // Verificar que las carpetas de dist existan
        const directories = ['dist', 'dist/main', 'dist/preload', 'dist/renderer'];

        directories.forEach(dir => {
            const fullPath = path.join(process.cwd(), dir);
            const exists = fs.existsSync(fullPath);
            console.log(`Directorio ${fullPath}: ${exists ? 'existe' : 'NO EXISTE'}`);

            // Si el directorio existe, listar archivos
            if (exists) {
                try {
                    const files = fs.readdirSync(fullPath);
                    const jsFiles = files.filter(f => f.endsWith('.js'));
                    const allFiles = files.join(', ');

                    console.log(`  Todos los archivos: ${allFiles || 'ninguno'}`);
                    console.log(`  Archivos JS: ${jsFiles.join(', ') || 'ninguno'}`);

                    // Verificar tamaños de archivos JS
                    jsFiles.forEach(file => {
                        const filePath = path.join(fullPath, file);
                        const stats = fs.statSync(filePath);
                        console.log(`    ${file}: ${stats.size} bytes`);
                    });
                } catch (err) {
                    console.error(`  Error leyendo directorio: ${(err as Error).message}`);
                }
            }
        });
    }

    private checkExecutableFiles(): void {
        console.log('\n=== VERIFICACIÓN DE ARCHIVOS CRÍTICOS ===');

        const criticalFiles = [
            'dist/main/main.js',
            'dist/preload/preload.js',
            'dist/renderer/renderer.js'
        ];

        criticalFiles.forEach(relativePath => {
            const fullPath = path.join(process.cwd(), relativePath);
            const exists = fs.existsSync(fullPath);

            console.log(`${relativePath}: ${exists ? 'existe' : 'NO EXISTE'}`);

            if (exists) {
                try {
                    const stats = fs.statSync(fullPath);
                    const content = fs.readFileSync(fullPath, 'utf8');

                    console.log(`  Tamaño: ${stats.size} bytes`);
                    console.log(`  Modificado: ${stats.mtime.toISOString()}`);
                    console.log(`  Primeras líneas: ${content.substring(0, 100).replace(/\n/g, '\\n')}...`);

                    // Verificar si el archivo parece válido
                    if (relativePath.includes('preload') && !content.includes('contextBridge')) {
                        console.warn(`  ADVERTENCIA: El preload no parece contener contextBridge`);
                    }
                } catch (err) {
                    console.error(`  Error leyendo archivo: ${(err as Error).message}`);
                }
            }
        });
    }

    public async start(): Promise<void> {
        try {
            console.log('\n=== INICIANDO APLICACIÓN ===');

            await this.appService.initialize();
            console.log('AppService inicializado correctamente');

            await this.appService.createMainWindow();
            console.log('Ventana principal creada correctamente');

            console.log('\n=== APLICACIÓN INICIADA CORRECTAMENTE ===');
        } catch (error) {
            console.error('\n=== ERROR AL INICIAR LA APLICACIÓN ===');
            console.error('Error:', error);
            console.error('Stack trace:', (error as Error).stack);

            // Intentar obtener más información del error
            if (error instanceof Error) {
                console.error('Nombre del error:', error.name);
                console.error('Mensaje:', error.message);

                // Si es un error de archivo, mostrar información adicional
                if (error.message.includes('ENOENT')) {
                    console.error('Este es un error de archivo no encontrado.');
                    console.error('Verifica que todos los archivos de build estén presentes.');
                }
            }

            // En desarrollo, no salir inmediatamente para poder debug
            if (process.env.NODE_ENV === 'development') {
                console.log('Modo desarrollo: manteniendo proceso activo para debug...');
                setTimeout(() => {
                    console.log('Saliendo después del timeout...');
                    process.exit(1);
                }, 5000);
            } else {
                process.exit(1);
            }
        }
    }
}

// Punto de entrada
const application = new Application();
application.start().catch((error) => {
    console.error('Error crítico en el punto de entrada:', error);
    process.exit(1);
});