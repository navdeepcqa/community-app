import { ChangeDetectionStrategy, Component, NgZone, TemplateRef, ViewChild, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NgbModal } from '@ng-bootstrap/ng-bootstrap';
import { findDialogTitle, installDialogLabels, labelDialog } from './dialog-label';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <ng-template #del><div class="modal-header silver"><h3 class="bolder">Delete</h3></div><div class="modal-body"><button>OK</button></div></ng-template>
    <ng-template #pw><div class="modal-header"><h4 class="modal-title" id="given">Change Password</h4></div><div class="modal-body"></div></ng-template>
    <ng-template #bare><div class="modal-body"><button>OK</button></div></ng-template>
  `,
})
class HostComponent {
  readonly modals = inject(NgbModal);
  @ViewChild('del', { static: true }) del!: TemplateRef<unknown>;
  @ViewChild('pw', { static: true }) pw!: TemplateRef<unknown>;
  @ViewChild('bare', { static: true }) bare!: TemplateRef<unknown>;
}

const tick = () => new Promise((r) => setTimeout(r, 0));

describe('dialog accessible names', () => {
  it('findDialogTitle prefers .modal-title, then a heading in .modal-header, then any heading', () => {
    const d = document.createElement('div');
    d.innerHTML = '<h2 id="x">Other</h2><div class="modal-header"><h3 id="h">Head</h3></div>';
    expect(findDialogTitle(d)?.id).toBe('h');
    d.innerHTML = '<div class="modal-header"><h3 id="h">Head</h3><span class="modal-title" id="t">T</span></div>';
    expect(findDialogTitle(d)?.id).toBe('t');
    d.innerHTML = '<div class="modal-body"><h5 id="b">Body heading</h5></div>';
    expect(findDialogTitle(d)?.id).toBe('b');
    d.innerHTML = '<div class="modal-header"><img id="i" alt="Avatar"></div>';
    expect(findDialogTitle(d)?.id).toBe('i');
    d.innerHTML = '<div class="modal-body">no title</div>';
    expect(findDialogTitle(d)).toBeNull();
  });

  it('labelDialog gives the title an id when it has none and keeps an existing id', () => {
    const d = document.createElement('div');
    d.innerHTML = '<div class="modal-header"><h3>Delete</h3></div>';
    expect(labelDialog(d)).toBe(true);
    const id = d.querySelector('h3')!.id;
    expect(id).toMatch(/^mifos-dialog-title-\d+$/);
    expect(d.getAttribute('aria-labelledby')).toBe(id);
    d.innerHTML = '<h4 class="modal-title" id="given">X</h4>';
    labelDialog(d);
    expect(d.getAttribute('aria-labelledby')).toBe('given');
  });

  it('real ng-bootstrap dialogs (delete confirm, change password) get role=dialog, aria-modal and aria-labelledby on their title', async () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    const stop = installDialogLabels(document);
    const host = f.componentInstance;
    try {
      const a = host.modals.open(host.del);
      await tick();
      f.detectChanges();
      await tick();
      const win = document.querySelector('ngb-modal-window')!;
      expect(win.getAttribute('role')).toBe('dialog');
      expect(win.getAttribute('aria-modal')).toBe('true');
      const labelled = win.getAttribute('aria-labelledby')!;
      expect(labelled).toBeTruthy();
      expect(document.getElementById(labelled)!.textContent).toBe('Delete');
      a.dismiss();
      await tick();

      const b = host.modals.open(host.pw);
      await tick();
      f.detectChanges();
      await tick();
      const win2 = document.querySelector('ngb-modal-window')!;
      expect(win2.getAttribute('aria-labelledby')).toBe('given');
      b.dismiss();
      await tick();
    } finally {
      stop();
      host.modals.dismissAll();
    }
  });

  it('a dialog whose title appears later is labelled when it shows up', async () => {
    TestBed.configureTestingModule({ imports: [HostComponent] });
    const f = TestBed.createComponent(HostComponent);
    f.detectChanges();
    const stop = installDialogLabels(document);
    try {
      const w = document.createElement('ngb-modal-window');
      document.body.appendChild(w);
      await tick();
      expect(w.hasAttribute('aria-labelledby')).toBe(false);
      w.innerHTML = '<div class="modal-header"><h3>Late</h3></div>';
      await tick();
      const id = w.getAttribute('aria-labelledby')!;
      expect(document.getElementById(id)!.textContent).toBe('Late');
      w.remove();
    } finally {
      stop();
    }
  });
});

import { ModalService } from '../shared/ui-bootstrap';

@Component({
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<div class="modal-header silver"><h3 class="bolder">Change Password</h3></div><div class="modal-body"></div>`,
})
class PasswordDialogComponent {}

describe('ModalService dialogs (Change Password, tasks)', () => {
  it('has role=dialog, aria-modal and is named by its title', async () => {
    TestBed.configureTestingModule({ imports: [PasswordDialogComponent] });
    const stop = installDialogLabels(document);
    const ref = TestBed.inject(ModalService).open(PasswordDialogComponent);
    try {
      await tick();
      const win = document.querySelector('.modal[role="dialog"]')!;
      expect(win.getAttribute('aria-modal')).toBe('true');
      expect(document.getElementById(win.getAttribute('aria-labelledby')!)!.textContent).toBe('Change Password');
    } finally {
      stop();
      ref.dismiss();
    }
  });
});

describe('dialog labels never feed change detection', () => {
  it('installed outside the Angular zone, DOM mutations do not trigger change detection (typing hang regression)', async () => {
    const zone = TestBed.inject(NgZone);
    let ticks = 0;
    const sub = zone.onMicrotaskEmpty.subscribe(() => ticks++);
    const stop = zone.runOutsideAngular(() => installDialogLabels(document));
    try {
      await tick();
      ticks = 0;
      const div = document.createElement('div');
      document.body.appendChild(div);
      for (let i = 0; i < 5; i++) {
        div.textContent = 'x' + i;
        await tick();
      }
      div.remove();
      await tick();
      expect(ticks).toBe(0);
    } finally {
      stop();
      sub.unsubscribe();
    }
  });
});
