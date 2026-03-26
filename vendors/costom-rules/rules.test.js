'use strict';

const { RuleTester } = require('eslint');
const noDevVersion = require('../lib/rules/no-dev-version');
const noLocalhostInLock = require('../lib/rules/no-localhost-in-lock');

// jsonc-eslint-parser permite parsear JSON como AST para ESLint
const parser = require.resolve('jsonc-eslint-parser');

const tester = new RuleTester({
  parser,
});

// ─────────────────────────────────────────────
// Tests: no-dev-version (package.json)
// ─────────────────────────────────────────────
tester.run('no-dev-version', noDevVersion, {
  valid: [
    // Versiones semver estándar — todas válidas
    {
      filename: 'package.json',
      code: JSON.stringify({
        dependencies: {
          'my-lib': '1.0.0',
          'other-lib': '^2.3.1',
          'corp-ui': '~3.0.0-beta.1',
        },
      }),
    },
    // Sin sección de dependencias
    {
      filename: 'package.json',
      code: JSON.stringify({ name: 'my-app', version: '1.0.0' }),
    },
    // Archivo que NO es package.json — la rule no aplica
    {
      filename: 'other.json',
      code: JSON.stringify({
        dependencies: { 'my-lib': '1.0.0.dev.123456' },
      }),
    },
  ],

  invalid: [
    // .dev.<número> en dependencies
    {
      filename: 'package.json',
      code: JSON.stringify({
        dependencies: {
          'corp-button': '2.1.0.dev.1698765432123',
        },
      }),
      errors: [
        {
          messageId: 'devVersionFound',
          data: {
            dep: 'corp-button',
            version: '2.1.0.dev.1698765432123',
          },
        },
      ],
    },
    // .dev.<número> en devDependencies
    {
      filename: 'package.json',
      code: JSON.stringify({
        devDependencies: {
          'corp-utils': '0.9.1.dev.0',
        },
      }),
      errors: [
        {
          messageId: 'devVersionFound',
          data: { dep: 'corp-utils', version: '0.9.1.dev.0' },
        },
      ],
    },
    // Múltiples dependencias inválidas en distintos grupos
    {
      filename: 'package.json',
      code: JSON.stringify({
        dependencies: {
          'lib-a': '1.0.0',
          'lib-b': '2.0.0.dev.1234567890',
        },
        peerDependencies: {
          'lib-c': '3.0.0.dev.9999',
        },
      }),
      errors: [
        {
          messageId: 'devVersionFound',
          data: { dep: 'lib-b', version: '2.0.0.dev.1234567890' },
        },
        {
          messageId: 'devVersionFound',
          data: { dep: 'lib-c', version: '3.0.0.dev.9999' },
        },
      ],
    },
  ],
});

// ─────────────────────────────────────────────
// Tests: no-localhost-in-lock (package-lock.json)
// ─────────────────────────────────────────────
tester.run('no-localhost-in-lock', noLocalhostInLock, {
  valid: [
    // URL apuntando al registry corporativo — válido
    {
      filename: 'package-lock.json',
      code: JSON.stringify({
        lockfileVersion: 2,
        packages: {
          'node_modules/corp-button': {
            version: '2.1.0',
            resolved:
              'https://verdaccio.corp.example.com/corp-button/-/corp-button-2.1.0.tgz',
            integrity: 'sha512-abc123==',
          },
        },
      }),
    },
    // Sin campo "resolved" — no hay nada que verificar
    {
      filename: 'package-lock.json',
      code: JSON.stringify({
        lockfileVersion: 2,
        packages: {
          'node_modules/corp-utils': {
            version: '1.0.0',
          },
        },
      }),
    },
    // Archivo que NO es package-lock.json — la rule no aplica
    {
      filename: 'package.json',
      code: JSON.stringify({
        resolved: 'http://localhost:4873/my-pkg/-/my-pkg-1.0.0.tgz',
      }),
    },
  ],

  invalid: [
    // localhost con puerto de Verdaccio local
    {
      filename: 'package-lock.json',
      code: JSON.stringify({
        lockfileVersion: 2,
        packages: {
          'node_modules/corp-button': {
            version: '2.1.0',
            resolved:
              'http://localhost:4873/corp-button/-/corp-button-2.1.0.tgz',
            integrity: 'sha512-abc123==',
          },
        },
      }),
      errors: [
        {
          messageId: 'localhostUrlFound',
          data: {
            dep: 'corp-button',
            version: '2.1.0',
            url: 'http://localhost:4873/corp-button/-/corp-button-2.1.0.tgz',
          },
        },
      ],
    },
    // localhost sin puerto
    {
      filename: 'package-lock.json',
      code: JSON.stringify({
        lockfileVersion: 2,
        packages: {
          'node_modules/my-pkg': {
            version: '1.0.0',
            resolved: 'https://localhost/my-pkg/-/my-pkg-1.0.0.tgz',
          },
        },
      }),
      errors: [
        {
          messageId: 'localhostUrlFound',
          data: {
            dep: 'my-pkg',
            version: '1.0.0',
            url: 'https://localhost/my-pkg/-/my-pkg-1.0.0.tgz',
          },
        },
      ],
    },
    // Múltiples paquetes con localhost
    {
      filename: 'package-lock.json',
      code: JSON.stringify({
        lockfileVersion: 2,
        packages: {
          'node_modules/pkg-a': {
            version: '1.0.0',
            resolved: 'http://localhost:4873/pkg-a/-/pkg-a-1.0.0.tgz',
          },
          'node_modules/pkg-b': {
            version: '2.0.0',
            resolved: 'http://localhost:4873/pkg-b/-/pkg-b-2.0.0.tgz',
          },
        },
      }),
      errors: [
        { messageId: 'localhostUrlFound' },
        { messageId: 'localhostUrlFound' },
      ],
    },
  ],
});

console.log('✅ Todos los tests han pasado correctamente.');
