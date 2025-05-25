
// eslint-disable-next-line @typescript-eslint/no-empty-function, @typescript-eslint/no-unused-vars
function noop(_options?: unknown) {
  // This function is called when require('pg-hstore')({ sanitize: true }) is executed.
  // It doesn't need to return anything specific for the build to pass,
  // as long as it's callable.
}

// Use 'export =' for CommonJS module.exports compatibility
export = noop;
