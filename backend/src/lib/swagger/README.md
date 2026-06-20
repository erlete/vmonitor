# Swagger Lib

Esta librería encapsula todas las operaciones relacionadas con la configuración
y funcionamiento de Swagger para un soporte multiaplicación que permita definir,
de manera sencilla y directa, las propiedades específicas de la documentación,
plugins activos, etc.

## Plugins

Por el momento, la librería soporta los siguientes plugins, localizados en el
directorio [`./plugins`](./plugins/):

- [Auth Plugin](./plugins/auth.plugin.ts)
- [Collapse Plugin](./plugins/collapse.plugin.ts)

## Uso

Para hacer uso de las funcionalidades de la librería solo es necesario importar
la función `setup`, definida en [el archivo de funciones](./functions.ts).
Proporcionando las opciones que la aplicación requiera, se podrán personalizar
los aspectos de la configuración final.

### Ejemplo

> [!NOTE] Las rutas de importación pueden variar entre aplicaciones.

```typescript
import { setup } from '@/lib/swagger';

// ...

setup(app, {
  title: 'Documentación de Ejemplo',
  description: 'Descripción de la Documentación de Ejemplo para la API',
  endpoint: 'docs',
  plugins: {
    authPlugin: true,
    collapsePlugin: true,
    // ...
  },
});
```
