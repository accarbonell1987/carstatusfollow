'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import {
  MAX_RECEPTION_PHOTOS,
  mergeDraftFillingEmpty,
  mergeDraftForm,
  suggestReceptionKind,
  toDraftFormState,
  toRepairJobCreate,
  type ReceptionKind,
  type ReceptionPhoto,
} from '../reception';
import {
  describeVehicle,
  toDraftItemCreates,
  toOpenOrderForm,
  toServiceOrderCreate,
  type OpenOrderFormData,
} from '../service-orders.types';

import { useDomainServices } from '@/hooks/use-domain-services';
import { usePlan } from '@/hooks/use-plan';
import { useVehicleCovers } from '@/hooks/use-vehicle-covers';
import {
  EMPTY_INTAKE_FORM,
  getErrorMessage,
  MAX_INTAKE_PHOTOS,
  preparePhoto,
  routes,
} from '@/shared';
import type { AssistantSettings, Customer, DamageZone, Vehicle } from '@/types/entities';

/** A question the assistant asked and what the person answered (the API's `answers` pair). */
interface IntakeAnswer {
  question: string;
  answer: string;
}

/** The questions the person answered, trimmed; empty answers are never sent. */
function toAnsweredQuestions(answers: Record<string, string>): IntakeAnswer[] {
  return Object.entries(answers)
    .map(([question, answer]) => ({ question, answer: answer.trim() }))
    .filter(({ answer }) => answer !== '');
}

const EMPTY_FORM: OpenOrderFormData = {
  vehicle: null,
  odometerIn: '',
  complaint: '',
  intake: EMPTY_INTAKE_FORM,
  draft: null,
};

/** Loads one record by id for the right column; a failure leaves the box empty. */
function useRecord<T>(id: string | null, load: (id: string) => Promise<T>): T | null {
  const [record, setRecord] = useState<{ id: string; value: T } | null>(null);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    if (!id) {
      return;
    }
    let isCurrent = true;
    loadRef
      .current(id)
      .then((value) => {
        if (isCurrent) {
          setRecord({ id, value });
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [id]);

  return record?.id === id ? record.value : null;
}

/**
 * The reception screen: what the person tells the assistant, the boxes it fills, the photos
 * of how the vehicle came in, and whether it opens as an order or as a repair by stages. The
 * assistant proposes the kind and the person confirms it with one tap.
 */
export function useNewReception() {
  const services = useDomainServices();
  const { assistant, serviceOrders, vehicles, customers, customerNotices } = services;
  const router = useRouter();
  const searchParams = useSearchParams();
  const { hasRepairs } = usePlan();
  const [form, setForm] = useState<OpenOrderFormData>(EMPTY_FORM);
  const [story, setStory] = useState('');
  const [photos, setPhotos] = useState<ReceptionPhoto[]>([]);
  // Just picked, waiting for the person to tag them or skip it; not part of the reception yet.
  const [stagedPhotos, setStagedPhotos] = useState<ReceptionPhoto[]>([]);
  const [isAddingPhotos, setIsAddingPhotos] = useState(false);
  const [settings, setSettings] = useState<AssistantSettings | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [chosenKind, setChosenKind] = useState<ReceptionKind | null>(null);
  const [notifyCustomer, setNotifyCustomer] = useState<boolean | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const stagedRef = useRef(stagedPhotos);
  stagedRef.current = stagedPhotos;

  const vehicleId = form.vehicle?.id ?? null;
  const vehicle = useRecord<Vehicle>(vehicleId, (id) => vehicles.getById(id));
  const customer = useRecord<Customer>(vehicle?.customerId ?? null, (id) => customers.getById(id));
  const covers = useVehicleCovers(vehicleId ? [vehicleId] : []);
  const requestedVehicleId = searchParams.get('vehicleId');

  // The assistant's settings say whether it can be used and how the person speaks to it; the
  // notice settings say where "Avisar al cliente" starts.
  useEffect(() => {
    assistant
      .getSettings()
      .then(setSettings)
      .catch(() => undefined);
    customerNotices
      .getSettings()
      .then((noticeSettings) => {
        setNotifyCustomer((current) => current ?? noticeSettings.isOnByDefault);
      })
      .catch(() => {
        setNotifyCustomer((current) => current ?? true);
      });
  }, [assistant, customerNotices]);

  // Opened from a vehicle ("Nueva orden" on its page): it starts with that vehicle picked.
  useEffect(() => {
    if (!requestedVehicleId) {
      return;
    }
    vehicles
      .getById(requestedVehicleId)
      .then((found) => {
        setForm((current) =>
          current.vehicle
            ? current
            : { ...current, vehicle: { id: found.id, label: describeVehicle(found) } }
        );
      })
      .catch(() => undefined);
  }, [vehicles, requestedVehicleId]);

  // Previews are local links: free them when the screen closes.
  useEffect(
    () => () => {
      [...photosRef.current, ...stagedRef.current].forEach((photo) => {
        URL.revokeObjectURL(photo.previewUrl);
      });
    },
    []
  );

  const addPhotos = async (files: File[]) => {
    const room = MAX_RECEPTION_PHOTOS - photos.length;
    if (room <= 0) {
      return;
    }
    setIsAddingPhotos(true);
    try {
      const prepared = await Promise.all(files.slice(0, room).map((file) => preparePhoto(file)));
      setStagedPhotos(
        prepared.map((photo) => ({
          id: crypto.randomUUID(),
          prepared: photo,
          previewUrl: URL.createObjectURL(photo.thumbnail ?? photo.photo),
          zone: null,
        }))
      );
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsAddingPhotos(false);
    }
  };

  /** The staged photos join the reception with the zone the person gave each (null: none). */
  const confirmStagedPhotos = (tagged: { id: string; zone: DamageZone | null }[]) => {
    const zones = new Map(tagged.map(({ id, zone }) => [id, zone]));
    setPhotos((current) => [
      ...current,
      ...stagedRef.current.map((photo) => ({ ...photo, zone: zones.get(photo.id) ?? null })),
    ]);
    setStagedPhotos([]);
  };

  const cancelStagedPhotos = () => {
    stagedRef.current.forEach((photo) => {
      URL.revokeObjectURL(photo.previewUrl);
    });
    setStagedPhotos([]);
  };

  const removePhoto = (id: string) => {
    setPhotos((current) => {
      const removed = current.find((photo) => photo.id === id);
      if (removed) {
        URL.revokeObjectURL(removed.previewUrl);
      }
      return current.filter((photo) => photo.id !== id);
    });
  };

  /** Asks the assistant for a draft; `answered` are the questions the person replied to. */
  const requestDraft = async (
    answered: IntakeAnswer[],
    merge: (current: OpenOrderFormData, drafted: OpenOrderFormData) => OpenOrderFormData
  ) => {
    setIsDrafting(true);
    try {
      const draft = await assistant.createDraft({
        text: story,
        photos: photos.slice(0, MAX_INTAKE_PHOTOS).map((photo) => photo.prepared),
        audio: null,
        vehicleId,
        formState: toDraftFormState(form),
        ...(answered.length > 0 ? { answers: answered } : {}),
      });
      setForm((current) => merge(current, toOpenOrderForm(draft)));
      setAnswers({});
      setChosenKind(null);
      toast.success('Listo: revisá lo que llenó la IA.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsDrafting(false);
    }
  };

  /** Sends the story, the voice note and the photos; the draft fills the boxes it can. */
  const completeWithAssistant = () => requestDraft([], mergeDraftForm);

  /** The same request plus the answered questions; the draft only fills what is empty. */
  const completeWithAnswers = () =>
    requestDraft(toAnsweredQuestions(answers), mergeDraftFillingEmpty);

  /** The order is open by now: a failure here is told, never undone. */
  const addOrderExtras = async (orderId: string): Promise<number> => {
    let failures = 0;
    for (const item of form.draft ? toDraftItemCreates(form.draft) : []) {
      await serviceOrders.addItem(orderId, item).catch(() => (failures += 1));
    }
    for (const photo of photos) {
      await serviceOrders
        .uploadPhoto(orderId, photo.prepared, photo.zone ? { zone: photo.zone } : undefined)
        .catch(() => (failures += 1));
    }
    return failures;
  };

  /** Opens the repair this visit starts and hangs the order on its first stage. */
  const openRepair = async (orderId: string, forVehicleId: string): Promise<string> => {
    const templateId = form.draft?.proposal.repairTemplate?.id ?? null;
    const template = templateId
      ? await services.repairTemplates.getById(templateId).catch(() => null)
      : null;
    const job = await services.repairJobs.create(
      toRepairJobCreate(forVehicleId, form.complaint, template)
    );
    const firstStage = job.stages[0];
    if (firstStage) {
      await services.repairJobs.linkStageOrder(job.id, firstStage.id, orderId);
    }
    return job.id;
  };

  const suggestedKind = suggestReceptionKind(form.draft);
  const kind: ReceptionKind = hasRepairs ? (chosenKind ?? suggestedKind) : 'order';

  const submit = async () => {
    if (!form.vehicle) {
      return;
    }
    setIsSaving(true);
    try {
      const order = await serviceOrders.create({
        ...toServiceOrderCreate(form),
        ...(notifyCustomer === null ? {} : { notifyCustomer }),
      });
      if ((await addOrderExtras(order.id)) > 0) {
        toast.warning(
          'La orden se abrió, pero faltaron algunos ítems o fotos. Sumalos en la orden.'
        );
      }
      if (kind === 'repair') {
        try {
          const repairId = await openRepair(order.id, form.vehicle.id);
          toast.success('Reparación abierta.');
          router.push(routes.repairJob(repairId));
          return;
        } catch (error) {
          toast.warning(
            `La orden se abrió, pero no la reparación (${getErrorMessage(error)}). Abrila desde Reparaciones.`
          );
        }
      } else {
        toast.success('Orden abierta.');
      }
      router.push(routes.serviceOrder(order.id));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return {
    form,
    setForm,
    story,
    setStory,
    photos,
    stagedPhotos,
    isAddingPhotos,
    addPhotos,
    confirmStagedPhotos,
    cancelStagedPhotos,
    removePhoto,
    /** Null while it loads. */
    isAssistantConfigured: settings?.reception.isConfigured ?? null,
    isDrafting,
    canDraft:
      settings?.reception.isConfigured === true &&
      !isDrafting &&
      (story.trim() !== '' || photos.length > 0),
    completeWithAssistant,
    answers,
    setAnswer: (question: string, answer: string) => {
      setAnswers((current) => ({ ...current, [question]: answer }));
    },
    completeWithAnswers,
    vehicle,
    customer,
    coverUrl: vehicleId ? (covers[vehicleId] ?? null) : null,
    canOpenRepairs: hasRepairs,
    kind,
    suggestedKind,
    chooseKind: setChosenKind,
    notifyCustomer: notifyCustomer ?? false,
    setNotifyCustomer,
    isSaving,
    canSubmit: !isSaving && !isDrafting && !isAddingPhotos,
    submit,
  };
}
