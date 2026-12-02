#!/usr/bin/env python3
"""S8 (Accounting) fix-ups applied after `node gen-s8.js` (idempotent). See build-s8.md.

Only what the shared converter does not cover for the accounting views:
1. chart-of-accounts tree (`data-angular-treeview`) -> <mifos-acc-treeview>, and `$root` (= $rootScope) on that screen;
2. `uib-collapse` -> the shared `[mifosCollapse]` (payment details on the two posting forms);
3. `ng-init="row.x = expr"` on the frequent-posting rows -> `(mifosInit)`;
4. a <select> bound to an ng-repeat row model reads undefined as null, so its empty option is selected
   (the converter does this for scope models only);
5. plain selects get the AngularJS unknown option (shared SelectUnknownDirective);
6. pager clicks on a list that is not paginated yet are no-ops (AngularJS calls on undefined do nothing);
7. strict mode: `arguments.callee` in AccCoaController.deepCopy -> `scope.deepCopy`.
"""
import glob
import os
import re

OUT = os.path.expanduser('~/dev/contextQA/community-app-s8/ng/src/app/features/accounting')
os.chdir(OUT)

# 1. tree + $root
p = 'gl-accounts/accounting-coa.html'
s = open(p).read()
tree = '<div data-angular-treeview="true" data-tree-id="treeview" data-tree-model="treedata" data-node-id="id" data-node-label="name" data-node-children="children" data-node-glCode="glCode">'
host = '<mifos-acc-treeview [scope]="s" [rootScope]="s.$root" [model]="s.treedata" treeId="treeview" nodeId="id" nodeLabel="name" nodeChildren="children" />'
assert tree in s, 'tree markup not found'
if host not in s:
    s = s.replace(tree, tree + host)
open(p, 'w').write(s)
p = 'gl-accounts/accounting-coa.component.ts'
s = open(p).read()
if 'get $root()' not in s:
    s = s.replace(
        '  protected readonly controllerDeps = AccCoaControllerDeps;',
        '  protected readonly controllerDeps = AccCoaControllerDeps;\n\n'
        '  /** `$root` in the legacy view = `$rootScope` (the tree\'s selected account id lives in `$root.tempNodeID`). */\n'
        '  // eslint-disable-next-line @typescript-eslint/no-explicit-any\n'
        '  get $root(): any {\n    // eslint-disable-next-line @typescript-eslint/no-explicit-any\n'
        '    return this.bridge.get<any>(\'$rootScope\');\n  }',
    )
open(p, 'w').write(s)

# 2. uib-collapse
for p in ['journal/freqposting.html', 'journal/journalentry-posting.html']:
    s = open(p).read()
    s = s.replace('uib-collapse="!showPaymentDetails"', '[mifosCollapse]="!s.showPaymentDetails"')
    open(p, 'w').write(s)

# 3. ng-init on the frequent-posting rows
p = 'journal/freqposting.html'
s = open(p).read()
for row, lst in (('dbAccount', 'debitAccounts'), ('crAccount', 'creditAccounts')):
    a = '<select class="input-sm form-control" [ngModel]="%s?.select"' % row
    if a in s:
        s = s.replace(a, '<select (mifosInit)="%s.select = s.rule?.%s?.[0]" class="input-sm form-control" [ngModel]="%s?.select"' % (row, lst, row))
    # same, when the converter kept the legacy ng-model attribute (shared conv.js keeps it for existing test locators)
    a2 = '<select class="input-sm form-control" ng-model="%s.select" [ngModel]="%s?.select"' % (row, row)
    if a2 in s:
        s = s.replace(a2, '<select (mifosInit)="%s.select = s.rule?.%s?.[0]" class="input-sm form-control" ng-model="%s.select" [ngModel]="%s?.select"' % (row, lst, row, row))
open(p, 'w').write(s)

# 4./5. row-local select models and pager clicks
for p in glob.glob('*/*.html'):
    s = open(p).read()

    def fix_select(m):
        def r(mm):
            v = mm.group(1)
            if v.startswith('(') or v.startswith('s.'):
                return mm.group(0)
            return '[ngModel]="(%s) ?? null"' % v
        return re.sub(r'\[ngModel\]="([^"]+)"', r, m.group(0))

    s = re.sub(r'<select\b[^>]*>', fix_select, s)
    # plain <select ng-model> (no ngOptions): AngularJS unknown option `? hashKey ?` (shared SelectUnknownDirective)
    s = re.sub(r'<select\b(?![^>]*mifosNgOptions)(?![^>]*mifosSelectUnknown)([^>]*\[ngModel\][^>]*)>', r'<select mifosSelectUnknown\1>', s)
    s = re.sub(r'\(click\)="s\.([a-zA-Z]+)\.(previous|next)\(\); null"', r'(click)="s.\1?.\2?.(); null"', s)
    open(p, 'w').write(s)

# 6. strict mode
p = 'gl-accounts/acc-coa.ctrl.ts'
s = open(p).read()
s = s.replace('arguments.callee(', 'scope.deepCopy(')
if 'Strict mode (ES module)' not in s:
    s = s.replace('// (see legacy-screen.ts).', '// (see legacy-screen.ts). Strict mode (ES module): `arguments.callee` in deepCopy is replaced by `scope.deepCopy`.', 1)
open(p, 'w').write(s)
print('fix-s8.py done')
