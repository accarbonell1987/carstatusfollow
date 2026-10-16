import type { HttpHelpers, PaginatedResponse } from '@core/core/services';

import type {
  RepairJob,
  RepairJobStatus,
  RepairStageCreate,
  RepairStageUpdate,
} from '@/types/entities';

// `type`, not `interface`: ServiceExtender requires it (.atl/webapp-architecture.md §4).
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type RepairJobExtensions = {
  /** The repairs a vehicle had, or the one an order belongs to; `open` is active or on hold. */
  listBy: (query: {
    status?: RepairJobStatus | 'open' | undefined;
    vehicleId?: string | undefined;
    serviceOrderId?: string | undefined;
    pageSize?: number | undefined;
  }) => Promise<PaginatedResponse<RepairJob>>;
  addStage: (id: string, stage: RepairStageCreate) => Promise<RepairJob>;
  updateStage: (id: string, stageId: string, changes: RepairStageUpdate) => Promise<RepairJob>;
  removeStage: (id: string, stageId: string) => Promise<RepairJob>;
  reorderStages: (id: string, stageIds: string[]) => Promise<RepairJob>;
  /** Opens a new order for the stage, on the repair's vehicle. */
  openStageOrder: (id: string, stageId: string, odometerIn: number | null) => Promise<RepairJob>;
  /** Links an order opened before, such as the diagnosis visit. */
  linkStageOrder: (id: string, stageId: string, serviceOrderId: string) => Promise<RepairJob>;
  unlinkStageOrder: (id: string, stageId: string) => Promise<RepairJob>;
};

/** Every stage call returns the whole repair, so progress and costs redraw from one source. */
export function createRepairJobExtensions(
  http: HttpHelpers,
  basePath: string
): RepairJobExtensions {
  const stagePath = (id: string, stageId: string) => `${basePath}/${id}/stages/${stageId}`;
  return {
    listBy: (query) => http.get<PaginatedResponse<RepairJob>>(basePath, { ...query }),
    addStage: (id, stage) => http.post<RepairJob>(`${basePath}/${id}/stages`, stage),
    updateStage: (id, stageId, changes) => http.put<RepairJob>(stagePath(id, stageId), changes),
    removeStage: (id, stageId) => http.delete<RepairJob>(stagePath(id, stageId)),
    reorderStages: (id, stageIds) =>
      http.post<RepairJob>(`${basePath}/${id}/stages/reorder`, { stageIds }),
    openStageOrder: (id, stageId, odometerIn) =>
      http.post<RepairJob>(`${stagePath(id, stageId)}/order`, { odometerIn }),
    linkStageOrder: (id, stageId, serviceOrderId) =>
      http.post<RepairJob>(`${stagePath(id, stageId)}/order`, { serviceOrderId }),
    unlinkStageOrder: (id, stageId) => http.delete<RepairJob>(`${stagePath(id, stageId)}/order`),
  };
}
