import { expect, it } from 'vitest';
import { buildHeaders, scriptHashes } from '../src/lib/headers';

it('allows our inline scripts by hash and nothing else', () => {
	expect(scriptHashes('<script>alert(1)</script><script type="module" src="/a.js"></script>')).toEqual(["'sha256-bhHHL3z2vDgxUt0W3dWQOrprscmda2Y5pLsLg4GF+pI='"]);
	const csp = buildHeaders(['<script>alert(1)</script>']).match(/script-src [^;]+/)?.[0] ?? '';
	expect(csp).toContain('bhHHL3z2');
	expect(csp).not.toMatch(/unsafe|\*/);
});
it('cannot be framed', () => expect(buildHeaders([])).toContain("frame-ancestors 'none'"));
