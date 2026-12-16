---
description: Regla obligatoria del repositorio para registrar cada cambio en cambios.log
---

# Reglas del repositorio (`LexxusHD/Test`)

## Registro obligatorio en `cambios.log`

Siempre que entres a este repositorio y realices **cualquier modificación** de archivos (crear, editar, renombrar o eliminar) en respuesta a una petición del usuario, **debes agregar una nueva entrada al final de `cambios.log`** antes de terminar tu respuesta (y antes de hacer commit/push si el usuario lo solicita).

### Reglas de formato
1. **No borres ni sobrescribas** entradas anteriores de `cambios.log`; agrega siempre el bloque nuevo al final.
2. Usa exactamente este formato:

```text
[YYYY-MM-DD HH:MM UTC] | Autor: <nombre de usuario o Antigravity>
Petición: <resumen claro de la petición del usuario>
Cambios: <descripción breve y concreta de lo que se modificó>
Archivos: <lista usando + creado, ~ modificado, - eliminado>
------------------------------------------------------------------------------
```

3. Si la interacción del usuario es solo una consulta informativa y **no** se modifica ningún archivo del repositorio, no agregues una entrada en `cambios.log`.
