'use strict';
// Guiones para acompañar la exposición. Las fuentes permanecen en su propio panel.
const speeches = {
  portada: [
    'Somos Agustín, Micaela y Florencia. En este trabajo quisimos responder una pregunta: cuando faltan datos, ¿conviene completarlos o dejar que el modelo trabaje con esos faltantes?',
    'Comparamos distintas alternativas en LightGBM. Nos interesó tanto la calidad de las predicciones como la ganancia de una campaña. Vamos a mostrar qué probamos, qué resultados encontramos y hasta dónde podemos interpretarlos.'
  ],
  hipotesis: [
    'Nuestra referencia es el modelo sin imputación: dejamos los datos faltantes tal como están y LightGBM los trata de manera nativa. Queremos saber si completarlos mejora la ganancia.',
    'La hipótesis es que la ausencia de un dato puede contener información. Si lo rellenamos, podríamos perder parte de esa señal. Por eso también probamos indicadores: una variable que marca con uno si el dato faltaba y con cero si estaba presente. Que ayuden es algo que tenemos que comprobar.'
  ],
  tiempo: [
    'Hay dos etapas distintas. En la selección original usamos el modelo sin imputación, E0. Optuna probó 50 configuraciones entrenando con marzo a junio de 2019 y validando en agosto. Con ese E0 elegimos los parámetros, la cantidad de árboles y N, la cantidad de contactos. La corrida publicada de EXP1 reutilizó la selección guardada, sin volver a ejecutar Optuna.',
    'Para la comparación final fijamos esa configuración dentro de cada experimento y entrenamos los modelos de todos los métodos con marzo a agosto, usando las mismas treinta semillas. Por eso agosto cambia de función: primero sirvió para validar y después se incorporó al entrenamiento final. Octubre quedó como test y no participó en la elección de la configuración.',
    'Septiembre aporta historia para construir los lags y deltas de octubre y para aplicar forward fill; sus filas no se usan para entrenar los modelos finales. Enero y febrero cumplen esa función de historia para marzo. Noviembre y diciembre se usan para determinar la etiqueta de octubre.'
  ],
  familias: [
    'Organizamos el trabajo en dos experimentos. El experimento 1, o EXP1, usa las variables originales y sus valores y cambios de meses anteriores. El experimento 2, o EXP2, agrega indicadores de ausencia y su historia temporal.',
    'Cada experimento eligió su configuración por separado usando su E0. Por eso uno tiene 280 árboles y el otro 361, y también cambia la cantidad de contactos. Dentro de cada experimento esos valores quedan fijos. Esto permite comparar las imputaciones, pero al comparar EXP1 con EXP2 no podemos atribuir toda la diferencia a los indicadores.'
  ],
  metodos: [
    'Probamos ocho métodos base. E0 deja los faltantes. Media, mediana y moda los completan con un valor calculado en los datos de entrenamiento. Forward fill usa el último valor conocido del mismo cliente.',
    'También probamos dos métodos que usan otras variables para estimar lo que falta: Ridge iterativo y miceforest. Finalmente, probamos completar directamente con cero. La idea es comparar alternativas sencillas y más elaboradas bajo la misma configuración de cada experimento.'
  ],
  ridge: [
    'Ridge iterativo completa una variable usando relaciones lineales con otras variables del mismo registro. Usamos IterativeImputer con BayesianRidge de la biblioteca scikit-learn y una estandarización previa con StandardScaler. El escalador y el imputador se ajustaron sobre una muestra de 60.000 registros de cliente y mes de marzo a agosto. En nuestra corrida recibió las 150 variables base, sin las etiquetas de baja y sin los indicadores de ausencia. Los lags y deltas se construyen después.',
    'Estandarizar significa llevar las variables a escalas comparables: un saldo puede estar en miles de pesos, la edad en años y las operaciones en cantidades. Con StandardScaler, a cada valor le restamos el promedio de su variable en la muestra de train y lo dividimos por su desvío estándar. Estos parámetros se aprenden con datos de marzo a agosto. Después, los faltantes se rellenan provisionalmente con la mediana de cada variable.',
    'Para estimar una variable, el imputador sortea 25 predictoras entre las otras 149. El sorteo ya está ponderado por la correlación absoluta con la variable que queremos completar: a mayor correlación, más probabilidad de ser elegida, tanto si la relación es positiva como negativa. No es un sorteo uniforme seguido de un ordenamiento. Las correlaciones se calculan después del relleno inicial; las 25 elegidas pueden cambiar para cada variable y ronda. BayesianRidge aprende con las filas donde la variable a estimar tiene un valor observado.',
    'Saldo y consumo ilustran el recorrido; no indican el orden concreto de las 150 variables de la corrida. Completa una variable, después la siguiente y sigue hasta recorrerlas todas. Eso es una ronda. Para cada paso usa las variables elegidas con sus valores más recientes, incluidos los que acaba de actualizar. Al volver a la primera variable empieza otra ronda desde ese estado; no vuelve a rellenar con medianas. La última ronda también aprovecha lo actualizado antes. Repite hasta diez rondas y puede detenerse antes si los cambios son muy pequeños. Se conserva la última estimación de cada faltante, no un promedio de las rondas. Al terminar se vuelve a la unidad original, por ejemplo pesos; los valores que ya estaban observados se conservan.',
    'Regularización significa penalizar pesos demasiado grandes en la regresión. Esos pesos indican cuánto influye cada variable en la estimación. La penalización ayuda a que el modelo no se ajuste tanto al ruido o a particularidades de train.',
    'Guardamos el escalador, con los promedios y desvíos, y el imputador, con las regresiones y las variables elegidas en cada paso. En octubre reutilizamos el mismo escalado y toda la secuencia de regresiones aprendida, sin volver a entrenar. Así completamos los faltantes y recuperamos sus unidades originales.'
  ],
  'ridge-ejemplo': [
    'Estimamos el saldo faltante. El consumo ya lo conocemos. Este gráfico es un ejemplo simulado que reduce la regresión a una sola predictora para poder mostrarla con una recta. No muestra filas ni resultados de nuestra corrida, ni representa las 25 variables de su regresión completa. Llamamos a las dos variables saldo y consumo mensual, ambas en miles de pesos. En el experimento real entran 150 variables y se seleccionan 25 predictoras por variable y ronda, que se usan juntas en un único modelo.',
    'En este gráfico estimamos el saldo faltante a partir del consumo mensual. Cada punto gris es otro registro de un cliente en un mes, con consumo y saldo conocidos. El rombo naranja no es una segunda versión de alguno de esos puntos grises: corresponde al registro incompleto que queremos completar. De ese registro sabemos que el consumo es 91,3 y nos falta el saldo. El círculo vacío y el rombo naranja sí representan el mismo registro: el círculo muestra su saldo provisional, inicializado con la mediana de train de 101,1, y el rombo muestra su saldo final estimado de 161,5. Se desplazan verticalmente porque cambia el saldo; el consumo sigue fijo en 91,3. La regresión aprende con las filas cuyo saldo está observado; como predictora usa el consumo, observado o ya imputado. La recta mostrada es la de la última ronda.',
    'A la derecha seguimos exactamente ese mismo saldo faltante. Empieza en 101,1 y, después de la primera ronda, pasa a 157,6. En la segunda vale 161,4 y en las dos últimas redondea a 161,5. La mediana se usa una sola vez como arranque de este conjunto de datos. Cada vuelta parte de lo que ya se actualizó; no vuelve a poner la mediana. Durante el aprendizaje en train se vuelven a ajustar los modelos usando esos valores actualizados. Aunque el consumo del registro que seguimos no cambia, en otras filas se actualizan consumos faltantes y eso puede cambiar la regresión de saldo. No promediamos los resultados de las rondas: queda la última estimación.',
    'La simulación usa StandardScaler, inicialización por mediana y BayesianRidge, como el experimento. Se detuvo en la cuarta ronda porque los cambios fueron pequeños, aunque permitimos hasta diez. Esa cantidad de rondas pertenece al ejemplo, no es una medición de la corrida real. Tampoco hay garantía de que toda trayectoria suba o sea tan estable. Al imputar otro mes, como octubre, los faltantes de ese nuevo conjunto se inicializan una vez con las medianas guardadas de train. Después se aplica toda la secuencia de regresiones aprendidas, sin volver a ajustarlas ni reiniciar las medianas entre rondas.'
  ],
  miceforest: [
    'miceforest completa variables por turnos con modelos LightGBM, que pueden aprender relaciones no lineales e interacciones. Usamos miceforest.ImputationKernel. En nuestra corrida usó todas las filas de entrenamiento de marzo a agosto y las variables base, sin las etiquetas de baja. El saldo sirve como ejemplo para explicar el procedimiento; los números de la tabla son inventados y no son resultados de la corrida.',
    'Primero rellena cada faltante con un valor observado de esa misma variable elegido al azar en train. Puede provenir de otra fila o de otro cliente: en este arranque todavía no busca semejanza. La inicialización se hace una sola vez por conjunto de datos, no al comienzo de cada ronda. Sirve para empezar cuando varias variables tienen faltantes: un consumo provisional puede ayudar a estimar saldo y, después, el saldo actualizado puede ayudar a completar consumo.',
    'Para aprender a estimar saldo, LightGBM se entrena únicamente con filas cuyo saldo estaba realmente observado. Los saldos rellenados no se toman como respuestas verdaderas. Las otras variables que entran al modelo sí pueden estar observadas o rellenadas, y se usan con sus valores más recientes. El saldo provisional de una fila no es una entrada para predecir su propio saldo. A diferencia del Ridge de esta corrida, no se configuró un límite de 25 predictoras.',
    'La selección y copia de un donante se llama predictive mean matching, o PMM. El modelo predice el saldo de la fila incompleta y también el de las filas de train que tienen saldo conocido. Compara predicción con predicción y busca los cinco donantes con predicciones más cercanas a la del registro incompleto. Los donantes son filas, no variables. Sortea uno de esos cinco y copia su saldo realmente observado. En el ejemplo inventado, al cliente incompleto le predice 100.000 pesos y a uno de los donantes le predice 101.000; el saldo observado de ese donante es 110.000. Si sale elegido, se imputa 110.000, no 100.000 ni 101.000.',
    'Luego pasa a otra variable y repite los pasos de aprender, predecir, buscar donantes y copiar un valor. Recorrer las variables constituye una ronda. En train hicimos cinco rondas, con cien iteraciones de LightGBM por variable y ronda. Cada paso usa los valores actualizados; no vuelve al relleno aleatorio inicial y no promedia las rondas. Conserva la última imputación y mantiene intactos los valores originalmente observados.',
    'Guardamos los modelos y los donantes para completar octubre sin volver a entrenar. Nuestra corrida generó un solo dataset imputado por método. Las treinta semillas que comparamos después son del predictor final de bajas. LightGBM es el modelo que aprende y predice; Optuna busca configuraciones para entrenar un modelo. La búsqueda con Optuna correspondió al predictor final en E0, no a los modelos internos de miceforest.'
  ],
  'forward-fill': [
    'Este es un ejemplo inventado para mostrar cómo funciona, con una variable de un cliente a lo largo de varios meses. En la vista original hay valores conocidos y espacios vacíos.',
    'Si seleccionamos Forward fill, cada espacio toma el último valor conocido de ese cliente. El primer faltante sigue vacío porque todavía no hay historia. Al seleccionar FF más cero, completamos ese faltante residual con cero. Por eso FF más cero es distinto de poner cero directamente en todos los faltantes.'
  ],
  metricas: [
    'Acá medimos dos cosas. El AUC evalúa qué tan bien el modelo coloca a quienes se dan de baja por encima de quienes permanecen, considerando el ranking completo. Para esa métrica agrupamos BAJA más uno y BAJA más dos.',
    'La ganancia mira la campaña: contactamos solo a los primeros N clientes del ranking. En la fórmula del experimento, BAJA más dos genera recompensa y los otros contactos tienen costo.',
    'Entonces, ordenar mejor clientes que quedan fuera de ese grupo puede mejorar el AUC sin cambiar la ganancia. Por eso miramos ambas métricas.'
  ],
  inferencia: [
    'No nos quedamos con una sola corrida. Entrenamos cada método 30 veces, cambiando la semilla en cada corrida.',
    'Pareadas significa que usamos la misma lista de semillas para todos los métodos. Comparamos la corrida de un método con la corrida del otro que usó la misma semilla. Así obtenemos 30 diferencias emparejadas.',
    'Wilcoxon considera tanto la dirección como el tamaño relativo de las diferencias: no cuenta solamente cuántas veces ganó cada método. Para cada semilla restamos el resultado del control al del método. El signo indica si mejoró o empeoró. Después ordenamos las diferencias por su magnitud, sin mirar el signo, y les asignamos rangos. El test combina esos rangos con sus signos. Es bilateral: puede detectar diferencias en cualquiera de las dos direcciones, tanto mejoras como empeoramientos.',
    'Holm ajusta los valores p porque hacemos varias comparaciones. Al probar varios métodos hay más oportunidades de señalar una diferencia por azar. El ajuste controla el riesgo de declarar al menos una diferencia significativa cuando en realidad no existe, dentro del conjunto de comparaciones y bajo los supuestos de los tests. En esta presentación se ajusta por separado para cada experimento, métrica y grupo de comparaciones: frente a NaN o frente a forward fill.',
    'Usamos un umbral de 0,05 sobre el p ajustado por Holm. Debe ser menor que 0,05 para considerar la diferencia estadísticamente significativa bajo los supuestos del test. Si es igual o mayor, no la consideramos significativa. Por ejemplo, 0,01 es significativo y 0,20 no lo es. Esto no significa que haya una probabilidad del cinco por ciento de que nuestra conclusión sea falsa. Tampoco un resultado no significativo demuestra que los métodos sean iguales.',
    'Las filas de abajo cuentan las comparaciones que entran en cada ajuste de Holm. Contra NaN, comparamos por separado cada alternativa con E0, el modelo que conserva los faltantes: son doce comparaciones en EXP1 y siete en EXP2. En el otro grupo comparamos cada una de las cinco extensiones de EXP1 con forward fill solo, E4. Cada comparación usa las treinta diferencias por semilla. Holm se aplica por separado a cada grupo y a cada métrica; estas cantidades no son cantidades de semillas ni de clientes.',
    'Las 30 corridas usan los mismos clientes de octubre: no son 30 meses distintos ni 30 muestras independientes de clientes. Los contrastes describen variación ante la aleatoriedad del entrenamiento; no prueban diferencias entre ensambles ni generalización a otro mes.'
  ],
  ganancia: [
    'Este gráfico compara cada imputación con el modelo sin imputación. El cero marca la referencia. Un valor a la derecha significa mayor ganancia media en las 30 corridas y uno a la izquierda significa menor ganancia.',
    'La columna de la derecha muestra el p ajustado por Holm. Lo usamos para interpretar la evidencia de las comparaciones pareadas. Un resultado no significativo no demuestra que los métodos sean iguales.'
  ],
  ensambles: [
    'Ahora mostramos otra evaluación: el ensamble. Dentro de cada método promediamos las probabilidades de los 30 modelos para cada cliente y armamos un único ranking. Hay un ensamble por método: no mezclamos Ridge, mediana y los demás. Calculamos el AUC y la ganancia de ese ranking.',
    'Por eso la ganancia del ensamble puede ser distinta del promedio de las ganancias individuales. Con los controles podemos cambiar de experimento y de métrica. Las diferencias del gráfico son descriptivas: los tests por semilla que mostramos antes no prueban diferencias entre estos ensambles.'
  ],
  variantes: [
    'Acá nos concentramos en las cinco extensiones de forward fill y las comparamos contra forward fill solo, dentro de EXP1. Probamos sumar indicadores y cantidad de nulos, completar con una mediana o con cero, y limitar el arrastre a dos filas. La variante con indicadores usa la configuración de EXP1 y agrega un contador de faltantes por fila. Es distinta del forward fill de EXP2, que usa otro conjunto de columnas y otra configuración.',
    'El gráfico muestra la diferencia de ganancia media por semilla. Algunas variantes quedan por encima de la referencia, pero ninguna demuestra una mejora de ganancia después del ajuste de Holm. Eso no significa que sean idénticas: significa que esta comparación no aporta evidencia suficiente para afirmar una mejora.'
  ],
  'ff-cero': [
    'En FF más cero primero conservamos la última información conocida del cliente y después completamos con cero lo que todavía falta.',
    'Su ensamble alcanza unos 295,82 millones de pesos y captura 377 casos BAJA más dos entre los 4.323 contactos. La ganancia media de las corridas individuales es de 291,42 millones.',
    'En las comparaciones por semilla encontramos mejora de AUC frente a forward fill solo, pero no una mejora concluyente de ganancia. Ese es el alcance del resultado: el AUC mejora, pero no podemos afirmar una ventaja económica con estos tests.'
  ],
  medianas: [
    'Encontramos que calcular la mediana antes o después del forward fill produce dos tratamientos distintos. Este ejemplo muestra por qué: si los valores observados son cero y cien, la mediana es cincuenta.',
    'Si después del arrastre tenemos tres ceros y un cien, la mediana pasa a cero. Ambas opciones usan datos de entrenamiento, pero una resume los valores observados y la otra el panel después del relleno. Conservamos las dos variantes y usamos la mediana posterior como control compartido de FF más cero.'
  ],
  limite: [
    'El límite de dos en el código significa dos filas faltantes consecutivas. Si los registros fueran de meses consecutivos, podría parecer un límite de dos meses, pero hay clientes con huecos en su historia.',
    'En este ejemplo ilustrativo, entre enero, mayo y octubre hay solo dos filas posteriores. El algoritmo puede rellenarlas aunque hayan pasado varios meses. Lo verificamos en el panel real: hay 53 saltos entre registros de más de un mes. Por eso lo llamamos límite de dos filas. Un límite de dos meses exigiría otra implementación y una nueva evaluación.'
  ],
  semillas: [
    'Cada punto muestra la ganancia de una de las 30 corridas. El punto destacado marca el promedio. Así podemos ver que un mismo método no da exactamente el mismo resultado cuando cambia la aleatoriedad del modelo.',
    'Esta variación es la razón por la que repetimos y emparejamos las corridas. Aun así, todos estos puntos corresponden a los mismos clientes y al mismo mes. Nos muestran variabilidad del entrenamiento, pero no qué pasaría al aplicar el modelo en otro período.'
  ],
  discusion: [
    'Al mirar los ensambles, el método con mayor AUC no siempre es el que da mayor ganancia. En EXP1, la mayor AUC corresponde a forward fill con mediana posterior. La mayor ganancia la comparten Ridge y FF más cero, con unos 295,82 millones.',
    'En EXP2, ceros directos tiene la mayor AUC y Ridge la mayor ganancia, de unos 297,22 millones. Esto retoma la distinción anterior: el ranking completo y los primeros clientes de la campaña evalúan aspectos diferentes. Son máximos observados, no pruebas de superioridad o equivalencia entre ensambles.'
  ],
  limites: [
    'Los resultados tienen límites. Evaluamos un solo mes y elegimos los parámetros sobre E0, de modo que esa configuración podría favorecer al control. Además, reutilizar el test para mirar nuevas variantes puede influir en las decisiones posteriores.',
    'En la variante de forward fill con indicadores también agregamos la cantidad de nulos. La comparación evalúa ese conjunto de cambios, pero no permite separar cuánto aporta cada componente. Para hacerlo necesitamos controles con las mismas columnas y cambiar un componente a la vez.',
    'También queda pendiente contrastar los ensambles de las variantes FF con predicciones alineadas por cliente. El histórico de marzo a junio se conserva aparte porque cambia el entrenamiento y no tenemos la identidad completa de esa corrida. Por eso no mezclamos todos los resultados como si fueran una única comparación.'
  ],
  conclusiones: [
    'La conclusión es que imputar puede ayudar, pero el resultado depende del método y de la configuración. Entre los experimentos actuales, EXP1 y EXP2, Ridge en EXP2 es la única mejora significativa de ganancia frente a E0 con el ajuste de Holm. La diferencia media es de unos 5,17 millones. También hay una diferencia significativa para miceforest en EXP1, pero es una caída de ganancia. Las extensiones de forward fill no muestran una mejora concluyente de ganancia frente a forward fill solo.',
    'El próximo paso es repetir en otra ventana temporal. Para aislar el aporte de los indicadores, necesitamos comparar con y sin ellos manteniendo los mismos parámetros, árboles y número de contactos. Esa comparación todavía no está hecha.'
  ],
  fuentes: [
    'Acá dejamos los enlaces al código, al consolidado de resultados y a las fuentes que usamos. El dashboard permite consultar las tablas completas y las comparaciones estadísticas. En el repositorio de FF más cero también están los archivos preparados para comparar ensambles.',
    'Todo lo que mostramos corresponde a las corridas verificadas. La pregunta que queda abierta es si los resultados se mantienen al repetir el experimento en otro mes.'
  ]
};
