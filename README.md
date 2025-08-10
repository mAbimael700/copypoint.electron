# CopyPoint Desktop App

## Desarrollo

### Configuración del entorno

```bash
# Instalar dependencias
npm install

# Construir aplicación
npm run build:dev

# Ejecutar en modo desarrollo
npm run dev
```

### Depuración

Si la ventana de Electron no se inicializa:

1. Ejecuta con logging detallado:
   ```bash
   npm run debug
   ```

2. Verifica los errores en la consola:
   - Problemas con rutas de archivos
   - Errores de carga de recursos
   - Excepciones no manejadas

3. Posibles soluciones a problemas comunes:
   - **Error de preload script**: Verifica la ruta en WindowManager.ts
   - **Error de conexión**: Verifica acceso a https://app.copypoint.shop
   - **Error de renderer**: Verifica la inyección del script en WindowManager.ts

### Estructura del proyecto

```
src/
├── main/        # Proceso principal de Electron
│   ├── main.ts  # Punto de entrada
│   ├── service/ # Servicios
│   └── window/  # Gestión de ventanas
├── preload/     # Script de preload
├── renderer/    # Script del renderer
└── shared/      # Código compartido
```

## Notas para desarrollo

- La aplicación carga https://app.copypoint.shop en una ventana de Electron
- El renderer script se inyecta en la página web para agregar funcionalidad
- Asegúrate que todos los archivos se compilen correctamente antes de ejecutar
- Revisa las rutas de los archivos en el código compilado
