# Words Autocomplete + Mechanical Encryptor

Encriptador mecánico que mapea palabras BIP-39 inglés ↔ español con offset circular y autocompletado.

## Files

- `encryptor.html` – Encryptor with autocomplete (HTML + vanilla JS). Wordlists embedded; works offline (file://).
- `embed-wordlists.js` – Optional: run to refresh embedded BIP-39 lists from bitcoin/bips.

## Usage

Open `encryptor.html` directly in a browser (file://). No server needed; wordlists are embedded.

- **Entrada**: palabras BIP-39 en español e inglés, mezcladas. Cada fila detecta su idioma.
- **Encriptar (−)** resta el offset (0–2047); **Desencriptar (+)** lo suma, sea cual sea el idioma.
- **Resultado en**: español o inglés, para toda la lista.
- **Autocompletado**: prefijo o contiene. Solo se aplica con Enter, Tab o clic.
- **Pegar una lista**: se reparte en filas; ignora numeración, comas y tildes.
- **Copiar**: ni el resultado ni la lista completa se pueden copiar; solo una palabra desde su campo. Es una barrera contra copias accidentales, no una protección de seguridad.
- **Palabras en ambas listas** (album, area, carbon, crater, dragon, elite, menu, opera, salmon, salon, video, violin): elige ES o EN en la fila; mientras tanto el resultado muestra `[?video ES/EN]`.

Para revertir un resultado: misma lista de offsets, operación contraria, y como idioma de salida el de la palabra original.

### Ejemplo

- Desencriptar `casa` con offset `4`, resultado en inglés → palabra en posición (índice_casa + 4) de la lista inglesa.
- Encriptar esa palabra con offset `4`, resultado en español → `casa`.

## Tests

`node --test tests/*.test.js` (requiere Playwright).
