# Qobuz

Qobuz es un servicio francés de streaming hi-fi. Esta integración lee su cuenta de Qobuz desde la nube y la lleva a Gladys: estado de la suscripción, número de pistas, álbumes y artistas favoritos, y número de listas. Solo lee la cuenta, nunca la modifica.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **Qobuz** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración** y rellene:

- **ID de aplicación**: el `app_id` que usa con la API de Qobuz;
- **Usuario o correo** y **Contraseña** de su cuenta de Qobuz (la contraseña se guarda como secreto);
- **Intervalo de actualización**: con qué frecuencia se lee la cuenta (900 s por defecto, mínimo un minuto).

Guarde y haga clic en **Probar la conexión**: la integración inicia sesión y muestra el nombre de la cuenta. El estado de conexión de la integración sigue el resultado.

## Uso

El dispositivo **Qobuz** aparece en la pestaña Descubrimiento. Añádalo: incluye los sensores _Suscripción activa_, _Pistas favoritas_, _Álbumes favoritos_, _Artistas favoritos_ y _Listas_, con su historial.

## Escenas y paneles

- **Disparador «Favorito añadido»**: se activa cuando se añaden pistas, álbumes o artistas a los favoritos (filtro por tipo). Variables: `kind`, `count`, `added`.
- **Disparador «Suscripción modificada»**: se activa cuando la suscripción empieza o termina. Variables: `active`, `plan`.
- **Acción «Actualizar la cuenta de Qobuz»**: lee la cuenta ahora y actualiza los sensores. Salidas: `subscribed`, `favorite_tracks`, `favorite_albums`.
- **Widget «Qobuz»**: número de favoritos y listas, suscripción y nombre de la cuenta, con un botón de actualización.

Los disparadores siguen la lectura periódica: un cambio se notifica en la siguiente actualización, nunca por una actualización manual.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad de Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-qobuz/issues).
