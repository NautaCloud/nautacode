import type { FiletypeParserOptions } from "@opentui/core"

// Extra tree-sitter grammars were downloaded from GitHub on first use. NautaCode keeps only OpenTUI's built-in
// parsers (markdown, JavaScript, TypeScript) so highlighting never needs a network request.
export default {
  parsers: [] as FiletypeParserOptions[],
}
