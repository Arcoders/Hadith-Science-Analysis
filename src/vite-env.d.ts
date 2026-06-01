/// <reference types="vite/client" />

interface ImportMetaEnv {
  /**
   * Base URL of the platform's own API (apps/api), e.g. http://localhost:3333.
   * Unset = use the external hadith API only (current default). When set, the
   * client prefers the own corpus and falls back to the external API for
   * not-yet-harvested hadiths (strangler migration, plan §8.7).
   */
  readonly VITE_API_URL?: string
}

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
