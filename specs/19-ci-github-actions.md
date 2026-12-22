# SPEC 19 — CI con GitHub Actions: typecheck y pruebas unitarias

> **Estado:** Propuesto
> **Depende de:** —
> **Fecha:** 2026-12-21
> **Rama sugerida:** `spec-19-ci-github-actions`
> **Objetivo:** Agregar CI con GitHub Actions que valide typecheck y pruebas unitarias en cada PR hacia `main`, en cada push a `main` y manualmente con `workflow_dispatch`, fijando Node con `.nvmrc`, con badge en el README y sin secretos, base de datos ni build.

## Por qué existe este spec

`next-ferredip-web` todavía no tiene CI: no existe `.github/workflows/`, no hay `.nvmrc`, no existen los scripts `typecheck`/`test` y no hay archivos de prueba. El repo remoto es `Chucho-Kun/next-ferredip` y trabaja sobre `main`.

El prompt original venía modelado sobre `next-dipemsa-web`, que sí tiene utilidades como `aplicarDescuento`, `formatDate` y `ordenarVariantes`. **Esas utilidades no existen en Ferredip** (son funcionalidades propias de Dipemsa); en Ferredip solo está `src/utils/formatPrice.ts` como equivalente directo. Por eso este spec adapta las pruebas a las utilidades reales de `src/utils/`, sin inventar módulos ni tocar código de aplicación:

| Aspecto | Estado real en `next-ferredip-web` |
| --- | --- |
| Workflows | No existe `.github/workflows/`. |
| Node local | `v24.22.1` (`node -v`); npm `11.19.1`. No hay `.nvmrc` ni `engines` en `package.json`. |
| Next.js / React | Next `16.2.6` (App Router), React `19.2.4`, TypeScript `^5`. |
| Deploy | Railway, proyecto `ferredip-next`, servicio `next-ferredip`, builder **`RAILPACK`** (verificado en la config del servicio), repo `Chucho-Kun/next-ferredip`, rama `main`. |
| `npm run build` | **No puede correr en CI sin infraestructura**: el prerender consulta PostgreSQL y el correo requiere `RESEND_API_KEY`. Queda fuera. |
| `npm run lint` | Puede tener errores preexistentes; **no** se incluye como paso bloqueante ni se corrigen esos errores. |
| Typecheck | Sí puede correr limpio con `next typegen && tsc --noEmit`: `next typegen` genera `next-env.d.ts` y `.next/types/*` sin build completo, sin `.env` ni base de datos. |
| Pruebas | No hay ninguna. `tsx` ya está en `package-lock.json` como transitiva (`4.22.3`), pero no declarado en `package.json`. |
| Utilidades puras en `src/utils/` | `formatPrice.ts`, `gtm.ts` (helpers puros; `pushEcommerce` solo toca `window` si existe), `slugify.ts`. `orderSnapshot.ts` usa `window.localStorage` con guarda para Node; `fotos.ts` lee `process.env.NEXT_PUBLIC_CDN_URL` y el manifiesto JSON, así que no es pura y queda fuera de las pruebas. |
| Utilidades de Dipemsa ausentes | No existen `src/utils/aplicarDescuento.ts`, `src/utils/formatDate.ts`, `src/utils/ordenarVariantes.ts` ni `src/config/descuentos.ts`. No se crean en este spec. |

### Node, CI y Railway (Railpack)

Railpack determina la versión de Node con esta prioridad:

1. Variable `RAILPACK_NODE_VERSION`
2. `devEngines.runtime` en `package.json`
3. `engines.node` en `package.json`
4. `.nvmrc`
5. `.node-version`
6. `mise.toml` / `.tool-versions`
7. `lts` por defecto

En el servicio `next-ferredip` de Railway no existe la variable `RAILPACK_NODE_VERSION` y el repo no tiene `engines` ni `devEngines`, así que al agregar `.nvmrc` con `24.22.1`, **Railpack lo leerá en el siguiente deploy** y usará Node `24.22.1`, la misma versión que local y CI. No se agrega `engines` porque no es necesario y además tiene menor prioridad que `.nvmrc` en Railpack. El deploy de Railway no se modifica en este spec.

### Cómo funciona el pipeline

| Pieza | Qué hace en este repo |
| --- | --- |
| Workflow | `.github/workflows/ci.yml`, nombre visible `CI`. |
| Disparadores | `pull_request` hacia `main`, `push` a `main` y `workflow_dispatch` (botón manual en Actions; aparece cuando el workflow ya está en la rama por defecto). |
| Job | Único job `calidad`, nombre visible `Typecheck y pruebas`, en `ubuntu-latest`, `timeout-minutes: 10`, `env: TZ: UTC`. |
| Pasos | En orden: `actions/checkout@v7`, `actions/setup-node@v7` con `node-version-file: .nvmrc` y `cache: npm`, `npm ci`, `npm run typecheck`, `npm test`. |
| Permisos y concurrencia | `permissions: contents: read`; `concurrency: ci-${{ github.workflow }}-${{ github.ref }}` con `cancel-in-progress: true`. |
| Secretos | Ninguno. El workflow no referencia `secrets.*` ni variables de entorno de la aplicación; funciona igual en PRs de forks. |
| Badge | Imagen pública del último run en `README.md`, enlazada a la página del workflow. |

Las actions por tag mayor `@v7` se verificaron contra los tags publicados de `actions/checkout` y `actions/setup-node` el 2026-12-21.

## Alcance

**Dentro:**

- Crear una rama nueva (sugerida `spec-19-ci-github-actions`) y trabajar en ella.
- Crear `.nvmrc` con la versión exacta local `24.22.1`.
- Crear `.github/workflows/ci.yml` según el YAML de *Modelo de datos*.
- En `package.json` y `package-lock.json`:
  - agregar `"typecheck": "next typegen && tsc --noEmit"`;
  - agregar `"test": "node --import tsx --test src/utils/*.test.ts"`;
  - declarar `tsx` en `devDependencies` con `npm install -D tsx@^4.22.3` (compatible con Node 24; el lock ya resuelve `tsx` `4.22.3`).
- Crear cuatro archivos de pruebas nuevas junto a las utilidades reales: `src/utils/formatPrice.test.ts`, `src/utils/gtm.test.ts`, `src/utils/slugify.test.ts` y `src/utils/orderSnapshot.test.ts`, con `node:test` y `node:assert/strict`, imports relativos (`./formatPrice`, etc.), sin Jest, Playwright ni Testing Library.
- Insertar el badge de CI en `README.md` inmediatamente debajo del título (línea 2), antes de la descripción y de `## 🚀 Tech Stack`, apuntando a `Chucho-Kun/next-ferredip`.
- Documentar en este spec que Railpack lee `.nvmrc` en el siguiente deploy.

**Fuera de alcance (para specs futuros):**

- Agregar `npm run build` o `npm run lint` al CI, o corregir errores preexistentes de ESLint.
- Agregar secretos, `DATABASE_URL`, `RESEND_API_KEY`, base de datos de prueba o variables de entorno de la app al workflow.
- Crear o modificar utilidades de aplicación en `src/` o `app/` (los únicos archivos nuevos en `src/` son los cuatro `*.test.ts`).
- Crear `aplicarDescuento.ts`, `formatDate.ts`, `ordenarVariantes.ts` o `src/config/descuentos.ts`: no existen en Ferredip y no son parte de este repo.
- Configurar Jest, Playwright, Testing Library, pruebas de componentes o pruebas E2E.
- Modificar el deploy de Railway, su builder, variables o la configuración de la base de datos.
- Dependabot, releases, changelogs, matrices de Node, `schedule` u otros workflows.
- Cambiar la protección de rama en GitHub; queda como paso manual opcional.
- Incluir en el PR los cambios ajenos que ya estén en el working tree (por ejemplo, el movimiento de specs 15–18 a `specs/implementados/`).

## Modelo de datos

No se toca la base de datos ni el schema de Drizzle. Los archivos nuevos/modificados son:

```text
.nvmrc                              (nuevo)
.github/workflows/ci.yml            (nuevo)
package.json                        (scripts y devDependency)
package-lock.json                   (actualizado por npm)
README.md                           (badge)
src/utils/formatPrice.test.ts       (nuevo)
src/utils/gtm.test.ts               (nuevo)
src/utils/slugify.test.ts           (nuevo)
src/utils/orderSnapshot.test.ts     (nuevo)
```

### `.nvmrc`

Contenido exacto (una línea, terminada en salto de línea):

```text
24.22.1
```

No se agrega `engines` a `package.json`.

### `package.json`

```json
{
  "scripts": {
    "typecheck": "next typegen && tsc --noEmit",
    "test": "node --import tsx --test src/utils/*.test.ts"
  },
  "devDependencies": {
    "tsx": "^4.22.3"
  }
}
```

El resto de scripts (`db:studio`, `import:csv`, `fotos:*`, `dev*`, `build`, `start`, `lint`) y dependencias quedan sin cambios. `package-lock.json` debe quedar sincronizado; la versión resuelta de `tsx` debe seguir siendo `4.22.3` (la que ya está en el lock como transitiva).

### `.github/workflows/ci.yml`

```yaml
name: CI

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  calidad:
    name: Typecheck y pruebas
    runs-on: ubuntu-latest
    timeout-minutes: 10
    env:
      TZ: UTC
    steps:
      - name: Descargar el repositorio
        uses: actions/checkout@v7

      - name: Configurar Node.js
        uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: npm

      - name: Instalar dependencias
        run: npm ci

      - name: Verificar tipos
        run: npm run typecheck

      - name: Ejecutar pruebas unitarias
        run: npm test
```

Notas:

- `TZ: UTC` a nivel de job hace explícito que las pruebas no dependen de la zona horaria del runner.
- No hay `secrets.*` ni variables de entorno de la aplicación en ninguna parte del archivo.
- Los pasos se ejecutan en el orden indicado y `actions/checkout@v7` / `actions/setup-node@v7` existen como tags mayores.

### Pruebas unitarias

Todas usan `node:test`, `node:assert/strict` e imports relativos. No tocan red, archivos, base de datos ni variables de entorno.

| Archivo | Módulo bajo prueba | Casos mínimos |
| --- | --- | --- |
| `src/utils/formatPrice.test.ts` | `parsePrecio`, `formatMoney`, `formatPrecio`, `totalxcantidad` de `./formatPrice` | `parsePrecio('$1,234.56')` → `1234.56`; `parsePrecio('')` y `parsePrecio('n/a')` → `0`; `formatMoney(1234.56)` → `"1,234.56"`; `formatMoney(88.2)` → `"88.20"`; `formatPrecio('$1234.56')` → `"1,234.56"`; `totalxcantidad('$88.24', 3)` → `"264.72"`. Se pueden cubrir además `null`/`undefined` → `0` en `parsePrecio`, porque la firma de Ferredip los acepta. |
| `src/utils/gtm.test.ts` | Helpers puros de `./gtm`: `round2`, `toGA4Item`, `itemsValue`, `taxFromSubtotal`, `paymentTypeLabel` | `round2(1.005)` → `1.01`; `taxFromSubtotal(116)` → `16`; `toGA4Item({ id: '1', descripcion: 'Llave \| 5mm', precio: '$88.24', marca: 'Truper', categoria: 'Herramientas' })` devuelve `item_name: 'Llave'`, `item_variant: '5mm'`, `price: 88.24`, `quantity: 1`; con `titulo` usa ese título directo; `itemsValue` suma `price * quantity` redondeado a 2 decimales; `paymentTypeLabel('creditCard')` → `'Tarjeta de crédito'` y un tipo desconocido devuelve el mismo string. |
| `src/utils/slugify.test.ts` | `slugify` de `./slugify` | `slugify('Cempanel \| 1/4"')` → `'cempanel-1-4'`; `slugify('Cempánel, Tablaroca')` → `'cempanel'` (corta en la coma); `slugify('  Tornillo   #8 1/2"  ')` → `'tornillo-no8-1-2'`; `slugify('Pintura 100% acrílica')` → `'pintura-100-acrilica'`; `slugify('A/B')` → `'a-b'`. |
| `src/utils/orderSnapshot.test.ts` | `saveOrderSnapshot`, `readOrderSnapshot`, `clearOrderSnapshot`, `wasPurchaseSent`, `markPurchaseSent` de `./orderSnapshot` | Sin `window` (entorno Node): `readOrderSnapshot()` → `null`, `wasPurchaseSent('x')` → `false`, y las funciones de escritura no lanzan. Con un `window.localStorage` falso en memoria: guardar y leer el snapshot devuelve el mismo objeto; `clearOrderSnapshot()` lo elimina; `markPurchaseSent` registra IDs y conserva como máximo los últimos 20 (`wasPurchaseSent` deja de encontrar el primero al superar 20). El stub es solo un objeto en memoria; no usa archivos, red, DB ni env, y se restaura/elimina en `afterEach`. |

`src/utils/fotos.ts` no se prueba: depende de `process.env.NEXT_PUBLIC_CDN_URL` y del manifiesto JSON, por lo que no cumple la regla de utilidad pura sin variables de entorno. Las utilidades equivalentes de `next-dipemsa-web` que no existen en Ferredip no se agregan ni se simulan.

### Badge en `README.md`

Insertar inmediatamente debajo del título (`# ECommerce Platform NEXT / REACT / TypeScript`), antes de la descripción y de `## 🚀 Tech Stack`:

```markdown
[![CI](https://github.com/Chucho-Kun/next-ferredip/actions/workflows/ci.yml/badge.svg)](https://github.com/Chucho-Kun/next-ferredip/actions/workflows/ci.yml)
```

## Plan de implementación

1. **Crear la rama y fijar Node.** Crear una rama nueva (p. ej. `git switch -c spec-19-ci-github-actions`) y crear `.nvmrc` con `24.22.1` (salida actual de `node -v`). No agregar `engines`.
   *Verificación:* `cat .nvmrc` muestra `24.22.1`; `node -v` coincide; `package.json` no tiene `engines`.

2. **Actualizar `package.json` y el lock.** Ejecutar `npm install -D tsx@^4.22.3`, agregar los scripts `typecheck` y `test` sin tocar los demás.
   *Verificación:* `package.json` y `package-lock.json` coinciden; `npm ls tsx` muestra `tsx@4.22.3`; `npm ci` termina en 0 en una copia limpia.

3. **Crear `src/utils/formatPrice.test.ts` y `src/utils/gtm.test.ts`.** Cubrir los casos de la tabla con `describe`/`test` de `node:test` y `assert` de `node:assert/strict`.
   *Verificación:* `npm test` ejecuta ambos archivos y termina en 0.

4. **Crear `src/utils/slugify.test.ts` y `src/utils/orderSnapshot.test.ts`.** Cubrir los casos de la tabla; en `orderSnapshot.test.ts` guardar el descriptor original de `globalThis.window` (si existe), instalar un stub en memoria de `window.localStorage` en las pruebas que lo necesiten y restaurar/eliminar el original en `afterEach`.
   *Verificación:* `npm test` ejecuta los cuatro archivos y termina en 0; ejecutarlo dos veces seguidas da el mismo resultado.

5. **Crear `.github/workflows/ci.yml`.** Copiar el YAML de *Modelo de datos*, con `node-version-file: .nvmrc` y sin secretos.
   *Verificación:* el YAML es válido (sin tabs, indentación correcta), `grep -R "secrets\\." .github/workflows/ci.yml` no devuelve nada y los pasos aparecen en el orden exigido.

6. **Agregar el badge al `README.md`.** Insertar la línea exacta inmediatamente debajo del título, antes de la descripción y de `## 🚀 Tech Stack`.
   *Verificación:* el badge apunta a `https://github.com/Chucho-Kun/next-ferredip/actions/workflows/ci.yml`.

7. **Ejecutar la verificación local completa.**
   - `npm test`
   - `TZ=UTC npm test`
   - `TZ=America/Mexico_City npm test`
   - `npm run typecheck`
   - `npx eslint src/utils/*.test.ts`
   *Verificación:* todos terminan en 0.

8. **Verificar en copia limpia.** Crear una copia temporal del working tree (incluidos los archivos nuevos aún sin commit) excluyendo `node_modules`, `.next`, `next-env.d.ts`, `.env`, `fotos-truper`, `tsconfig.tsbuildinfo` y `.git`, y correr allí `npm ci && npm run typecheck && npm test`:

   ```bash
   tmpdir="$(mktemp -d)"
   rsync -a \
     --exclude node_modules \
     --exclude .next \
     --exclude next-env.d.ts \
     --exclude .env \
     --exclude fotos-truper \
     --exclude tsconfig.tsbuildinfo \
     --exclude .git \
     ./ "$tmpdir/"
   (cd "$tmpdir" && npm ci && npm run typecheck && npm test)
   ```

   Alternativa equivalente después de commitear: `git archive HEAD | tar -x -C "$tmpdir"`.
   *Verificación:* los tres comandos terminan en 0 solo con `package.json`/`package-lock.json`, sin `DATABASE_URL` ni `RESEND_API_KEY`.

9. **Cerrar y documentar.** Revisar `git diff` para confirmar que no se tocó `app/`, ni `src/` fuera de los cuatro tests, ni Railway/BD. Resumir archivos, comandos y resultados; dejar pendientes los pasos manuales de GitHub.
   *Verificación:* el diff solo contiene los archivos listados en *Modelo de datos* (sin mezclar cambios ajenos del working tree).

## Criterios de aceptación

- [ ] Existe `.github/workflows/ci.yml` con nombre `CI`, disparadores `pull_request` hacia `main`, `push` a `main` y `workflow_dispatch`.
- [ ] El workflow corre en `ubuntu-latest`, con `permissions: contents: read`, `concurrency` con `cancel-in-progress: true`, `timeout-minutes: 10`, `env: TZ: UTC`, `cache: npm` y `node-version-file: .nvmrc`.
- [ ] Los pasos ejecutan en orden `actions/checkout@v7`, `actions/setup-node@v7`, `npm ci`, `npm run typecheck` y `npm test`.
- [ ] El workflow no referencia ningún `secrets.*` ni variables de entorno de la aplicación, y no incluye `npm run build` ni `npm run lint`.
- [ ] `.nvmrc` contiene exactamente `24.22.1`; no se agregó `engines` a `package.json`.
- [ ] `package.json` define `"typecheck": "next typegen && tsc --noEmit"` y `"test": "node --import tsx --test src/utils/*.test.ts"`, y declara `tsx` (`^4.22.3`) en `devDependencies`.
- [ ] `package-lock.json` está sincronizado con `package.json`: `npm ci` termina en 0 desde una copia limpia.
- [ ] Existen los cuatro archivos de prueba indicados y `npm test` termina en 0 ejecutándolos todos.
- [ ] `TZ=UTC npm test` y `TZ=America/Mexico_City npm test` terminan en 0 con los mismos resultados.
- [ ] `npm run typecheck` termina en 0 en una copia limpia sin `.next`, `next-env.d.ts`, `.env` ni base de datos.
- [ ] `npx eslint src/utils/*.test.ts` termina en 0.
- [ ] El `README.md` muestra el badge `CI` debajo del título, enlazado a `https://github.com/Chucho-Kun/next-ferredip/actions/workflows/ci.yml`.
- [ ] En GitHub, un PR hacia `main` muestra el check `Typecheck y pruebas` en verde y un fallo de typecheck o de tests lo pone en rojo.
- [ ] Después del merge a `main`, `workflow_dispatch` permite lanzar el workflow manualmente desde *Actions → CI → Run workflow* y termina en verde.
- [ ] Ningún archivo de `app/` ni de `src/` fuera de los cuatro `src/utils/*.test.ts` fue modificado; no se agregaron secretos, base de datos de prueba, configuraciones de Jest/Playwright/Testing Library ni cambios a Railway.
- [ ] Queda documentado que Railway usa Railpack para `next-ferredip` y que leerá `.nvmrc` en el siguiente deploy (sin modificar la configuración de Railway).

## Decisiones

- **Sí: `.nvmrc` con `24.22.1` y `node-version-file`.** Es la versión local exacta; GitHub Actions la lee con `setup-node` y Railpack la lee en el siguiente deploy (no hay `RAILPACK_NODE_VERSION` ni `engines` que tengan prioridad). Así local, CI y Railway quedan alineados sin duplicar la versión en `package.json`.
- **No: agregar `engines` a `package.json`.** No es necesario porque `.nvmrc` ya es la fuente única y Railpack lo lee; además `engines.node` tiene prioridad sobre `.nvmrc` y podría desincronizarse.
- **Sí: `next typegen && tsc --noEmit` como typecheck.** `next typegen` genera los tipos de rutas (`next-env.d.ts`, `.next/types/*`) sin build completo ni acceso a DB/env; `npm run build` no es viable en CI por el prerender con base de datos y `RESEND_API_KEY`.
- **No: `npm run lint` en CI.** Puede tener errores preexistentes; incluirlo bloquearía el pipeline desde el primer día y mezclaría dos trabajos. La verificación de este spec solo corre ESLint sobre los tests nuevos.
- **Sí: `node:test` + `tsx` en vez de Jest/Playwright/Testing Library.** No requiere configuración adicional y `tsx` ya está en el lock (`4.22.3`); se declara explícito en `devDependencies` para no depender de una transitiva.
- **Sí (opción A): adaptar las pruebas a las utilidades reales de Ferredip manteniendo cuatro archivos.** Solo `formatPrice` existe igual que en Dipemsa; se cubren también `gtm` y `slugify` (puras) y `orderSnapshot` (con stub en memoria de `window.localStorage`, sin archivos/red/DB/env). No se crean `aplicarDescuento`, `formatDate` ni `ordenarVariantes` porque son funcionalidades de Dipemsa que Ferredip no tiene.
- **Sí: `orderSnapshot.test.ts` con stub en memoria, no solo la rama sin `window`.** Cubre guardar/leer/limpiar el snapshot y el tope de 20 IDs; no requiere jsdom ni Testing Library. El stub se restaura/elimina en `afterEach` para no filtrar estado global.
- **No: probar `fotos.ts`.** Depende de `NEXT_PUBLIC_CDN_URL` y del manifiesto JSON; no cumple la regla de no tocar variables de entorno ni es una utilidad pura.
- **Sí: job único con `npm ci` → typecheck → tests.** No hay pasos independientes que justifiquen paralelizar; la caché de npm reduce el tiempo.
- **Sí: actions por tag mayor `@v7`.** Se verificó que los tags `v7` existen en `actions/checkout` y `actions/setup-node`; es legible y suficiente. Fijar por SHA queda para un spec futuro si se quiere inmutabilidad total.
- **Sí: badge apuntando a `Chucho-Kun/next-ferredip`.** Es el remoto real del repo (`git remote -v`).
- **No: tocar Railway, la base de datos, la protección de rama ni el working tree ajeno.** Railway ya usa Railpack y leerá `.nvmrc`; la protección de rama es configuración manual de GitHub; los movimientos de specs 15–18 ya presentes en el working tree no forman parte de este PR.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `orderSnapshot.test.ts` deja `globalThis.window` modificado y contamina otras pruebas | Guardar/eliminar el `window` original en `afterEach`; `node:test` ejecuta cada archivo en su propio proceso. |
| El formato de `formatMoney` o los textos de `paymentTypeLabel` cambian con una versión de Node/ICU | Se fija Node `24.22.1` en `.nvmrc` y `TZ: UTC` en el job; los asserts usan strings exactos conocidos. |
| `package.json` y `package-lock.json` se desincronizan al agregar `tsx` | Se instala con `npm install -D tsx@^4.22.3` y se verifica con `npm ci` desde una copia limpia. |
| El workflow no bloquea el merge ni el deploy de Railway | El check se ve en el PR; exigirlo en la protección de `main` es paso manual opcional. El servicio `next-ferredip` tiene `checkSuites: false`, así que Railway no espera al CI; este spec no cambia esa configuración. |
| Los tags mayores `@v7` son móviles | Aceptado; un spec futuro puede fijarlos por SHA de commit. |
| El siguiente deploy de Railway no usa la versión esperada si alguien define `RAILPACK_NODE_VERSION` o `engines` | Se verificó que hoy no existen; `.nvmrc` es la fuente única y se documenta en este spec. |
| El `README.md` o el working tree tienen cambios ajenos | El plan revisa `git diff` y separa el PR de los cambios de specs ya existentes. |

## Lo que **no** está en este spec

- Agregar `npm run build` o `npm run lint` al CI, o corregir errores preexistentes de ESLint.
- Secretos, `DATABASE_URL`, `RESEND_API_KEY`, base de datos de prueba o variables de entorno de la aplicación.
- Crear o modificar código de `app/` o de `src/` fuera de los cuatro `*.test.ts` nuevos.
- Crear utilidades de descuentos, fechas u ordenamiento de variantes propias de `next-dipemsa-web`.
- Configurar Jest, Playwright, Testing Library, pruebas de componentes o E2E.
- Cambios al deploy de Railway, builder, variables o base de datos.
- Dependabot, releases, changelogs, matrices de Node, workflows adicionales o cambios a la protección de rama.
- Corregir la discrepancia de datos o lógica de aplicación que no sea necesaria para las pruebas.

## Pasos manuales pendientes en GitHub / Railway

1. Empujar la rama nueva y abrir un PR hacia `main`; confirmar que aparece el check `Typecheck y pruebas` y termina en verde.
2. Hacer merge a `main`; verificar que el push a `main` ejecuta el workflow y que el badge del README se actualiza.
3. Con el workflow ya en `main`, lanzar manualmente *Actions → CI → Run workflow* (`workflow_dispatch`) y confirmar que termina en verde.
4. Opcional: en *Settings → Branches/Rules* de `main`, marcar *Require status checks to pass before merging* y seleccionar `Typecheck y pruebas` (no se automatiza en este spec).
5. En el siguiente deploy de Railway, revisar en los logs de build de `next-ferredip` que Railpack usó Node `24.22.1` (tomado de `.nvmrc`).
