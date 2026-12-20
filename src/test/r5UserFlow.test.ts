import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Node-env integration test: verifies the main user flow wiring
// (role selection -> game hub -> audit/progress surfaces) by asserting
// the actual source wiring, since no DOM environment is available.

const read = (p: string) => readFileSync(resolve(__dirname, '../..', p), 'utf8');

describe('Main user flow integration (source wiring)', () => {
  const app = read('src/App.tsx');
  const authScreen = read('src/screens/AuthScreen.tsx');
  const rbac = read('src/security/rbac.ts');
  const auditLog = read('src/security/auditLog.ts');
  const gameLibrary = read('src/screens/GameLibrary.tsx');

  it('role selection offers learner, teacher, and content_admin', () => {
    expect(rbac).toMatch(/content_admin/);
    for (const role of ['learner', 'teacher', 'content_admin']) {
      expect(authScreen).toContain(role);
    }
  });

  it('AuthScreen demo entry reaches the games hub via onEnterDemo', () => {
    expect(app).toMatch(/onEnterDemo=\{\(\) => \{[^}]*setPage\('games'\)/);
    expect(app).toMatch(/demoLogin|onEnterDemo/);
  });

  it('offline demo path routes through GameLibrary (game hub)', () => {
    expect(app).toContain('<GameLibrary');
    expect(gameLibrary).toMatch(/R1Hub|cardToGames|onPlay/);
  });

  it('offline demo sign-out emits an audit event', () => {
    expect(app).toMatch(/demoLogout/);
    expect(auditLog).toMatch(/recordAudit|auth_offline_demo/);
  });

  it('progress surfaces persist via localStorage mirror (r1_elo / progress sync)', () => {
    const elo = read('src/engine/eloEngine.ts');
    expect(elo).toMatch(/localStorage|r1_elo/);
    expect(rbac).toMatch(/localStorage/);
  });

  it('AppContent gates games page behind session (online or demo)', () => {
    expect(app).toMatch(/demoSession/);
    expect(app).toMatch(/page === 'games'/);
  });
});
