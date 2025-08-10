const path = require('path');

// Configuración de alias basada en tsconfig.json
const aliases = {
    '@': path.resolve(__dirname, 'src'),
    '@main': path.resolve(__dirname, 'src/main'),
    '@preload': path.resolve(__dirname, 'src/preload'),
    '@renderer': path.resolve(__dirname, 'src/renderer'),
    '@shared': path.resolve(__dirname, 'src/shared'),
    '@types': path.resolve(__dirname, 'src/shared/types'),
    '@constants': path.resolve(__dirname, 'src/shared/constants'),
    '@services': path.resolve(__dirname, 'src/main/services'),
    '@window': path.resolve(__dirname, 'src/main/window'),
    '@utils': path.resolve(__dirname, 'src/shared/utils')
};

// Configuración base compartida
const baseConfig = {
    mode: process.env.NODE_ENV === 'production' ? 'production' : 'development',
    devtool: process.env.NODE_ENV === 'development' ? 'source-map' : false,
    resolve: {
        extensions: ['.ts', '.js', '.json'],
        alias: aliases
    },
    module: {
        rules: [
            {
                test: /\.ts$/,
                use: [
                    {
                        loader: 'ts-loader',
                        options: {
                            configFile: 'tsconfig.json'
                        }
                    }
                ],
                exclude: /node_modules/
            },
            {
                test: /\.json$/,
                type: 'json'
            }
        ]
    }
};

module.exports = [
    // Configuración para el proceso principal
    {
        ...baseConfig,
        entry: './src/main/main.ts',
        target: 'electron-main',
        output: {
            path: path.resolve(__dirname, 'dist/main'),
            filename: 'main.js',
            clean: false
        },
        node: {
            __dirname: false,
            __filename: false
        },
        externals: {
            // Excluir módulos nativos de Electron del bundle
            electron: 'commonjs electron'
        }
    },

    // Configuración para el preload script
    {
        ...baseConfig,
        entry: './src/preload/preload.ts',
        target: 'electron-preload',
        output: {
            path: path.resolve(__dirname, 'dist/preload'),
            filename: 'preload.js',
            clean: false
        },
        externals: {
            electron: 'commonjs electron'
        }
    },

    // Configuración para el renderer
    {
        ...baseConfig,
        entry: './src/renderer/renderer.ts',
        target: 'electron-renderer',
        output: {
            path: path.resolve(__dirname, 'dist/renderer'),
            filename: 'renderer.js',
            clean: false
        },
        // El renderer puede usar módulos del navegador
        externals: {
            // No incluir Electron en el renderer bundle
            electron: 'commonjs electron'
        }
    }
];