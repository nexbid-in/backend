const SYMBOL_TAG_REGEX = /(?:^|[\s(])[$#]([A-Z][A-Z0-9._-]{1,19})\b/g;

/**
 * Pure domain service for extracting structured market ticker tags (`$RELIANCE`, `#NIFTY`)
 * and normalizing unique mention identifiers from community message content.
 */
export class CommunityContentParser {
  static extractStockSymbols(body: string, explicitSymbols?: string[]): string[] {
    const found = new Set<string>();

    if (explicitSymbols) {
      for (const symbol of explicitSymbols) {
        const normalized = symbol.trim().toUpperCase();
        if (normalized) {
          found.add(normalized);
        }
      }
    }

    let match: RegExpExecArray | null;
    SYMBOL_TAG_REGEX.lastIndex = 0;
    while ((match = SYMBOL_TAG_REGEX.exec(body)) !== null) {
      if (match[1]) {
        found.add(match[1].toUpperCase());
      }
    }

    return Array.from(found).slice(0, 5);
  }
}
