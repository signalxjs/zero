/**
 * The import specifiers in compiled JavaScript and declaration files. The kit
 * has no parser among its dependencies and this needs none: a specifier is a
 * string literal behind `from`, `import` or `import(`. What it takes is knowing
 * which quotes are code — recipes are full of comments, CSS strings and
 * templates that read like imports.
 */

export interface ImportSpecifier {
    id: string;
    /** Where the specifier stands in the source, without its quotes. */
    start: number;
    end: number;
    /**
     * What is taken from the module: the names, or `*` when it is not known
     * name by name (a namespace, `export *`, a plain `import()`). Empty for a
     * bare `import '…'`.
     */
    names: string[] | '*';
}

const WORD = /[\w$]/;
/** Words a regular expression can follow; after any other word, `/` divides. */
const BEFORE_REGEX = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'do', 'else', 'instanceof', 'yield', 'await']);

/** `{ a, b as c, type D }` → `a`, `b`, `D`: the names on the module's side. */
function clauseNames(clause: string): string[] | '*' {
    const braces = /\{([^}]*)\}/.exec(clause);
    // A default import or a namespace beside or instead of the braces.
    const outside = braces ? clause.replace(braces[0], '') : clause;
    if (/[*\w$]/.test(outside.replace(/^\s*type\b/, ''))) return '*';
    return (braces?.[1] ?? '').split(',')
        .map((part) => part.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]!)
        .filter(Boolean);
}

export function scanImports(source: string): ImportSpecifier[] {
    const found: ImportSpecifier[] = [];
    /** The code so far, with one space for each comment and string content. */
    let code = '';
    let at = 0;
    /** For each open `${`, how many braces are open inside it. */
    const templates: number[] = [];

    const blank = (end: number): void => {
        code += ' ';
        at = end;
    };
    const untilTemplateEnd = (): void => {
        let i = at;
        while (i < source.length && source[i] !== '`') {
            if (source[i] === '$' && source[i + 1] === '{') {
                blank(i);
                code += '${';
                at = i + 2;
                templates.push(0);
                return;
            }
            i += source[i] === '\\' ? 2 : 1;
        }
        blank(Math.min(i + 1, source.length));
        // A value, as far as a `/` behind it is concerned.
        code += '"';
    };
    const regexCanStart = (): boolean => {
        const before = tail(code);
        const last = before.at(-1);
        if (last === undefined) return true;
        if (WORD.test(last)) return BEFORE_REGEX.has(/[\w$]+$/.exec(before)![0]);
        return !')]}"\'`'.includes(last);
    };

    while (at < source.length) {
        const ch = source[at]!;
        const next = source[at + 1];
        if (ch === '/' && next === '/') {
            const end = source.indexOf('\n', at);
            blank(end < 0 ? source.length : end);
        } else if (ch === '/' && next === '*') {
            const end = source.indexOf('*/', at + 2);
            blank(end < 0 ? source.length : end + 2);
        } else if (ch === '"' || ch === '\'') {
            let end = at + 1;
            while (end < source.length && source[end] !== ch && source[end] !== '\n') end += source[end] === '\\' ? 2 : 1;
            const specifier = specifierAt(code, source, at + 1, end);
            if (specifier) found.push(specifier);
            blank(Math.min(end, source.length));
            // The closing quote stays, so a `/` behind it reads as a division.
            code += ch;
            at += 1;
        } else if (ch === '`') {
            at += 1;
            untilTemplateEnd();
        } else if (ch === '}' && templates.at(-1) === 0) {
            templates.pop();
            code += '}';
            at += 1;
            untilTemplateEnd();
        } else if (ch === '/' && regexCanStart()) {
            let end = at + 1;
            let inClass = false;
            while (end < source.length && source[end] !== '\n' && (inClass || source[end] !== '/')) {
                if (source[end] === '[') inClass = true;
                else if (source[end] === ']') inClass = false;
                end += source[end] === '\\' ? 2 : 1;
            }
            blank(Math.min(end, source.length));
            // Reads as a value, like the closing quote above.
            code += '"';
            at += 1;
        } else {
            if (templates.length > 0) {
                if (ch === '{') templates[templates.length - 1]! += 1;
                else if (ch === '}') templates[templates.length - 1]! -= 1;
            }
            code += ch;
            at += 1;
        }
    }
    return found;
}

/** What stands right in front of the scanner. Recipes are long, and this runs for every string in them. */
const tail = (code: string): string => code.slice(-60).trimEnd();

/**
 * The clause between the last `import` or `export` and the `from` that `code`
 * ends with: names, braces, commas and `*`, nothing else.
 */
function clauseBefore(code: string): string | undefined {
    let from = code.length;
    while (from > 0 && /[\w$\s{},*]/.test(code[from - 1]!)) from -= 1;
    const statement = code.slice(from);
    const keyword = [...statement.matchAll(/(?<![\w$])(?:import|export)(?![\w$])/g)].at(-1);
    if (!keyword || (keyword.index === 0 && code[from - 1] === '.')) return undefined;
    return statement.slice(keyword.index + keyword[0].length).replace(/from\s*$/, '');
}

/** The specifier the string at `start` is, judged by the code in front of it. */
function specifierAt(code: string, source: string, start: number, end: number): ImportSpecifier | undefined {
    const before = tail(code);
    const specifier = (names: string[] | '*'): ImportSpecifier => ({ id: source.slice(start, end), start, end, names });
    if (/(?:^|[^\w$.])import$/.test(before)) return specifier([]);
    if (/(?:^|[^\w$.])import\s*\($/.test(before)) {
        // `import('…').Name` in a declaration file; `(await import('…')).x`
        // could be taken apart in any way, so it counts as everything.
        const member = /^['"]\s*\)\s*\.\s*([\w$]+)/.exec(source.slice(end, end + 200));
        return specifier(member && member[1] !== 'then' ? [member[1]!] : '*');
    }
    if (!/(?<![\w$.])from$/.test(before)) return undefined;
    const clause = clauseBefore(code);
    return clause === undefined ? undefined : specifier(clauseNames(clause));
}
