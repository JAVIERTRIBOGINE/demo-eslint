'use strict';

/**
 * @fileoverview ESLint custom rule: no-localhost-in-lock
 *
 * Detecta URLs que contengan "localhost" en cualquier dependencia definida
 * en package-lock.json.
 *
 * Contexto: Verdaccio puede estar configurado temporalmente apuntando a un
 * registry local (localhost) durante el desarrollo. Si ese estado llega al
 * repositorio remoto, los pipelines de CI/CD fallarán al intentar resolver
 * paquetes desde una dirección inaccesible.
 *
 * Ejemplo de URL inválida: "http://localhost:4873/my-package/-/my-package-1.0.0.tgz"
 */

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Prohíbe URLs que apunten a localhost en las dependencias de package-lock.json. ' +
        'Indica que Verdaccio u otro registry local está referenciado, lo que romperá ' +
        'la resolución de paquetes en entornos remotos (CI/CD, otros desarrolladores).',
      category: 'Versioning',
      recommended: true,
      url: 'https://github.com/your-org/your-lib/blob/main/docs/eslint-rules/no-localhost-in-lock.md',
    },
    messages: {
      localhostUrlFound:
        '[no-localhost-in-lock] La dependencia "{{dep}}" (versión {{version}}) contiene una URL ' +
        'apuntando a localhost: "{{url}}". Las URLs de tipo localhost no son válidas en el ' +
        'repositorio remoto. Regenera el package-lock.json apuntando al registry oficial de Verdaccio.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          /**
           * Campos dentro de cada entrada de dependencia que se inspeccionan
           * en busca de URLs con localhost.
           * En npm lockfile v2/v3, la URL de descarga suele estar en "resolved".
           */
          urlFields: {
            type: 'array',
            items: { type: 'string' },
            uniqueItems: true,
            default: ['resolved'],
          },
        },
        additionalProperties: false,
      },
    ],
  },

  create(context) {
    // Esta rule solo aplica sobre package-lock.json
    const filename = context.getFilename();
    if (!filename.endsWith('package-lock.json')) {
      return {};
    }

    const options = context.options[0] || {};
    const urlFields = options.urlFields || ['resolved'];

    /**
     * Detecta "localhost" con cualquier puerto opcional.
     * Ejemplos que matchan:
     *   "http://localhost:4873/..."
     *   "https://localhost/..."
     *   "http://localhost:8080/..."
     *   "//localhost:4873/..."
     */
    const LOCALHOST_PATTERN = /localhost(:\d+)?/i;

    /**
     * Resuelve el nombre de la dependencia a partir del árbol de nodos JSON.
     * En lockfile v2/v3, la estructura es:
     *   "packages" > "node_modules/pkg-name" > { "resolved": "..." }
     * En lockfile v1:
     *   "dependencies" > "pkg-name" > { "resolved": "..." }
     */
    function resolveDependencyName(node) {
      try {
        // node es un JSONProperty (clave = urlField, p.ej. "resolved")
        // subimos: JSONObject > JSONProperty (nombre del paquete) > JSONObject > JSONProperty (campo padre)
        const pkgObject = node.parent; // JSONObject con todas las props del paquete
        const pkgProperty = pkgObject?.parent; // JSONProperty: key = nombre del paquete
        if (pkgProperty?.type === 'JSONProperty') {
          const raw = pkgProperty.key?.value ?? pkgProperty.key?.raw ?? '';
          // En lockfile v2, la key puede ser "node_modules/my-pkg" — extraemos solo el nombre
          return String(raw).replace(/^.*node_modules\//, '');
        }
      } catch (_) {
        // silencioso: fallback al valor vacío
      }
      return '<desconocido>';
    }

    /**
     * Resuelve la versión de la dependencia si está disponible en el mismo objeto.
     */
    function resolveVersion(node) {
      try {
        const pkgObject = node.parent;
        if (!pkgObject || pkgObject.type !== 'JSONObjectExpression') return '<desconocida>';
        const versionProp = pkgObject.properties?.find(
          (p) => (p.key?.value ?? p.key?.name) === 'version'
        );
        if (versionProp?.value?.type === 'JSONLiteral') {
          return String(versionProp.value.value);
        }
      } catch (_) {
        // silencioso
      }
      return '<desconocida>';
    }

    return {
      JSONProperty(node) {
        // Solo procesamos las keys que están en urlFields (por defecto: "resolved")
        const keyName = node.key?.value ?? node.key?.name ?? String(node.key?.raw ?? '');
        if (!urlFields.includes(keyName)) return;

        const valueNode = node.value;
        if (!valueNode || valueNode.type !== 'JSONLiteral') return;

        const url = String(valueNode.value);
        if (!LOCALHOST_PATTERN.test(url)) return;

        const depName = resolveDependencyName(node);
        const version = resolveVersion(node);

        context.report({
          node: valueNode,
          messageId: 'localhostUrlFound',
          data: {
            dep: depName,
            version,
            url,
          },
        });
      },
    };
  },
};
