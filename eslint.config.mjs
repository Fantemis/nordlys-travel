export default [{
  files: ['dist/*.js'],
  languageOptions: { ecmaVersion: 'latest', sourceType: 'script' },
  rules: {
    'no-debugger': 'error', 'no-dupe-keys': 'error', 'no-duplicate-case': 'error',
    'no-unreachable': 'error', 'no-constant-binary-expression': 'error',
    'no-unsafe-finally': 'error', 'valid-typeof': 'error'
  }
}];
