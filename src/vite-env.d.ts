/// <reference types="vite/client" />

/**
 * CSS Modules — overrides the default `Record<string, string>` with an alias
 * that keeps nominal index access. TypeScript with `noPropertyAccessFromIndexSignature`
 * requires bracket access on index signatures, which is ergonomically poor in JSX.
 * The cast to `Record` here is safe because vite resolves the keys at build-time.
 */
declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}
