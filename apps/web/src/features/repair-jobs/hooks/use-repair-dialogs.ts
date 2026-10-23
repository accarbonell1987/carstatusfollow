'use client';

import { useState } from 'react';

import {
  EMPTY_STAGE_FORM,
  toRepairDetailsForm,
  toStageFormData,
  type RepairDetailsFormData,
  type RepairJob,
  type RepairStage,
  type StageFormData,
} from '../repair-jobs.types';

import type { SearchOption } from '@/shared/components';

type StageOrderMode = 'new' | 'existing';

/** What a delete confirmation is about; both are permanent. */
export type DeleteTarget = { kind: 'stage'; stage: RepairStage } | { kind: 'repair' } | null;

/** Open state and form contents of every dialog on the repair page, apart from the data. */
export function useRepairDialogs() {
  const [detailsForm, setDetailsForm] = useState<RepairDetailsFormData | null>(null);
  const [isHoldOpen, setIsHoldOpen] = useState(false);
  const [holdReason, setHoldReason] = useState('');
  const [isStageOpen, setIsStageOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<RepairStage | null>(null);
  const [stageForm, setStageForm] = useState<StageFormData>(EMPTY_STAGE_FORM);
  const [orderStage, setOrderStage] = useState<RepairStage | null>(null);
  const [orderMode, setOrderMode] = useState<StageOrderMode>('new');
  const [odometerIn, setOdometerIn] = useState('');
  const [pickedOrder, setPickedOrder] = useState<SearchOption | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);

  return {
    details: {
      form: detailsForm,
      setForm: setDetailsForm,
      open: (job: RepairJob) => {
        setDetailsForm(toRepairDetailsForm(job));
      },
      close: () => {
        setDetailsForm(null);
      },
    },
    hold: {
      isOpen: isHoldOpen,
      reason: holdReason,
      setReason: setHoldReason,
      open: () => {
        setHoldReason('');
        setIsHoldOpen(true);
      },
      close: () => {
        setIsHoldOpen(false);
      },
    },
    stage: {
      isOpen: isStageOpen,
      editing: editingStage,
      form: stageForm,
      setForm: setStageForm,
      openAdd: () => {
        setEditingStage(null);
        setStageForm(EMPTY_STAGE_FORM);
        setIsStageOpen(true);
      },
      openEdit: (stage: RepairStage) => {
        setEditingStage(stage);
        setStageForm(toStageFormData(stage));
        setIsStageOpen(true);
      },
      close: () => {
        setIsStageOpen(false);
      },
    },
    stageOrder: {
      stage: orderStage,
      mode: orderMode,
      setMode: setOrderMode,
      odometerIn,
      setOdometerIn,
      picked: pickedOrder,
      setPicked: setPickedOrder,
      /** Opens on a new order, or on picking one the vehicle already has. */
      open: (stage: RepairStage, mode: StageOrderMode = 'new') => {
        setOrderStage(stage);
        setOrderMode(mode);
        setOdometerIn('');
        setPickedOrder(null);
      },
      close: () => {
        setOrderStage(null);
      },
    },
    remove: {
      target: deleteTarget,
      ask: setDeleteTarget,
      close: () => {
        setDeleteTarget(null);
      },
    },
  };
}
