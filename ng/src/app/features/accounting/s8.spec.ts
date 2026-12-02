import { describe, expect, it } from 'vitest';
import { S8_DEAD_ROUTES, S8_ROUTES, S8_SCREENS } from './s8-routes';
import { installTreeState } from './acc-treeview.component';

describe('S8 route table', () => {
  it('covers all 26 appendix A accounting routes, each with a registered screen', () => {
    expect(S8_ROUTES.length).toBe(26);
    expect(S8_DEAD_ROUTES).toEqual([]);
    expect(new Set(S8_ROUTES.map((r) => r.path)).size).toBe(26);
    const ids = new Set(S8_ROUTES.map((r) => r.id));
    for (let i = 1; i <= 26; i++) {
      expect(ids.has('S8-R' + String(i).padStart(3, '0'))).toBe(true);
    }
    for (const r of S8_ROUTES) {
      expect(S8_SCREENS[r.screen], r.screen).toBeTypeOf('function');
      expect(r.inputs).toEqual({ routeParams: '*' });
    }
  });

  it('keeps the legacy route paths of appendix A', () => {
    const paths = S8_ROUTES.map((r) => r.path);
    expect(paths).toContain('/accounting_coa');
    expect(paths).toContain('/viewtransactions/:transactionId');
    expect(paths).toContain('/viewprovisioningjournalentry/:entryId');
    expect(paths).toContain('/editfinancialactivitymapping/:mappingId');
  });
});

describe('chart of accounts tree (TreeviewDirective.js port)', () => {
  const tree = () => {
    const leaf = { id: 3, name: 'Cash', glCode: '1', parentId: 1, children: [], collapsed: 'true' };
    const sub = { id: 1, name: 'Current', glCode: '10', parentId: -1, children: [leaf], collapsed: 'true' };
    const asset = { id: -1, name: 'ASSET', parentId: -999, children: [sub], collapsed: 'true' };
    const root = { id: -999, name: 'Accounting', children: [asset] } as Record<string, unknown>;
    return { root, asset, sub, leaf };
  };

  it('shows expand/collapse all only for a parentless root with children', () => {
    const t = installTreeState({});
    const { root, asset } = tree();
    expect(t.showChangeStateAll([root])).toBe(true);
    expect(t.showChangeStateAll([asset])).toBe(false);
    expect(t.showChangeStateAll(undefined as unknown as unknown[])).toBe(false);
  });

  it('expand all / collapse all walk nodes with children only', () => {
    const t = installTreeState({});
    const { root, asset, sub, leaf } = tree();
    t.setCollapsedRoot([root], false);
    expect([root['collapsed'], asset.collapsed, sub.collapsed, leaf.collapsed]).toEqual([false, false, false, 'true']);
    t.setCollapsedRoot([root], true);
    expect([root['collapsed'], asset.collapsed, sub.collapsed]).toEqual([true, true, true]);
  });

  it('label click toggles, selects and moves the selection; keeps functions the screen defined', () => {
    const own = () => undefined;
    const holder: Record<string, unknown> = { selectNodeHead: own };
    const t = installTreeState(holder);
    expect(holder['selectNodeHead']).toBe(own);
    const { sub, leaf } = tree();
    t.selectNodeLabel(sub);
    expect([sub.collapsed, (sub as Record<string, unknown>)['selected']]).toEqual([false, 'selected']);
    t.selectNodeLabel(leaf);
    expect((sub as Record<string, unknown>)['selected']).toBeUndefined();
    expect(holder['currentNode']).toBe(leaf);
  });
});
