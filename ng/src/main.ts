import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { ShellComponent } from './app/shell/shell.component';

// S10: standard Angular application (no AngularJS, no UpgradeModule).
bootstrapApplication(ShellComponent, appConfig).catch((err) => console.error(err));
