import type { DatabaseMetadata } from '@adminjs/sql';

import { readOnlyResource } from './helpers';
import type { ResourceWithOptions } from './types';

export function buildCatalogResources(database: DatabaseMetadata): ResourceWithOptions[] {
  return [
    {
      resource: database.table('cities'),
      options: readOnlyResource({
        id: 'cities',
        navigation: { name: 'Catalog', icon: 'MapPin' },
        titleProperty: 'name',
        sort: { sortBy: 'population', direction: 'desc' },
        listProperties: ['id', 'country_code', 'admin1_name', 'name', 'population', 'updated_at'],
        showProperties: [
          'id',
          'country_code',
          'admin1_code',
          'admin1_name',
          'name',
          'slug',
          'search_name',
          'latitude',
          'longitude',
          'population',
          'feature_code',
          'created_at',
          'updated_at',
        ],
        filterProperties: ['country_code', 'admin1_name', 'name', 'feature_code', 'updated_at'],
        properties: {
          center: { isVisible: false },
        },
      }),
    },
    {
      resource: database.table('car_makes'),
      options: readOnlyResource({
        id: 'carMakes',
        navigation: { name: 'Catalog', icon: 'Car' },
        titleProperty: 'name',
        sort: { sortBy: 'name', direction: 'asc' },
        listProperties: ['id', 'name', 'source', 'source_year', 'imported_at'],
        showProperties: [
          'id',
          'name',
          'normalized_name',
          'source',
          'source_year',
          'imported_at',
          'updated_at',
        ],
        filterProperties: ['name', 'source', 'source_year', 'imported_at'],
      }),
    },
    {
      resource: database.table('car_models'),
      options: readOnlyResource({
        id: 'carModels',
        navigation: { name: 'Catalog', icon: 'CarFront' },
        titleProperty: 'name',
        sort: { sortBy: 'name', direction: 'asc' },
        listProperties: ['id', 'make_id', 'name', 'source', 'source_year', 'imported_at'],
        showProperties: [
          'id',
          'make_id',
          'name',
          'normalized_name',
          'source',
          'source_year',
          'imported_at',
          'updated_at',
        ],
        filterProperties: ['make_id', 'name', 'source', 'source_year', 'imported_at'],
      }),
    },
    {
      resource: database.table('car_model_years'),
      options: readOnlyResource({
        id: 'carModelYears',
        navigation: { name: 'Catalog', icon: 'Calendar' },
        titleProperty: 'year',
        sort: { sortBy: 'year', direction: 'desc' },
        listProperties: ['id', 'model_id', 'year', 'source', 'imported_at'],
        showProperties: ['id', 'model_id', 'year', 'source', 'imported_at', 'updated_at'],
        filterProperties: ['model_id', 'year', 'source', 'imported_at'],
      }),
    },
  ];
}
