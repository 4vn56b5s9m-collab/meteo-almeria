# Meteo Almería

Prototipo estático de previsión de siete días, incluido hoy, para dos fincas. HTML, CSS y módulos JavaScript, sin dependencias ni servidor de aplicación.

| Finca | Punto aproximado | Referencia |
| --- | --- | --- |
| Cortijo Mateo | 36.86730, -2.38600 | [Venta Gaspar, 04120](https://buscacodigopostal.es/4120-venta-gaspar) |
| Níjar | 36.86959, -2.22968 | [Mesón Hotel El 21](https://www.openstreetmap.org/way/1074618712) |

Los puntos corresponden a referencias públicas, pendientes de confirmar con las coordenadas de las parcelas. Los datos son previsiones de modelo. La hora de actualización indica la última consulta exitosa de cada finca.

## Datos

La humedad y nubosidad son medias de las horas disponibles del día en Europe/Madrid. El viento muestra dirección dominante y máximos diarios de velocidad y rachas a 10 m. Lluvia suma lluvia y chubascos. La probabilidad es el máximo horario diario de precipitación. Los avisos orientativos usan umbrales configurables en forecast.mjs.

## Ejecutar y desplegar

Para probar en local, ejecutar `python3 -m http.server 8000` y abrir `http://localhost:8000`. En GitHub Pages, elegir Deploy from a branch, main y / (root). Los archivos usan rutas relativas para funcionar bajo /meteo-almeria/.

## Licencia y uso comercial

El endpoint gratuito se usa para evaluar el prototipo en un contexto no comercial. Para explotar el servicio alojado de Open-Meteo comercialmente, contratar un plan comercial y mantener la clave en una función gestionada o en otro componente de confianza fuera del navegador. La licencia de los datos es CC BY 4.0, con atribución. La aplicación acredita la fuente en el pie. [Planes y atribución](https://open-meteo.com/en/pricing) · [API de previsión](https://open-meteo.com/en/docs).
