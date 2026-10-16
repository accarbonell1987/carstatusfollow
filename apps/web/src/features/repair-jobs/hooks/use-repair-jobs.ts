'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

import {
  ALL_FILTER,
  DEFAULT_STAGE_TITLES,
  OPEN_FILTER,
  PAGE_SIZE,
  type RepairStatusFilter,
} from '../repair-jobs.constants';
import { EMPTY_STAGE_FORM, toRepairJobCreate, type RepairJobFormData } from '../repair-jobs.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { useResourcePage } from '@/hooks/use-resource-page';
import { describeRepairVehicle, routes } from '@/shared';

const EMPTY_FORM: RepairJobFormData = {
  vehicle: null,
  title: '',
  summary: '',
  estimatedEndDate: '',
  areCostsVisible: true,
  stages: DEFAULT_STAGE_TITLES.map((title) => ({ ...EMPTY_STAGE_FORM, title })),
};

/**
 * The repair list, filtered by status and optionally by one vehicle (from its page), and the
 * dialog that opens a new repair. A vehicle in the URL is picked already in that dialog.
 */
export function useRepairJobs() {
  const { repairJobs, vehicles } = useDomainServices();
  const router = useRouter();
  const searchParams = useSearchParams();
  const vehicleId = searchParams.get('vehicleId');
  const isCreateRequested = searchParams.get('new') === '1';
  const [status, setStatus] = useState<RepairStatusFilter>(vehicleId ? ALL_FILTER : OPEN_FILTER);
  const filters = {
    ...(vehicleId ? { vehicleId } : {}),
    ...(status === ALL_FILTER ? {} : { status }),
  };

  const page = useResourcePage({
    service: repairJobs,
    pageSize: PAGE_SIZE,
    emptyForm: EMPTY_FORM,
    toCreate: toRepairJobCreate,
    // Repairs are edited on their own page; the list only opens them.
    toUpdate: () => ({}),
    toForm: () => EMPTY_FORM,
    filters: Object.keys(filters).length > 0 ? filters : undefined,
    onCreated: (job) => {
      router.push(routes.repairJob(job.id));
    },
    messages: {
      created: 'Reparación abierta.',
      updated: 'Reparación actualizada.',
      deleted: 'Reparación borrada.',
    },
  });

  const changeStatusFilter = (next: RepairStatusFilter) => {
    setStatus(next);
    page.actions.setPage(1);
  };

  const openCreate = async () => {
    page.actions.openCreate();
    if (!vehicleId) {
      return;
    }
    try {
      const vehicle = await vehicles.getById(vehicleId);
      page.actions.setFormData({
        ...EMPTY_FORM,
        vehicle: {
          id: vehicle.id,
          label: describeRepairVehicle(vehicle),
          detail: vehicle.customer.name,
        },
      });
    } catch {
      // The picker stays empty and the person picks the vehicle by hand.
    }
  };

  // Coming from "Nueva reparación" on a vehicle: open the dialog once, with the vehicle picked.
  const hasOpenedRequested = useRef(false);
  useEffect(() => {
    if (isCreateRequested && !hasOpenedRequested.current) {
      hasOpenedRequested.current = true;
      void openCreate();
    }
  });

  return { ...page, status, changeStatusFilter, vehicleId, openCreate };
}
