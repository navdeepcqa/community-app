import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { AccountingApi } from '../accounting.api';
import { ACCOUNTING_IMPORTS } from '../accounting-imports';
import { GlAccount } from '../accounting.models';
import { TreeHost, TreeNode, TreeSelection } from '../acc-treeview.component';
import { scrollToAnchor } from '../rules/accounting-rules.component';
import { SearchCriteriaService } from '../../../core/search-criteria.service';
import { NavigationService } from '../../../core/navigation.service';

/** `#/accounting_coa` (S8-R002). Port of `accounting_coa.html` + AccCoaController: list (filter, paging) and tree view. */
@Component({
  selector: 'mifos-a-accounting-coa',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: ACCOUNTING_IMPORTS,
  templateUrl: './accounting-coa.html',
})
export class AccountingCoaComponent implements OnInit {
  private readonly api = inject(AccountingApi);
  private readonly nav = inject(NavigationService);
  private readonly translate = inject(TranslateService);
  private readonly criteriaStore = inject(SearchCriteriaService);
  private criteria: Record<string, unknown> = {};

  /** `$root.tempNodeID`: the account selected in the tree, shown in the detail table (-100 = none). */
  readonly root: TreeSelection = { tempNodeID: -100 };
  /** Owner of the tree state (`scope.treeview`). */
  readonly treeHost: TreeHost = {};
  coadata: unknown[] = [];
  isTreeView = false;
  filterText: string | null = null;
  ChartsPerPage = 15;
  /** dir-paginate current page. */
  __pg = 1;
  coadatas: GlAccount[] | undefined;
  treedata: TreeNode[] | undefined;
  ASSET = '';
  LIABILITY = '';
  EQUITY = '';
  INCOME = '';
  EXPENSE = '';
  Accounting = '';

  ngOnInit(): void {
    const sc = (this.criteria = this.criteriaStore.all());
    if (!sc['acoa']) {
      sc['acoa'] = null;
      this.criteriaStore.save();
    }
    this.filterText = sc['acoa'] as string | null;
    this.api.glAccounts().subscribe((data) => this.buildTree(data));
  }

  routeTo(id: number): void {
    this.nav.navigate('/viewglaccount/' + id);
  }

  /** `location.hash(link); anchorScroll()`: scrolls to the anchor (the URL fragment is not changed). */
  scrollto(link: string): void {
    scrollToAnchor(link);
  }

  onFilter(): void {
    this.criteria['acoa'] = this.filterText || '';
    this.criteriaStore.save();
  }

  private buildTree(data: GlAccount[]): void {
    this.coadatas = structuredClone(data);
    this.ASSET = this.translate.instant('ASSET');
    this.LIABILITY = this.translate.instant('LIABILITY');
    this.EQUITY = this.translate.instant('EQUITY');
    this.INCOME = this.translate.instant('INCOME');
    this.EXPENSE = this.translate.instant('EXPENSE');
    this.Accounting = this.translate.instant('Accounting');

    const rootArray: TreeNode[] = [
      { id: -999, name: this.Accounting, children: [] },
      { id: -1, name: this.ASSET, parentId: -999, children: [] },
      { id: -2, name: this.LIABILITY, parentId: -999, children: [] },
      { id: -3, name: this.EQUITY, parentId: -999, children: [] },
      { id: -4, name: this.INCOME, parentId: -999, children: [] },
      { id: -5, name: this.EXPENSE, parentId: -999, children: [] },
    ];
    const idToNodeMap: Record<number, TreeNode> = {};
    for (const node of rootArray) {
      idToNodeMap[node.id!] = node;
    }
    const typeRoot: Record<string, number> = { ASSET: -1, LIABILITY: -2, EQUITY: -3, INCOME: -4, EXPENSE: -5 };
    const nodes: TreeNode[] = data.map((account) => {
      const node: TreeNode = { ...account };
      const root = typeRoot[account.type?.value ?? ''];
      if (root !== undefined && node.parentId == null) {
        node.parentId = root;
      }
      for (const key of ['disabled', 'manualEntriesAllowed', 'type', 'usage', 'description', 'nameDecorated', 'tagId']) {
        delete node[key];
      }
      node.children = [];
      idToNodeMap[node.id!] = node;
      return node;
    });
    nodes.sort((a, b) => (a.parentId as number) - (b.parentId as number));
    const root: TreeNode[] = [];
    for (const current of rootArray.concat(nodes)) {
      if (typeof current.parentId === 'undefined') {
        root.push(current);
      } else {
        idToNodeMap[current.parentId as number].children!.push(current);
        current.collapsed = 'true';
      }
    }
    this.treedata = root;
  }
}
