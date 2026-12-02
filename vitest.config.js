const { defineConfig } = require('vitest/config');

module.exports = defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.js'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary', 'html'],
      include: [
        'utils/**/*.js',
        'controllers/**/*.js',
        'services/**/*.js',
        'middlewares/**/*.js',
        'models/**/*.js',
        'routes/**/*.js'
      ],
      exclude: [
        'node_modules/**',
        'tests/**',
        'views/**',
        'config/**'
      ]
    },
    setupFiles: ['./tests/fixtures/setup.js']
  }
});