# Tregua — Contador de peleas en pareja

Aplicación web ligera, privada y sin dependencias externas para llevar el conteo de peleas en pareja, registrar los motivos, anotar reconciliaciones y observar patrones de convivencia a lo largo del tiempo.

## Funcionalidades principales

- **Conteo principal y suma rápida (`+1`)**: registra al instante cuando ocurre una discusión y permite añadir detalles o deshacer la acción desde el aviso inferior.
- **Bitácora con contexto**: guarda qué pasó, fecha y hora, categoría (*Comunicación*, *Tareas del hogar*, *Dinero*, *Tiempo juntos*, *Celos*, *Familia*, *Tontería*, *Otro*) e intensidad (*Leve*, *Media*, *Fuerte*).
- **Seguimiento de reconciliaciones**: marca cada episodio como pendiente o reconciliado, registra quién dio el primer paso y anota el acuerdo alcanzado.
- **Indicadores clave**: días seguidos en paz, mejor racha histórica, comparación mensual y porcentaje de episodios resueltos.
- **Vista de patrones**: frecuencia de los últimos 6 meses, motivos más repetidos, distribución de intensidad e iniciativa para reconciliarse.
- **Ideas para calmarse y disfrutar en pareja**: recomendaciones para bajar la tensión (con temporizador de pausa de 5, 10 o 20 min) y actividades para pasar un buen rato, con sugerencia contextual, filtros por objetivo/lugar y registro de actividades realizadas.
- **Búsqueda y filtros**: búsqueda tolerante a tildes, filtro por categoría y estado (*Todas*, *Pendientes*, *Resueltas*).
- **Privacidad local y respaldo JSON**: toda la información se guarda en `localStorage` del navegador, con exportación e importación en `.json` desde **Ajustes**.

## Estructura del proyecto

```text
.
├── index.html          # Estructura HTML5 semántica y diálogos nativos
├── css/
│   └── styles.css      # Sistema de diseño editorial cálido y responsivo
├── js/
│   ├── store.js        # Persistencia en localStorage, validación y datos de ejemplo
│   ├── stats.js        # Cálculos de rachas, métricas, desgloses y filtros
│   ├── ideas.js        # Catálogo de recomendaciones, actividades y sugerencia contextual
│   └── app.js          # Controlador de interfaz, eventos y exportación/importación
├── tests/
│   └── logic.test.js   # Pruebas unitarias con node:test
└── README.md
```

## Uso local

No requiere instalación de paquetes ni paso de compilación:

1. Abre `index.html` directamente en tu navegador, o sirve la carpeta con cualquier servidor estático:
   ```bash
   python3 -m http.server 8080
   ```
2. Para ejecutar las pruebas unitarias (requiere Node.js 18+):
   ```bash
   node --test tests/logic.test.js
   ```

## Publicar en GitHub Pages

1. Sube los archivos a la rama `main` del repositorio.
2. En GitHub, entra a **Settings → Pages**.
3. En **Source**, selecciona **Deploy from a branch**, elige la rama `main` y la carpeta `/ (root)`.
4. Guarda los cambios; en unos minutos el sitio quedará disponible en tu URL de GitHub Pages.
