// Vitest global setup
// @ts-expect-error — NODE_ENV is read-only in Node 20+ types, but writable at runtime
process.env.NODE_ENV = 'test'
