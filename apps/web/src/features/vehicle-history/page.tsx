'use client';

import { HistoryIcon } from 'lucide-react';

import { HistoryFilters, HistoryVehicleList } from './components';
import { useHistorySearch } from './hooks';
import { countActiveFilters } from './vehicle-history.types';

import { CrudPageLayout, Pagination, SearchInput } from '@/shared/components';

/** Finds a vehicle by plate, VIN or owner, narrowed by type, year, odometer and last visit. */
export function VehicleHistorySearchPage() {
  const history = useHistorySearch();
  const totalPages = Math.max(1, Math.ceil(history.total / history.pageSize));

  return (
    <CrudPageLayout
      icon={<HistoryIcon className="h-8 w-8" />}
      title="Historial"
      description="Buscá un vehículo y mirá todo lo que se le hizo: visitas, recepción, repuestos y gastos."
      total={history.total}
      countLabel={history.total === 1 ? 'vehículo' : 'vehículos'}
      createLabel=""
      error={history.loadError}
      searchInput={
        <div className="flex w-full flex-col gap-4">
          <SearchInput
            value={history.search}
            onChange={history.setSearch}
            placeholder="Patente, VIN, marca, modelo o dueño"
            label="Buscar vehículos"
          />
          <HistoryFilters
            filters={history.filters}
            activeCount={countActiveFilters(history.filters)}
            onChange={history.setFilters}
            onClear={history.clearFilters}
          />
        </div>
      }
      pagination={
        totalPages > 1 ? (
          <Pagination
            page={history.page}
            totalPages={totalPages}
            onPrevious={() => {
              history.setPage(Math.max(1, history.page - 1));
            }}
            onNext={() => {
              history.setPage(Math.min(totalPages, history.page + 1));
            }}
          />
        ) : undefined
      }
    >
      <HistoryVehicleList vehicles={history.items} isLoading={history.isLoading} />
    </CrudPageLayout>
  );
}
