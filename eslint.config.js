import { defineConfig } from 'eslint/config'
import * as config from '@lvce-editor/eslint-config'

export default defineConfig([
  ...config.default,
  ...config.recommendedNode,
  {
    // The main process owns the transport bridge for Electron and Node child processes.
    files: ['packages/main-process/package.json'],
    rules: {
      'virtual-dom/no-restricted-dependencies': ['error', { restrictions: { '@lvce-editor/ipc': '^16.14.1', '@lvce-editor/json-rpc': '^8.9.2' } }],
    },
  },
  {
    files: [
      'packages/main-process/src/parts/Callback/Callback.ts',
      'packages/main-process/src/parts/IpcChildModule/IpcChildModule.ts',
      'packages/main-process/src/parts/IpcParentModule/IpcParentModule.ts',
      'packages/main-process/src/parts/IpcParentWithElectronUtilityProcess/IpcParentWithElectronUtilityProcess.ts',
      'packages/main-process/src/parts/IpcParentWithNodeForkedProcess/IpcParentWithNodeForkedProcess.ts',
      'packages/main-process/src/parts/JsonRpc/JsonRpc.ts',
    ],
    rules: {
      'rpc/no-low-level-rpc-packages': ['error', { allow: ['@lvce-editor/ipc', '@lvce-editor/json-rpc'] }],
    },
  },
  {
    rules: {
      // TODO
      '@typescript-eslint/explicit-function-return-type': 'off',
      'unicorn/no-await-expression-member': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'unicorn/consistent-function-scoping': 'off',
      '@typescript-eslint/prefer-readonly-parameter-types': 'off',
      'unicorn/no-process-exit': 'off',
      'no-console': 'off',
      'unicorn/no-array-method-this-argument': 'off',
      'prefer-destructuring': 'off',
      'unicorn/prefer-string-raw': 'off',
      'n/no-process-exit': 'off',
      'sonarjs/prefer-specific-assertions': 'off',
      'unicorn/no-error-property-assignment': 'off',
      'unicorn/no-global-object-property-assignment': 'off',
      'unicorn/no-this-outside-of-class': 'off',
      'unicorn/no-top-level-assignment-in-function': 'off',
      'unicorn/no-top-level-side-effects': 'off',
      'unicorn/no-useless-template-literals': 'off',
      'unicorn/no-unsafe-string-replacement': 'off',
      'unicorn/prefer-boolean-return': 'off',
      'unicorn/prefer-https': 'off',
      'unicorn/prefer-promise-with-resolvers': 'off',

      '@typescript-eslint/no-deprecated': 'off',
      'jest/no-restricted-jest-methods': 'off',

      '@cspell/spellchecker': 'off',
    },
  },
])
