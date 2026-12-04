import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { ADMIN_IMPORTS } from '../admin-imports';
import { GlobalConfigApi, GlobalConfiguration } from './global.api';
import { NavigationService } from '../../../core/navigation.service';
import { injectFilterMemory } from '../../../core/search-criteria.service';

/** A row of the configuration list: a global configuration, or the "Is Cache Enabled" row. */
interface ConfigRow extends GlobalConfiguration {
  showEditvalue: boolean;
}

const CACHE_ROW = 'Is Cache Enabled';

/** Route `#/global` (S3-R041). Port of views/administration/global.html + GlobalConfigurationController.js. */
@Component({
  selector: 'mifos-global-config',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  preserveWhitespaces: true,
  imports: [...ADMIN_IMPORTS],
  templateUrl: './global-config.component.html',
})
export class GlobalConfigComponent implements OnInit {
  private readonly api = inject(GlobalConfigApi);
  private readonly nav = inject(NavigationService);
  private readonly memory = injectFilterMemory('config');
  configs: ConfigRow[] = [];
  readonly GlobalsPerPage = 15;
  filterText = '';
  reverse = false;
  pager = { page: 1 };
  errorDetails: unknown[] | undefined = undefined;

  ngOnInit(): void {
    this.api.list().subscribe((data) => {
      for (const c of data.globalConfiguration) {
        this.configs.push({ ...c, showEditvalue: true });
      }
      this.api.caches().subscribe((caches) => {
        for (const c of caches ?? []) {
          if (c.cacheType && c.cacheType.id == 2) {
            this.configs.push({ name: CACHE_ROW, enabled: c.enabled, showEditvalue: false });
          }
        }
      });
    });
    this.filterText = this.memory.read();
  }

  onFilter(): void {
    this.memory.write(this.filterText);
  }

  enable(id: number | undefined, name: string): void {
    this.toggle(id, name, true);
  }

  disable(id: number | undefined, name: string): void {
    this.toggle(id, name, false);
  }

  private toggle(id: number | undefined, name: string, on: boolean): void {
    if (name == CACHE_ROW) {
      this.api.setCache(on ? 2 : 1).subscribe(() => this.nav.reload());
    } else {
      this.api.setEnabled(id, on).subscribe(() => this.nav.reload());
    }
  }
}
