# Listas mixtas español/inglés y autocompletado explícito

**Intención:** procesar de una pasada una lista con palabras BIP-39 en ambos
idiomas, ver el resultado solo en español o solo en inglés, y que nada se
autocomplete sin que el usuario lo confirme.

## Comportamiento
- Operación: Encriptar resta el offset, Desencriptar lo suma, sea cual sea el idioma.
- Resultado en: Español (inicial) o Inglés. Cambiarlo no toca lo escrito.
- Cada fila detecta su idioma y lo muestra (ES/EN). Las sugerencias salen de
  ambas listas, etiquetadas.
- 12 palabras están en ambas listas (album, area, carbon, crater, dragon, elite,
  menu, opera, salmon, salon, video, violin). El usuario elige idioma en la
  sugerencia o en la fila; hasta entonces el resultado la marca como pendiente.
- Enter, Tab o clic aceptan una sugerencia, aunque sea la única. Una palabra
  completa vale sin confirmar.
- Al salir del campo, una palabra inválida se conserva y se marca en rojo.

## Límites
- Un solo archivo HTML, sin dependencias, funciona con file://.
- Encriptar EN→ES y desencriptar ES→EN dan lo mismo que antes.
- Offset 0 significa sin desplazamiento; vacío usa el número de fila.
- Una lista pegada se reparte en filas; se aceptan tildes.
- Ni el resultado ni la lista completa se pueden copiar; solo una palabra desde su campo.

## Enfoques
- **A (elegido):** el usuario elige la operación. Siempre reversible.
- **B:** cada palabra decide el signo según su idioma. Un control menos, pero
  no reversible cuando entrada y salida están en el mismo idioma.
