'use strict';

/**
 * @fileoverview ESLint custom rule: no-dev-version
 *
 * Detecta versiones con el patrón `.dev.<número>` en las dependencias
 * definidas en package.json.
 *
 * Contexto: Verdaccio gestiona la sincronización de versiones con Artefactory.
 * Una versión con `.dev.<número>` indica un artefacto de desarrollo local
 * que no debe llegar al repositorio remoto.
 *
 * Ejemplo de versión inválida: "1.2.3.dev.1698765432123"
 */

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description:
        'Prohíbe versiones con sufijo .dev.<número> en las dependencias del package.json. ' +
        'Estas versiones son artefactos de desarrollo local no válidos para publicar.',
      category: 'Versioning',
      recommended: true,
      url: 'https://github.com/your-org/your-lib/blob/main/docs/eslint-rules/no-dev-version.md',
    },
    messages: {
      devVersionFound:
        '[no-dev-version] La dependencia "{{dep}}" tiene una versión no válida: "{{version}}". ' +
        'Las versiones con sufijo .dev.<número> son artefactos de desarrollo local y no deben ' +
        'estar presentes al hacer push. Reemplázala por una versión estable gestionada por Verdaccio.',
    },
    schema: [
      {
        type: 'object',
        properties: {
          /**
           * Grupos de dependencias del package.json a inspeccionar.
           * Por defecto se comprueban todos.
           */
          dependencyFields: {
            type: 'array',
            items: { type: 'string' },
            uniqueItems: true,
            default: [
              'dependencies',
              'devDependencies',
              'peerDependencies',
              'optionalDependencies',
            ],
          },
        },
        additionalProperties: false,
      },
    ],
  },

  create(context) {
    // Esta rule solo aplica sobre package.json
    const filename = context.getFilename();
    if (!filename.endsWith('package.json')) {
      return {};
    }

    const options = context.options[0] || {};
    const dependencyFields = options.dependencyFields || [
      'dependencies',
      'devDependencies',
      'peerDependencies',
      'optionalDependencies',
    ];

    /**
     * Patrón que identifica versiones no válidas.
     * Ejemplos que matchan:
     *   "1.0.0.dev.1698765432123"
     *   "2.3.1.dev.0"
     *   "^1.0.0.dev.123456" (con range prefix)
     *   "~2.0.0.dev.9999"
     */
    const DEV_VERSION_PATTERN = /\.dev\.?\d+/;

    return {
      // El parser jsonc-eslint-parser expone el AST del JSON
      // Jerarquía real: Program > JSONExpressionStatement > JSONObjectExpression (root)
      //   > JSONProperty (key=dependencies) > JSONObjectExpression > JSONProperty (key=dep) ← node
      JSONProperty(node) {
        const parentObject = node.parent;           // JSONObjectExpression (deps value)
        const fieldNode = parentObject?.parent;     // JSONProperty ("dependencies": {...})
        const rootObject = fieldNode?.parent;       // JSONObjectExpression (root)
        const statement = rootObject?.parent;       // JSONExpressionStatement

        // Solo procesamos deps del objeto raíz del package.json
        if (
          !statement ||
          statement.type !== 'JSONExpressionStatement' ||
          statement.parent?.type !== 'Program'
        ) {
          return;
        }

        if (!fieldNode || fieldNode.type !== 'JSONProperty') return;

        const fieldName =
          fieldNode.key?.value ?? fieldNode.key?.name ?? String(fieldNode.key?.raw ?? '');

        if (!dependencyFields.includes(fieldName)) return;

        // node es cada par clave/valor dentro de dependencies, etc.
        const depName =
          node.key?.value ?? node.key?.name ?? String(node.key?.raw ?? '');
        const versionNode = node.value;

        if (!versionNode || versionNode.type !== 'JSONLiteral') return;

        const version = String(versionNode.value);

        if (DEV_VERSION_PATTERN.test(version)) {
          context.report({
            node: versionNode,
            messageId: 'devVersionFound',
            data: {
              dep: depName,
              version,
            },
          });
        }
      },
    };
  },
};
