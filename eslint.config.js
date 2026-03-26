// @ts-check
const eslint = require("@eslint/js");
const { defineConfig } = require("eslint/config");
const tseslint = require("typescript-eslint");
const angular = require("angular-eslint");
const jsoncParser = require("jsonc-eslint-parser");

const { adaptRule } = require("./vendors/costom-rules/compat");
const versioningPlugin = {
  rules: {
    "no-dev-version": adaptRule(require("./vendors/costom-rules/no-dev-version")),
    "no-localhost-in-lock": adaptRule(require("./vendors/costom-rules/no-localhost-in-lock")),
  },
};

module.exports = defineConfig([
  {
    files: ["**/*.ts"],
    extends: [
      eslint.configs.recommended,
      tseslint.configs.recommended,
      tseslint.configs.stylistic,
      angular.configs.tsRecommended,
    ],
    processor: angular.processInlineTemplates,
    rules: {
      "@angular-eslint/directive-selector": [
        "error",
        {
          type: "attribute",
          prefix: "app",
          style: "camelCase",
        },
      ],
      "@angular-eslint/component-selector": [
        "error",
        {
          type: "element",
          prefix: "app",
          style: "kebab-case",
        },
      ],
    },
  },
  {
    files: ["**/*.html"],
    extends: [
      angular.configs.templateRecommended,
      angular.configs.templateAccessibility,
    ],
    rules: {},
  },
  {
    files: ["**/package.json"],
    plugins: { versioning: versioningPlugin },
    languageOptions: { parser: jsoncParser },
    rules: {
      "versioning/no-dev-version": "error",
    },
  },
  {
    files: ["**/package-lock.json"],
    plugins: { versioning: versioningPlugin },
    languageOptions: { parser: jsoncParser },
    rules: {
      "versioning/no-localhost-in-lock": "error",
    },
  },
]);
