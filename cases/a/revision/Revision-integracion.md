# Revisión técnica e integración de antecedentes

Se revisaron los 46 folios del nuevo borrador, 458 folios de documentos PDF de referencia contenidos en Gabriel.zip, las dos hojas de puntuación y la leyenda de la planilla de actores, el documento de medio humano y sus imágenes, la grilla CSV y la cartografía geoquímica JPG. Los folios indicados son los del archivo PDF. La extracción de texto tiene limitaciones en láminas, tablas y documentos escaneados. La resolución de pesca presenta errores de OCR. Las conclusiones de los estudios de referencia se atribuyen a sus autores y a su fecha.

## Matriz de evaluación documental

| Archivo | Aporte evaluado | Integración y límite de aplicación |
|---|---|---|
| 1 (2).pdf, 46 pp. | Amplía caracterización, gobernanza, riesgos, indicadores, medidas de contingencia y coordinación. Secciones 5.1.2–5.1.5 conservan escenarios sintéticos. | Geoquímica, seguimiento, riesgos y propuestas. Los umbrales de pp. 35–39 son supuestos académicos. La viabilidad DLE/reinyección depende de ensayos. |
| Cap_2_Area_de_Influencia_Rev0, 42 pp. | Diferencia área de estudio y área de influencia por componente y vínculo causal. | Territorio y criterio de selección. Falta delimitación por componente en Pular. |
| Anexo III.4.2, 23 pp. | Ajuste probabilístico de precipitación mensual y anual, probabilidad de precipitación nula, extrapolación de registros puntuales de Peine y Tilopozo. | Fundamenta analizar variabilidad temporal y espacial en clima. Requiere estaciones y ajuste local para Pular. |
| Anexo III.4.3, 32 pp. | Eventos de precipitación, magnitud, duración y tiempo entre eventos. Las conclusiones relacionan frecuencia y fracción de precipitación potencialmente recargante. | Sustenta escenarios de menor recarga. El ejemplo de eventos >20 mm y 11–16 % de precipitación responde a supuestos de MNT. |
| Anexo III.4.4, 55 pp. | Control, consistencia y relleno de series. Conclusión en folio 30. Rendimientos regionales de 0,2–0,8 L/s/km² y rango indirecto de 239–955 L/s en cuencas altas MNT. | Método de recarga e incertidumbre. El propio estudio recomienda tratar el rango como referencia. |
| Anexo III.10.1, 18 pp. | Relaciones entre sistema hídrico y ecosistemas, énfasis en vegas de Tilopozo y profundidad freática. | Corte conceptual y selección de receptores. Comprobar relaciones equivalentes en Pular. |
| Anexo III.10.2, 10 pp. | Resolución 3529/2015 de pesca de investigación para el estudio de referencia. | Antecedente de permisos para campañas. Su alcance corresponde al titular, objeto, plazo y condiciones de esa resolución. |
| Anexo III.10.3, 161 pp. | Estudio poblacional de Heleobia en sistemas hidrológicos del Salar de Atacama, campañas estacionales y aproximaciones morfológicas/genéticas. | Orienta muestreo y heterogeneidad biológica. La presencia de especies en Pular requiere registros locales. |
| Anexo III.10.4, 15 pp. | Densidad de H. atacamensis por microhábitat y profundidad. Conclusión en folio 14 destaca macrófitas y algas próximas a superficie bajo agua. | Evaluar microhábitats al diseñar monitoreo acuático. Las densidades y localidades pertenecen a Tilopozo. |
| Anexo III.15.1, 6 pp. | Complemento de medio humano de Talabre por dimensiones territorial, demográfica, socioeconómica, bienestar y prácticas culturales. | Amplía los criterios de área social a movilidad y redes. Los atributos descritos corresponden a Talabre en ese estudio. |
| Capítulo 8, 52 pp. | Fichas de componente, impacto, medida, ubicación, parámetro, método, duración, frecuencia e informes. Incluye monitoreo compartido. | Estructura del panel y responsables propuestos. Las obligaciones de aquel expediente requieren lectura de sus actos posteriores para determinar vigencia. |
| Anexo VIII.1 PAT, 44 pp. | Redes de alerta y verificación de efectos. Umbrales por pozo y año, persistencia y alcance. Folios 19–22. | Secuencia de confirmación, actualización de modelo y revisión del bombeo. Sus umbrales numéricos son específicos de MNT. |
| Mapa de actores.xlsx | 12 organizaciones/instituciones y 9 comunidades incluidas, más hoja de leyenda. Valores y fórmulas de criticidad y relevancia. | Tabla filtrable en Gobernanza, ordenada por criticidad. Puntajes tratados como valoración del equipo. |
| Área de Influencia y Área de Estudio Medio Humano.docx | Texto principalmente rotulado en figuras, dos vistas regionales de Google Earth y elementos de simbología. | Imágenes de contexto en Gobernanza. La extracción aporta leyendas de áreas y comunidades, sin polígonos GIS ni georreferenciación verificable de esas delimitaciones. |
| Grilla CSV | 134 registros, 27 columnas, coordenadas e hidroquímica sintética. | Capa puntual, selector Li/K/B/Mg-Li, estadísticas y fichas consultables. |
| Geoquímica2.jpg | Cartografía con clases de litio y ubicación de puntos, leyenda, grilla UTM y base satelital. | Antecedente consultable. La capa dinámica se calcula desde puntos CSV, sin reconstruir la interpolación del JPG. |

## Controles del CSV

- 134 identificadores únicos y 134 pares UTM únicos. Sin campos vacíos.
- Todos los registros declaran ORIGEN=SINTETICO, ESCENARIO=FAVORABLE_HIPOTETICO y MUESTRA_REAL=NO.
- Todos los puntos se encuentran dentro del polígono AREA aportado.
- Coordenadas consistentes con WGS 84 / UTM 19S. Diferencia máxima con la transformación geográfica menor a 0,00000005 grados, compatible con el redondeo.
- Litio entre 618,1 y 1.268,4 mg/L. Media aritmética de 948,8291 mg/L.
- Potasio entre 8.743,0 y 13.837,1 mg/L. Media de 11.497,6881 mg/L.
- Boro entre 483,2 y 857,9 mg/L. Media de 677,6963 mg/L.
- Mg/Li entre 2,24 y 3,38. Media de 2,7797.
- TDS entre 274,33 y 317,11 g/L. CE entre 187,7 y 202,4 mS/cm. La unidad de CE del CSV se conserva en esta revisión.
- Las relaciones Mg/Li, K/Li y Ca/Li presentan diferencias máximas aproximadas de 0,005 por redondeo respecto de los cocientes recalculados.
- Balance preliminar de equivalentes de Li, K, Na, Mg, Ca frente a Cl, SO4, HCO3 y Br entre -0,0065 % y -0,0036 %. Es un control aritmético parcial de la tabla sintética. No valida mineralogía, especiación, equilibrios, saturación o aptitud metalúrgica.
- La media es puntual y aritmética. Una media de un volumen de reservorio requiere ponderación espacial y vertical.
- La distribución espacial es coherente visualmente con un enriquecimiento central ilustrado en el JPG. Falta el método, resolución, parámetros y validación de la interpolación para reproducir su superficie.

## Inconsistencias y criterios de incorporación

1. El borrador indica 4.342 m de altitud en p. 3 y 3.560–3.600 m en p. 4. La altitud permanece pendiente de fuente oficial o DEM.
2. El texto de p. 3 presenta 728 km² de cuenca y parciales de 443 y 280 km², que suman 723. La geometría local aporta 33,3272 km² del área del salar. Se deben conciliar dominio, fuente, método y fecha.
3. Los recursos descritos como medidos e inferidos en pp. 5–6 requieren informe primario, fecha, estándar y polígono de recurso. Se mantiene visible el escenario sintético del grupo.
4. El mapa JPG incluye «Salar del Carmen» y una línea diagonal sin leyenda. Requieren aclaración cartográfica. El documento de medio humano conserva topónimos y fronteras de su base regional.
5. La tabla social contiene «CI de Pular» y «CI de Cerro Pular», así como nombres institucionales y empresariales por confirmar. El visor conserva las denominaciones originales con aviso de validación. La puntuación expresa juicios del equipo.
6. La criticidad del XLSX usa 0,3*(11-diálogo)+0,3*(11-favorabilidad)+0,4*impacto. La relevancia usa 0,2*movilización+0,3*influencia+0,5*escalamiento. Los resultados cacheados son coherentes con esos pesos. Los derechos y la representación requieren evaluación propia.
7. La propuesta de umbrales incluye reinyección >90 % como meta y 85/80 % como alerta/acción. El intervalo entre meta y alerta necesita criterio de gestión. También debe definirse denominador, periodo y medición de eficiencia.
8. El resultado 2,16 m representa un máximo simulado próximo a pozos al año 10. Antes de compararlo con umbrales de núcleo o vegas se debe comprobar ubicación, referencia, periodo y componente del modelo.
9. La matriz cualitativa usa P × I y categorías explícitas. La reducción a riesgo residual necesita evidencia de eficacia de medidas y revisión de probabilidad/consecuencia.
10. La propuesta de aumentar reinyección requiere compatibilidad química, admisión y ausencia de efectos adversos demostradas. La web condiciona su aplicación a estos estudios.
11. Las novedades normativas, tasas, acuerdos de 2026 y modalidades comerciales del borrador requieren verificación primaria actualizada. Esta actualización conserva los enlaces legales ya disponibles e incorpora las nuevas propuestas como hipótesis del equipo.
12. La web identifica Monturaqui Rev0 (2017) como referencia histórica de método. Su inclusión no determina el estado actual de autorización o cumplimiento del proyecto.

## Integración en las secciones existentes

- Territorio conserva el polígono aportado y añade una capa puntual de geoquímica, controlable desde el panel de capas.
- Hidrogeología añade un visor geoquímico independiente del corte, con cuatro variables, clases y rangos calculados del CSV.
- Reportabilidad incorpora operación, nivel en vegas y monitoreo participativo, con responsables y periodicidades propuestas. El panel mantiene valores operacionales ausentes como sin datos.
- Gobernanza incorpora las 21 entradas y las imágenes del documento de medio humano.
- Condiciones incorpora riesgos cualitativos priorizados y medidas que conectan con la evidencia necesaria.
- Fuentes incorpora el método que aporta cada familia de estudios y esta revisión.

La versión autónoma incorpora datos, gráficos y las imágenes de contexto. La carga de nuevas capas en la versión principal requiere que Leaflet esté disponible. La revisión visual automatizada quedó bloqueada por la política del navegador para URLs file.
