# @your-org/eslint-plugin-versioning

Plugin ESLint corporativo con reglas de validación de versiones para entornos gestionados con **Verdaccio** + **Artefactory**.

---

## Reglas incluidas

### `no-dev-version` — `package.json`

Detecta dependencias cuya versión contiene el sufijo `.dev.<número>`.

| Ejemplo inválido | Motivo |
|---|---|
| `"corp-button": "2.1.0.dev.1698765432123"` | Versión de artefacto local, no publicable |
| `"corp-utils": "0.9.1.dev.0"` | Idem |

**Error reportado:**
```
[no-dev-version] La dependencia "corp-button" tiene una versión no válida: "2.1.0.dev.1698765432123".
Las versiones con sufijo .dev.<número> son artefactos de desarrollo local y no deben
estar presentes al hacer push. Reemplázala por una versión estable gestionada por Verdaccio.
```

---

### `no-localhost-in-lock` — `package-lock.json`

Detecta entradas en `package-lock.json` cuyo campo `resolved` apunta a `localhost`.

| Ejemplo inválido | Motivo |
|---|---|
| `"resolved": "http://localhost:4873/corp-button/-/corp-button-2.1.0.tgz"` | Registry local de Verdaccio |
| `"resolved": "https://localhost/my-pkg/-/my-pkg-1.0.0.tgz"` | Registry local sin puerto |

**Error reportado:**
```
[no-localhost-in-lock] La dependencia "corp-button" (versión 2.1.0) contiene una URL
apuntando a localhost: "http://localhost:4873/corp-button/-/corp-button-2.1.0.tgz".
Las URLs de tipo localhost no son válidas en el repositorio remoto.
Regenera el package-lock.json apuntando al registry oficial de Verdaccio.
```

---

## Instalación

```bash
npm install --save-dev @your-org/eslint-plugin-versioning jsonc-eslint-parser
```

> `jsonc-eslint-parser` es necesario para que ESLint pueda parsear archivos `.json` como AST.

---

## Configuración

### Opción A — Configuración recomendada (más sencilla)

```js
// .eslintrc.js
module.exports = {
  extends: ['plugin:@your-org/versioning/recommended'],
};
```

La configuración `recommended` ya incluye los `overrides` necesarios para aplicar cada rule solo al archivo correspondiente con el parser correcto.

### Opción B — Configuración explícita

```js
// .eslintrc.js
module.exports = {
  plugins: ['@your-org/versioning'],
  overrides: [
    {
      files: ['package.json'],
      parser: 'jsonc-eslint-parser',
      rules: {
        '@your-org/versioning/no-dev-version': 'error',
      },
    },
    {
      files: ['package-lock.json'],
      parser: 'jsonc-eslint-parser',
      rules: {
        '@your-org/versioning/no-localhost-in-lock': 'error',
      },
    },
  ],
};
```

---

## Hook pre-push con Husky

Las reglas se deben disparar **antes de hacer push** al repositorio remoto. Para ello se usa [Husky](https://typicode.github.io/husky/).

### Instalación de Husky

```bash
npm install --save-dev husky
npx husky install
```

Añade en `package.json`:

```json
{
  "scripts": {
    "prepare": "husky install"
  }
}
```

### Crear el hook

```bash
npx husky add .husky/pre-push "npm run lint:versioning"
```

Y en `package.json`, añade el script:

```json
{
  "scripts": {
    "lint:versioning": "eslint --ext .json package.json package-lock.json"
  }
}
```

El hook en `.husky/pre-push` queda así:

```sh
#!/usr/bin/env sh
. "$(dirname -- "$0")/_/husky.sh"

echo "🔍 [pre-push] Validando versiones en package.json y package-lock.json..."

npm run lint:versioning

if [ $? -ne 0 ]; then
  echo "❌ Corrige los errores de versioning antes de hacer push."
  exit 1
fi

echo "✅ Validación superada."
```

---

## Opciones avanzadas

### `no-dev-version` — campos inspeccionados

Por defecto inspecciona: `dependencies`, `devDependencies`, `peerDependencies`, `optionalDependencies`.

Se puede restringir:

```js
rules: {
  '@your-org/versioning/no-dev-version': ['error', {
    dependencyFields: ['dependencies', 'devDependencies'],
  }],
}
```

### `no-localhost-in-lock` — campos de URL inspeccionados

Por defecto inspecciona el campo `resolved`. Se puede ampliar:

```js
rules: {
  '@your-org/versioning/no-localhost-in-lock': ['error', {
    urlFields: ['resolved', 'bundled'],
  }],
}
```

---

## Desarrollo y tests

```bash
# Instalar dependencias del plugin
npm install

# Ejecutar tests (RuleTester de ESLint)
npm test
```

---

## Estructura del proyecto

```
eslint-plugin-versioning/
├── lib/
│   ├── index.js                  # Punto de entrada del plugin
│   └── rules/
│       ├── no-dev-version.js     # Rule para package.json
│       └── no-localhost-in-lock.js # Rule para package-lock.json
├── tests/
│   └── rules.test.js             # Tests con RuleTester
├── .husky/
│   └── pre-push                  # Hook de Git
├── .eslintrc.js                  # Config de ejemplo para proyectos consumidores
└── package.json
```
