import type { DatabaseMetadata } from '@adminjs/sql';

import { buildCatalogResources } from './resources/catalog';
import { buildChatResources } from './resources/chats';
import { buildKycResources } from './resources/kyc';
import { buildOperationResources } from './resources/operations';
import { buildPaymentResources } from './resources/payments';
import { buildReviewResources } from './resources/reviews';
import { buildTripResources } from './resources/trips';
import { buildUserResources } from './resources/users';
import type { ResourceWithOptions } from './resources/types';

export function buildAdminResources(database: DatabaseMetadata): ResourceWithOptions[] {
  return [
    ...buildUserResources(database),
    ...buildKycResources(database),
    ...buildPaymentResources(database),
    ...buildTripResources(database),
    ...buildReviewResources(database),
    ...buildChatResources(database),
    ...buildOperationResources(database),
    ...buildCatalogResources(database),
  ];
}
