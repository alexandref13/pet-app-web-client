// Contrato: ../backend/docs/api/professionals.md#get-storesstore_idservicesservice_idprofessionals (API-023)
export type ProfessionalDto = {
  id: string;
  name: string;
  image_url: string | null;
};

export type ServiceProfessionalsDto = {
  professional_mode: string;
  items: ProfessionalDto[];
};
