# Turno Cero: Filo del Abismo — Proyecto Final de Graficación

Proyecto limpio y organizado para **Processing 4 (P3D)**, despliegue web en **Vercel (WebGL)** y entrega completa conforme a la rúbrica.

## Estructura limpia de carpetas

- **`TurnoCero/`** — Código fuente principal en **Processing 4 (Modo Java / P3D)**.
  - Pestañas **`A_` .. `I_`** (a la izquierda en el IDE): ajustes rápidos (`A_AjustesRapidos.pde`), armas (`B_Armas.pde`), efectos 2D (`C_Efectos2D.pde`), efectos 3D (`D_Efectos3D.pde`), enemigos (`E_Enemigos.pde`), catálogo 3D (`F_Modelos.pde`) y niveles (`G_Zona1.pde`, `H_Zona2.pde`, `I_Zona3.pde`).
  - Pestañas **`Motor_*`** (a la derecha): motor interno 3D, iluminación, físicas, audio sintetizado e interfaz.
- **`public/`** — Edición WebGL jugable directamente en el navegador (configurada con `vercel.json` para **Vercel**; al abrir el enlace o escanear el QR inicia directamente el juego sin descargar archivos).
- **`Entregables/`** — Todos los entregables solicitados:
  - `TurnoCero-CodigoFuente-y-Ejecutable.zip` (código fuente Processing + ejecutable `TurnoCero.exe` para Windows)
  - `Manual-de-Usuario.pdf` (con capturas reales, controles, reglas, 3 zonas y QR en portada)
  - `Manual-Tecnico.pdf` (arquitectura SVG + desglose línea por línea con sintaxis oficial de Processing y QR en portada)
  - `Codigo-QR.png`
  - `Ejecutable-Portable-ConJava/` *(solo respaldo local; excluido de GitHub en `.gitignore` por superar 100 MB debido al JRE embebido)*
- **`Versiones_Anteriores/`** — Respaldo local de versiones y `.zip` previos *(ignorado en `.gitignore`)*.

## Cómo subir a GitHub → Vercel y actualizar el QR definitivo

1. Sube esta carpeta raíz a un repositorio en **GitHub** (el archivo `.gitignore` ya excluye `Versiones_Anteriores/` y los binarios pesados).
2. Conecta ese repositorio en **Vercel** (detectará automáticamente `vercel.json` con `"outputDirectory": "public"`).
3. Copia la URL definitiva que te asigne Vercel (por ejemplo `https://turno-cero-tu-usuario.vercel.app`) y ejecuta en PowerShell dentro de esta carpeta:
   ```powershell
   .\Actualizar-QR.ps1 "https://turno-cero-tu-usuario.vercel.app"
   ```
   Esto regenerará al instante `Entregables\Codigo-QR.png` y actualizará las portadas de `Manual-de-Usuario.pdf` y `Manual-Tecnico.pdf` con tu QR real listo para abrir el juego en vivo.
