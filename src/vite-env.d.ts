/// <reference types="vite/client" />

/**
 * CSS Modules — overrides el default `Record<string, string>` por un alias que
 * mantiene el index access nominal. TypeScript con `noPropertyAccessFromIndexSignature`
 * exige bracket access en index signatures, lo cual es ergonómicamente malo en JSX.
 * El cast a `Record` aquí es seguro porque vite resuelve los keys at build-time.
 */
declare module '*.module.css' {
  const classes: { readonly [key: string]: string }
  export default classes
}
