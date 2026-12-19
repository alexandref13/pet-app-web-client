// ON = a loja deixa o tutor escolher; OFF (ou ausente/desconhecido) = o servidor atribui
export type ProfessionalMode = 'ON' | 'OFF';

export type Professional = { id: string; name: string; imageUrl: string | null };

export type ServiceProfessionals = { mode: ProfessionalMode; items: Professional[] };
