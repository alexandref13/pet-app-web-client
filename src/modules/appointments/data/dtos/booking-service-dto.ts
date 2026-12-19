// Serviço da loja lido pelo agendamento (subconjunto de ../backend/docs/api/services.md#get-storesstore_idservices).
// Não há GET /services/{id} público: o serviço é achado na lista paginada da loja
export type BookingServiceDto = {
  id: string;
  store: { id: string; name: string };
  type: string;
  name: string;
  price_cents: number;
  duration_minutes: number;
  accepted_sizes: string[] | null;
  image_url: string | null;
};

export type BookingServicePageDto = {
  items: BookingServiceDto[];
  page: number;
  size: number;
  total_items: number;
  total_pages: number;
};
