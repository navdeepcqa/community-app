import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { Any, LegacyScreen } from '../legacy-screen';
import { S3_IMPORTS } from '../s3-imports';

/** Route `#/global` (S3-R041). Port of views/administration/global.html + GlobalConfigurationController.js. */
@Component({
  selector: 'mifos-global-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...S3_IMPORTS],
  templateUrl: './global-config.component.html',
})
export class GlobalConfigComponent extends LegacyScreen implements OnInit {
  configs: Any[] = [];
  readonly GlobalsPerPage = 15;
  filterText = '';
  reverse: Any;

  ngOnInit(): void {
    this.resourceFactory.configurationResource.get().subscribe((data: Any) => {
      for (const c of data.globalConfiguration) {
        c.showEditvalue = true;
        this.configs.push(c);
      }
      this.resourceFactory.cacheResource.get().subscribe((caches: Any) => {
        for (const c of caches ?? []) {
          if (c.cacheType && c.cacheType.id == 2) {
            this.configs.push({ name: 'Is Cache Enabled', enabled: c.enabled, showEditvalue: false });
          }
        }
      });
    });
    if (!this.searchCriteria['config']) {
      this.searchCriteria['config'] = null;
      this.saveSC();
    }
    this.filterText = this.searchCriteria['config'] || '';
  }

  onFilter(): void {
    this.searchCriteria['config'] = this.filterText;
    this.saveSC();
  }

  enable(id: Any, name: string): void {
    this.toggle(id, name, true);
  }

  disable(id: Any, name: string): void {
    this.toggle(id, name, false);
  }

  private toggle(id: Any, name: string, on: boolean): void {
    if (name == 'Is Cache Enabled') {
      this.resourceFactory.cacheResource.update({}, { cacheType: on ? 2 : 1 }).subscribe(() => this.bridge.reloadRoute());
    } else {
      this.resourceFactory.configurationResource
        .update({ id }, { enabled: on ? 'true' : 'false' })
        .subscribe(() => this.bridge.reloadRoute());
    }
  }
}
