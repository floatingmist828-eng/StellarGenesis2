// The slide object model is the canonical contract from @stellargenesis/dsl. The renderer
// no longer vendors its own copy; it re-exports the DSL types here so the public
// `@stellargenesis/renderer/types` surface stays intact.
export * from '@stellargenesis/dsl';
export * from './effects';
