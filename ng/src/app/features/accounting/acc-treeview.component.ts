import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';

/** A tree node as the legacy directive handles it: children under `nodeChildren`, `collapsed`/`selected` flags. */
export interface TreeNode {
  id?: number;
  name?: string;
  glCode?: string;
  parentId?: number | null;
  children?: TreeNode[];
  collapsed?: string | boolean;
  selected?: string;
  /** The tree also reads the child/id/label keys by the names it is given (`data-node-children="children"` …). */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [key: string]: any;
}

/** The functions TreeviewDirective.js puts on `scope[treeId]` (only defined once, by the `data-angular-treeview` root). */
export interface TreeState {
  currentNode?: TreeNode;
  selectNodeHead(node: TreeNode): void;
  selectNodeLabel(node: TreeNode): void;
  setCollapsedAll(node: TreeNode, state: boolean): void;
  setCollapsedRoot(model: TreeNode[] | undefined, state: boolean): void;
  showChangeStateAll(model: TreeNode[] | undefined): boolean;
}

/** The screen object that owns the tree state (`scope[treeId]`). */
export type TreeHost = Record<string, Partial<TreeState> | undefined>;

/** The selected account id shared with the detail table (`$root.tempNodeID`). */
export interface TreeSelection {
  tempNodeID: number;
}

/**
 * Installs the TreeviewDirective.js functions on `t` (= `scope[treeId]`), keeping any the screen already defined
 * (`scope[treeId].x = scope[treeId].x || function …`). `currentNode` is kept on `t`, like the directive.
 */
export function installTreeState(target: Partial<TreeState>, nodeChildren = 'children', parentId = 'parentId'): TreeState {
  const t = target as TreeState;
  t.selectNodeHead =
    t.selectNodeHead ||
    ((node: TreeNode) => {
      node.collapsed = !node.collapsed;
    });
  t.selectNodeLabel =
    t.selectNodeLabel ||
    ((node: TreeNode) => {
      node.collapsed = !node.collapsed;
      if (t.currentNode && t.currentNode.selected) {
        t.currentNode.selected = undefined;
      }
      node.selected = 'selected';
      t.currentNode = node;
    });
  t.setCollapsedAll =
    t.setCollapsedAll ||
    ((node: TreeNode, state: boolean) => {
      node.collapsed = state;
      for (let i = 0; i < node[nodeChildren].length; i++) {
        if (node[nodeChildren][i][nodeChildren].length > 0) {
          t.setCollapsedAll(node[nodeChildren][i], state);
        }
      }
    });
  t.setCollapsedRoot =
    t.setCollapsedRoot ||
    ((model: TreeNode[] | undefined, state: boolean) => {
      for (let i = 0; i < model!.length; i++) {
        if (model![i][nodeChildren].length > 0) {
          t.setCollapsedAll(model![i], state);
        }
      }
    });
  t.showChangeStateAll =
    t.showChangeStateAll ||
    ((model: TreeNode[] | undefined) => {
      if (!model) {
        return false;
      }
      for (let i = 0; i < model.length; i++) {
        if (model[i][nodeChildren].length > 0 && typeof model[i][parentId] === 'undefined') {
          return true;
        }
      }
      return false;
    });
  return t;
}

/**
 * Port of the legacy `data-angular-treeview` directive (TreeviewDirective.js, non-holiday template) as used by the
 * chart of accounts: same markup inside the host `div[data-tree-model]` (so the legacy tree CSS applies), same
 * `ng-show`/`ng-hide` states, "(glCode) name" labels for real accounts, plain names for the synthetic type nodes
 * (negative ids), and a label click that also sets `$root.tempNodeID` for the detail table.
 *
 * The root instance (`scope` + `treeId` given) installs the tree functions on `scope[treeId]` unless they exist, like
 * the directive does when `attrs.angularTreeview` is set; nested levels share that state.
 */
@Component({
  selector: 'mifos-acc-treeview',
  standalone: true,
  // Nodes are mutated in place (collapsed/selected), like the legacy scope objects: check on every pass.
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [NgClass, TranslatePipe],
  template: `<ul>
  <div [class.ng-hide]="!state.showChangeStateAll(model())">
    <a (click)="state.setCollapsedRoot(model(), false)">{{ 'label.button.expand.all' | translate }}</a> / <a (click)="state.setCollapsedRoot(model(), true)">{{ 'label.button.collapse.all' | translate }}</a>
  </div>
  @for (node of model() || []; track $index) {
    <li>
      <i class="collapsed" [class.ng-hide]="!(node[nodeChildren()]?.length && node.collapsed)" (click)="state.selectNodeHead(node)"></i>
      <i class="expanded" [class.ng-hide]="!(node[nodeChildren()]?.length && !node.collapsed)" (click)="state.selectNodeHead(node)"></i>
      <i class="normal" [class.ng-hide]="!!node[nodeChildren()]?.length"></i>
      <span [class.ng-hide]="!(node[nodeId()] >= 0)" [ngClass]="node.selected" (click)="state.selectNodeLabel(node); setTempNode(node[nodeId()])">({{ node.glCode }}) {{ node[nodeLabel()] }} </span>
      <span [class.ng-hide]="!(node[nodeId()] < 0)" [ngClass]="node.selected" (click)="state.selectNodeLabel(node)">{{ node[nodeLabel()] }}</span>
      <div [class.ng-hide]="!!node.collapsed" [attr.data-tree-id]="treeId()" data-tree-model="node.children" [attr.data-node-id]="nodeId()" [attr.data-node-label]="nodeLabel()" [attr.data-node-children]="nodeChildren()">
        <mifos-acc-treeview [model]="node[nodeChildren()]" [state]="state" [rootScope]="rootScope()" [treeId]="treeId()" [nodeId]="nodeId()" [nodeLabel]="nodeLabel()" [nodeChildren]="nodeChildren()" />
      </div>
    </li>
  }
</ul>`,
})
export class AccTreeviewComponent implements OnInit {
  readonly model = input<TreeNode[] | undefined>([]);
  /** The screen object that owns `scope[treeId]` (root level only). */
  readonly scope = input<TreeHost | null>(null);
  readonly treeId = input('treeview');
  readonly nodeId = input('id');
  readonly nodeLabel = input('label');
  readonly nodeChildren = input('children');
  /** `$root` (for `$root.tempNodeID`). */
  readonly rootScope = input<TreeSelection | null>(null);
  /** Shared tree functions (nested levels). */
  readonly stateIn = input<TreeState | null>(null, { alias: 'state' });

  state!: TreeState;

  ngOnInit(): void {
    const scope = this.scope();
    if (scope) {
      const id = this.treeId();
      scope[id] = scope[id] || {};
      this.state = installTreeState(scope[id]!, this.nodeChildren());
    } else {
      this.state = this.stateIn() as TreeState;
    }
  }

  setTempNode(id: number): void {
    const root = this.rootScope();
    if (root) {
      root.tempNodeID = id;
    }
  }
}
