# Presentación web del experimento

Versión para exposición oral en 23 diapositivas. Sitio estático servido por GitHub Pages desde `main:/docs`, en `/presentacion/`.

## Uso

- Flechas del teclado o de la barra inferior para avanzar y retroceder.
- Índice para saltar a un tema; Fuentes muestra únicamente las referencias de esa diapositiva.
- Diapositiva 6: original, forward fill y FF + cero, sobre un ejemplo ilustrativo.
- Diapositivas 7 y 9: funcionamiento de Ridge iterativo y miceforest, con parámetros de la corrida y definiciones visibles.
- Diapositiva 8: ejemplo **simulado y simplificado** de Ridge con dos variables, una recta de regresión y la evolución de un saldo faltante entre rondas. No contiene datos ni resultados de la corrida.
- Diapositiva 11: dos evaluaciones de los mismos 30 modelos, corridas individuales y ensamble. Reemplaza el gráfico que mostraba una selección de cuatro métodos.
- Diapositiva 12: comparación pareada por semilla, Wilcoxon y familias de Holm.
- Diapositiva 13: primer bloque, siete alternativas principales frente a NaN, la octava referencia en la línea cero. EXP1 / EXP2, corridas individuales.
- Diapositiva 14: los mismos ocho métodos principales, ahora evaluados como ensambles. EXP1 / EXP2 y ganancia / AUC; tabla completa a un clic.
- Diapositiva 15: segundo bloque, definiciones de cinco métodos adicionales de EXP1 a partir de Forward fill. E4 siempre es FF solo.
- Diapositivas 16 y 17: ejemplos de las medianas previa/posterior y del límite de dos filas, antes de comparar resultados.
- Diapositiva 18: ganancia de las cinco variantes frente al mismo FF solo del primer bloque, con su ganancia media de referencia y tabla con p ajustados.
- Diapositiva 19: detalle de FF + cero, una de las cinco variantes ya comparadas.
- Diapositivas 20 a 23: síntesis de AUC y ganancia, conclusiones, próximas pruebas y fuentes, en ese orden. La slide 22 presenta las limitaciones actuales como preguntas para nuevos experimentos.
- En celular se activa lectura vertical. Los gráficos de comparación se muestran como filas legibles con los mismos valores.
- `?lectura=1` permite lectura vertical también en una computadora.

No necesita servidor de aplicación, cuenta del visitante, ni conexiones a CDN. Incluye reveal.js 5.2.1 y su licencia MIT en `vendor/`. Los enlaces a fuentes abren sitios externos.

También se puede abrir `index.html` directamente como archivo local, conservando la carpeta completa. Los gráficos leen los resultados incluidos en el HTML y no dependen de una petición `fetch`, que falla con archivos `file://` en algunos navegadores.

## Datos y alcance

`resultados.json` es una copia del JSON embebido en `docs/consolidado.html` del repositorio AgustinBerna/experimentos-colaborativos, commit `3dea9a76a3fdf2afeab1c5fee8fa620d4bfcce45`. Contiene 26 combinaciones método/familia, 780 evaluaciones por semilla y 294 contrastes. No contiene filas del dataset ni predicciones por cliente. `evidencia/procedencia.json` conserva el manifiesto publicado de fuentes y controles. La extracción se hizo con `json.loads` sobre el elemento `script#data`, sin modificar métricas.

Contenido contrastado con la presentación compartida de Google Slides al 18/11/2026 (21 diapositivas). Se condensan las tablas, bibliografía e histórico en vistas de detalle y se mantienen las limitaciones. Las dos medianas se conservan como métodos distintos. Las comparaciones entre familias son descriptivas. El sitio no atribuye significación estadística a diferencias entre ensambles.

Los p de esta presentación usan la familia ampliada del consolidado: 12 alternativas vs E0 en EXP1, 7 en EXP2 y 5 variantes vs E4. EXP1 incluye los ocho métodos principales más cinco variantes adicionales de FF, trece métodos en total. El gráfico del primer bloque muestra siete alternativas frente a NaN, pero conserva el ajuste publicado de doce contrastes de EXP1. Difieren de los informes originales del repositorio, que explicitan conjuntos de comparaciones más pequeños. La interpretación de FF + cero sigue siendo: mejora de AUC frente a E0/E4, sin evidencia concluyente de mejora de ganancia.

La auditoría de `forward_fill(limit=2)` se documenta en `auditoria.html`. El panel tiene huecos temporales; se describe el tratamiento como **dos filas**. La evidencia de cinco variables es un contraejemplo, no un total exhaustivo de celdas.

## Reproducción

Desde la raíz, con las dependencias científicas del experimento:

```sh
python analysis/verificar_presentacion.py
python analysis/verificar_presentacion.py --panel /ruta/panel_2019.parquet
python analysis/actualizar_datos_presentacion.py --check
python -m http.server 8765 --directory docs
```

Abrir `http://localhost:8765/presentacion/`. El script recalcula los 294 contrastes desde las métricas por semilla y verifica los 26 resúmenes. La opción `--panel` solo imprime agregados de la auditoría temporal. No reentrena modelos ni recalcula predicciones de ensambles.

Si se actualizan resultados, hay que revisar también las cifras destacadas en `index.html` y los textos de `app.js`, conservar la versión fuente y volver a verificar. Esta página representa una versión fija del trabajo.

Después de actualizar `resultados.json`, ejecutar `python analysis/actualizar_datos_presentacion.py` para regenerar el bloque de datos del HTML. La opción `--check` comprueba que ambas copias sean idénticas, sin recalcular ni modificar las métricas.

El ejemplo didáctico de Ridge se regenera con `python analysis/generar_ejemplo_ridge.py` (numpy, scikit-learn 1.9.1 y matplotlib). Produce los SVG de `assets/` y un JSON con los datos simulados y las estimaciones por ronda. Verifica que la secuencia reconstruida coincida con `IterativeImputer.transform` y que los valores observados se conserven. La regresión del gráfico usa una predictora; las regresiones del experimento usaron 25.

## Clarificaciones de la presentación

La portada identifica a Agustín Bernacchia, Micaela Rocío Rodríguez y Florencia Rodríguez. La primera aparición de E0 y de EXP1/EXP2 incluye su significado completo. La diapositiva de métricas distingue el ranking completo (AUC, BAJA+1/BAJA+2) de la campaña a N fijo (ganancia, recompensa solo para BAJA+2).

Los 280 y 361 árboles proceden de selecciones independientes sobre el E0 de cada experimento. Comparar EXP1 y EXP2 no aísla el efecto de los indicadores. Queda propuesta una comparación con y sin indicadores y sus derivados usando los mismos datos, semillas, hiperparámetros, árboles y N. No se ejecutaron nuevas corridas para esta actualización editorial.

## Speech por diapositiva

El botón **Speech**, junto a **Fuentes**, abre un guion oral para la diapositiva actual. Los 23 guiones están en `speech.js`; los de resultados incorporan la selección visible de experimento y métrica desde `app.js`. Las referencias se mantienen separadas en Fuentes. Los guiones explican las transiciones entre los dos bloques, sus controles y sus tipos de evaluación. Las limitaciones y los experimentos pendientes siguen explícitos.

Las diapositivas muestran ayudas memoria para exponer sin abrir el Speech: train/validación/test, lags y deltas, definición de cada imputación, lectura de gráficos, ensambles, semillas pareadas, Wilcoxon y Holm. Los guiones completos siguen disponibles.

Los detalles de E5 y E6 se contrastaron con los scripts, configuraciones y hashes de `run_identity.json` en la revisión `236b787` de AgustinBerna/experimentos-colaborativos. La selección de vecinos de Ridge se verificó en scikit-learn 1.9.1 y la inicialización y selección de donantes de miceforest en el código del paquete 6.0.5. No se publican nombres de las 25 variables de un ajuste particular: requieren el imputador entrenado, que no está en el repositorio público.

## Espacio para cámara al grabar

En modo presentación de escritorio, el contenido y los controles dejan libre la esquina inferior izquierda. Ubicar allí la cámara del grabador, con un ancho máximo de 200 px en ventanas pequeñas o 260 px en ventanas de al menos 1280 px. El espacio no muestra un marco ni activa la cámara: cada participante coloca su imagen desde la herramienta de grabación. El modo de lectura y la vista móvil mantienen su distribución original.
