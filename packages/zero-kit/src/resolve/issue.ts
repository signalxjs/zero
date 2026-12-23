/**
 * The shape of a validator finding. Its own module because `api.ts` is in the
 * `/define` graph and names this type: the validator's module also declares
 * types from `culori`, which a package that carries the `/define` types
 * (`scripts/bundle-skin.mjs`) must not need.
 */
export interface ValidationIssue {
    level: 'error' | 'warning';
    where: string;
    message: string;
    /**
     * A stable id for the rule that raised the issue — for tooling that
     * counts or filters by rule (an iteration log, a score). Rules gain ids
     * as they need them; absence means the rule has none yet.
     */
    rule?: string;
    /**
     * The anatomy scope the issue is about, when it is about one. A
     * structured field rather than something to be recovered from `where`,
     * which stays a display string.
     */
    scope?: string;
    /**
     * The ecosystem package that owns `scope`, when a discovered pack does.
     * Filled in after the fact by `attributeIssues`, from the merged
     * manifest's provenance — so a design-system author reading a diagnostic
     * about a recipe they did not write can see whose it is.
     */
    package?: string;
    /**
     * A concrete replacement the rule can vouch for: paste `value` in as
     * the theme's `token` and this issue goes away. Only rules that can
     * compute a fix carry it; the message repeats it in prose.
     */
    suggest?: { token: string; value: string };
}
