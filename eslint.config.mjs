import tsParser from '@typescript-eslint/parser';
import tsPlugin from '@typescript-eslint/eslint-plugin';

export default [
    {
        ignores: ['dist/**', 'node_modules/**', 'src/data/models/**']
    },
    {
        files: ['**/*.ts'],
        languageOptions: {
            parser: tsParser
        },
        plugins: {
            '@typescript-eslint': tsPlugin
        },
        rules: {
            camelcase: 'warn',
            quotes: ['warn', 'single', { avoidEscape: true, allowTemplateLiterals: true }],
            'require-await': 'off',
            'no-console': 'error',
            'no-duplicate-imports': 'error',
            'no-await-in-loop': 'error',
            'default-case': 'error',
            'no-return-await': 'error',
            'prefer-const': 'error',
            'no-useless-catch': 'off'
        }
    },
    {
        files: ['src/data/scripts/**/*.ts'],
        rules: {
            'no-console': 'off'
        }
    }
];
