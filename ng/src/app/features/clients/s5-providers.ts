import { Provider } from '@angular/core';
import { S5Api } from './s5.api';

/** Screen services of slice S5 (Clients, Groups, Centers), provided in the lazily created feature injector. */
export const S5_PROVIDERS: Provider[] = [S5Api];
