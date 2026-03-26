'use strict';

/**
 * Plugin ESLint de la librería front corporativa.
 * Expone las rules de validación de versiones y lockfile.
 */
module.exports = {
  rules: {
    'no-dev-version': require('./rules/no-dev-version'),
    'no-localhost-in-lock': require('./rules/no-localhost-in-lock'),
  },

  /**
   * Configuración recomendada lista para extender.
   *
   * Uso en el proyecto consumidor (.eslintrc.js):
   *   extends: ['plugin:@your-org/versioning/recommended']
   */
  configs: {
    recommended: {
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
    },
  },
};
