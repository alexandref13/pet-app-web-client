// Contrato: ../backend/docs/api/services.md#get-storesstore_idservicesservice_idavailability (API-009/023)
export type SlotDto = {
  starts_at: string;
  ends_at: string;
  local_time: string;
};

export type AvailabilityDayDto = {
  date: string;
  slots: SlotDto[];
};

export type AvailabilityDto = {
  time_zone: string;
  days: AvailabilityDayDto[];
};

export type AvailabilityQueryDto = {
  from: string;
  to: string;
  professional_id?: string;
};
