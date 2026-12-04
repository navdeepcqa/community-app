import { Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { Office } from './offices.api';

export interface OfficeNode extends Office {
  children: OfficeNode[];
  collapsed?: boolean | string;
  selected?: string;
}

/**
 * Builds the office tree exactly like OfficesController.js: every node starts collapsed ("true"), nodes are attached to
 * their parent after sorting by parentId, and nodes without a parent are roots.
 */
export function buildOfficeTree(data: Office[]): OfficeNode[] {
  const nodes: OfficeNode[] = data.map((o) => ({ ...o, children: [] }));
  const byId = new Map<number, OfficeNode>();
  nodes.forEach((n) => byId.set(n.id, n));
  nodes.sort((a, b) => (a.parentId ?? NaN) - (b.parentId ?? NaN));
  const roots: OfficeNode[] = [];
  for (const node of nodes) {
    node.collapsed = 'true';
    if (node.parentId === undefined || node.parentId === null) {
      roots.push(node);
    } else {
      byId.get(node.parentId)?.children.push(node);
    }
  }
  return roots;
}

/** Shared selection state of one tree (`scope.treeview.currentNode`). */
class TreeState {
  currentNode: OfficeNode | null = null;
}

/**
 * Port of the legacy `data-angular-treeview` markup for offices (TreeviewDirective.js, non-holiday template):
 * expand/collapse-all links at the root, collapsed/expanded/normal icons, the office name as label (the original used
 * the GL tree's `(glCode) name` label, and offices have no glCode, so it showed "() Head Office"), click to toggle/select.
 */
@Component({
  selector: 'mifos-office-tree',
  standalone: true,
  imports: [TranslatePipe],
  template: `
    <ul>
      @if (root() && showChangeStateAll()) {
        <div>
          <a href="" (click)="setCollapsedRoot(false, $event)">{{ 'label.button.expand.all' | translate }}</a>
          /
          <a href="" (click)="setCollapsedRoot(true, $event)">{{ 'label.button.collapse.all' | translate }}</a>
        </div>
      }
      @for (node of nodes(); track node.id) {
        <li>
          @if (node.children.length && node.collapsed) {
            <i class="collapsed" (click)="selectNodeHead(node)"></i>
          }
          @if (node.children.length && !node.collapsed) {
            <i class="expanded" (click)="selectNodeHead(node)"></i>
          }
          @if (!node.children.length) {
            <i class="normal"></i>
          }
          @if (node.id >= 0) {
            <span [class]="node.selected || ''" (click)="selectNodeLabel(node)">{{ node.name }} </span>
          } @else {
            <span [class]="node.selected || ''" (click)="selectNodeLabel(node)">{{ node.name }}</span>
          }
          <div [class.ng-hide]="!!node.collapsed">
            <mifos-office-tree [nodes]="node.children" [root]="false" [state]="state()" />
          </div>
        </li>
      }
    </ul>
  `,
})
export class OfficeTreeComponent {
  readonly nodes = input<OfficeNode[]>([]);
  readonly root = input(false);
  readonly state = input<TreeState>(new TreeState());

  showChangeStateAll(): boolean {
    return this.nodes().some((n) => n.children.length > 0 && (n.parentId === undefined || n.parentId === null));
  }

  selectNodeHead(node: OfficeNode): void {
    node.collapsed = !node.collapsed;
  }

  selectNodeLabel(node: OfficeNode): void {
    node.collapsed = !node.collapsed;
    const state = this.state();
    if (state.currentNode && state.currentNode.selected) {
      state.currentNode.selected = undefined;
    }
    node.selected = 'selected';
    state.currentNode = node;
  }

  setCollapsedRoot(collapsed: boolean, event: Event): void {
    event.preventDefault();
    const setAll = (node: OfficeNode) => {
      node.collapsed = collapsed;
      node.children.filter((c) => c.children.length > 0).forEach(setAll);
    };
    this.nodes().filter((n) => n.children.length > 0).forEach(setAll);
  }
}
