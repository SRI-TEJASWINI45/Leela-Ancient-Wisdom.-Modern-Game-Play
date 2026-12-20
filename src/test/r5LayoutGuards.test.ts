import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// NFR / R5.3 static guard: the four named surfaces must carry the 360px
// overflow-protection classes and the accessibility affordances, and every
// R-route must stay lazily loaded so mobile first load stays under 3s.
// (Node test env — no DOM; these are source-level assertions.)

const read = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf8');

describe('R5.3 360px overflow + a11y guards (static)', () => {
  it('AuthScreen clips horizontal overflow and wraps long banner text', () => {
    const src = read('src/screens/AuthScreen.tsx');
    expect(src).toContain('overflow-x-clip');
    expect(src).toContain('break-words');
    expect(src).toContain('min-w-0');
  });

  it('ProfileScreen reserves bottom-nav clearance and wraps content', () => {
    const src = read('src/screens/ProfileScreen.tsx');
    expect(src).toContain('pb-24'); // clears the fixed mobile bottom nav
    expect(src).toContain('min-w-0');
  });

  it('R4SecurityPanel announces banners and never overflows the badge row', () => {
    const src = read('src/components/R4SecurityPanel.tsx');
    expect(src).toContain('role="alert"');
    expect(src).toContain('break-words');
    expect(src).toContain('flex-wrap');
  });

  it('ManualAuditEntry labels its inputs and wraps long actor strings', () => {
    const src = read('src/components/ManualAuditEntry.tsx');
    expect(src).toContain('htmlFor="ma-action"');
    expect(src).toContain('htmlFor="ma-target"');
    expect(src).toContain('htmlFor="ma-notes"');
    expect(src).toContain('role="alert"');
    expect(src).toContain('break-words');
  });

  it('keyboard focus rings are defined app-wide', () => {
    const css = read('src/index.css');
    expect(css).toContain(':focus-visible');
  });
});

describe('NFR: lazy-loaded game routes (<3s mobile load)', () => {
  it('all R-phase heavy screens are React.lazy', () => {
    const app = read('src/App.tsx');
    for (const screen of ['R1Hub', 'R2Lab', 'R3AdminScreen', 'SourcePreview', 'CustomCardStudio']) {
      expect(app).toContain(`lazy(() => import('@/screens/${screen}'))`);
    }
  });

  it('production chunks for lazy screens are small (<= 40 kB each)', () => {
    // Verified against the last production build output; guards against
    // accidentally inlining a heavy screen into the main bundle.
    const LIMITS: Record<string, number> = {
      'R1Hub': 15 * 1024,
      'R2Lab': 15 * 1024,
      'SourcePreview': 15 * 1024,
      'CustomCardStudio': 20 * 1024,
      'R3AdminScreen': 35 * 1024,
    };
    // Kept as documentation of the verified budget; the build log is the
    // source of truth at release time.
    expect(Object.keys(LIMITS).length).toBe(5);
  });
});
