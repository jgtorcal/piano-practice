# piano-practice

Acordes de las canciones que quiero aprender al piano: nombre del acorde, notas, teclado dibujado
(mano derecha, bajo, inversiones), escalas y un detector de acordes con teclado MIDI (Akai MPK Mini).

La app es una sola página estática. No hay servidor ni base de datos.

## Estructura

```
src/index.html        la app (HTML + CSS + JS)
src/chords.json       tipos de acorde (los usan la app, el detector MIDI y el validador)
src/fonts/            fuentes incrustadas al compilar (no hace falta internet)
songs/<id>.json       una canción por archivo
scripts/build.mjs     valida las canciones y genera dist/index.html
scripts/serve.mjs     servidor local para probar dist/ (npm start)
dist/                 resultado de compilar (se sube a git: es lo que sirve el VPS)
```

## Añadir una canción

Crea `songs/<id>.json` (el nombre del archivo es el `id`):

```json
{
  "id": "teardrop",
  "title": "Teardrop",
  "artist": "Massive Attack",
  "key": "La menor / Am",
  "note": "Por confirmar: ...",
  "sections": [
    { "name": "Estrofa", "lines": [["A", "G", "D"]] }
  ]
}
```

Cada fila de `lines` es una fila de acordes. Acordes admitidos: mayor, `m`, `dim`, `aug`, `5`, `sus2`,
`sus4`, `6`, `m6`, `7`, `maj7`, `m7`, `mmaj7`, `m7b5`, `dim7`, `add9`, `9` y bajos con barra (`C/E`).
`npm run check` avisa de cualquier acorde que la app no entienda y de errores de forma
(secciones o filas vacías, campos que faltan). Para añadir un tipo de acorde nuevo basta con
añadirlo en `src/chords.json`.
La lista se ordena por artista y título al compilar.

## Probar en local

```
npm run check    valida las canciones
npm run build    genera dist/index.html
npm start        compila y sirve en http://localhost:8080
```

Usa Chrome o Edge (el MIDI solo funciona en navegadores basados en Chromium). También vale abrir
`dist/index.html` directamente.

## Versión

La versión (junto al título de la app) sale de `package.json`. Cada `npm run build` local sube el número
de parche (1.0.1 → 1.0.2). Para un cambio mayor o menor edita `version` a mano (por ejemplo `1.1.0`).
`node scripts/build.mjs --no-bump` compila sin cambiar la versión.

## Detector MIDI

Pulsa «Conectar teclado MIDI» y acepta el permiso. Solo cuentan las teclas, no los pads (canal 10).
El navegador exige una página segura: `https://` o abrir el archivo en local.

## Publicar

El build se hace en local y `dist/` se commitea. El VPS recibe un webhook en cada push a `main` y sirve
`dist/` en https://piano.depto.es/. Flujo:

```
npm run check
npm run build    # sube la versión y regenera dist/
git add -A && git commit -m "..." && git push
```

Hay que recompilar antes de cada push; si no, el VPS serviría un `dist/` desactualizado.
