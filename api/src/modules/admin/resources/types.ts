import type { DatabaseMetadata } from '@adminjs/sql';
import type { ResourceOptions } from 'adminjs';

export type ResourceWithOptions = {
  resource: ReturnType<DatabaseMetadata['table']>;
  options: ResourceOptions;
};
