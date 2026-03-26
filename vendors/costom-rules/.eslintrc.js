// .eslintrc.js — Configuración para los proyectos consumidores de la librería corporativa
// Extiende la configuración recomendada del plugin de versioning

'use strict';

module.exports = {
  // Extiende la config recomendada que ya incluye los overrides
  // para package.json y package-lock.json con el parser correcto
  extends: ['plugin:@your-org/versioning/recommended'],

  // Alternativamente, si se prefiere configuración explícita sin "extends":
  //
  // plugins: ['@your-org/versioning'],
  // overrides: [
  //   {
  //     files: ['package.json'],
  //     parser: 'jsonc-eslint-parser',
  //     rules: {
  //       '@your-org/versioning/no-dev-version': 'error',
  //     },
  //   },
  //   {
  //     files: ['package-lock.json'],
  //     parser: 'jsonc-eslint-parser',
  //     rules: {
  //       '@your-org/versioning/no-localhost-in-lock': 'error',
  //     },
  //   },
  // ],
};
