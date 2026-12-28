export type LabSpaceId =
  | 'sala-reunioes'
  | 'bancada-eletronica'
  | 'bancada-motores'
  | 'estacao-simulacao'
  | 'sala-completa';

export type BookingArea =
  | 'Baterias e Eletrônica'
  | 'Motores e Controle'
  | 'Gestão e Negócios'
  | 'Pesquisa / TCC UFMT'
  | 'Extensão / Visita Externa';

export type BookingStatus = 'confirmado' | 'cancelado';

export type SpaceDayStatus = 'livre' | 'parcial' | 'ocupado';

export type QuickShiftId = 'manha' | 'tarde' | 'noite';

export interface LabSpace {
  id: LabSpaceId;
  code: string;
  name: string;
  shortName: string;
  macroArea: string;
  capacity: number;
  summary: string;
  resources: string[];
  isFullRoom?: boolean;
}

export interface QuickShift {
  id: QuickShiftId;
  label: string;
  rangeLabel: string;
  startTime: string;
  endTime: string;
}

export interface LabBooking {
  id: string;
  protocol: string;
  spaceId: LabSpaceId;
  requesterName: string;
  requesterEmail: string;
  area: BookingArea;
  bookingDate: string;
  startTime: string;
  endTime: string;
  participants: number;
  purpose: string;
  rulesAccepted: boolean;
  status: BookingStatus;
  createdBy: string | null;
  visitorToken: string | null;
  createdAt: string;
  isSeed?: boolean;
}

export interface BookingDraft {
  spaceId: LabSpaceId;
  bookingDate: string;
  startTime: string;
  endTime: string;
}

export interface CreateBookingInput {
  spaceId: LabSpaceId;
  requesterName: string;
  requesterEmail: string;
  area: BookingArea;
  bookingDate: string;
  startTime: string;
  endTime: string;
  participants: number;
  purpose: string;
  rulesAccepted: boolean;
  userId?: string | null;
}

export type CreateBookingResult =
  | {
      ok: true;
      booking: LabBooking;
      source: 'supabase' | 'local';
    }
  | {
      ok: false;
      kind: 'validation' | 'capacity' | 'conflict' | 'error';
      message: string;
      conflictingBooking?: LabBooking;
    };

export type CancelBookingResult =
  | { ok: true }
  | { ok: false; message: string };
