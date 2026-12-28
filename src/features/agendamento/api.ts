import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  LAB_OPERATING_HOURS,
  QUICK_SHIFTS,
  addDaysIso,
  buildInitialSeedBookings,
  formatIsoDateLocal,
  getSpaceById,
} from './data';
import type {
  BookingArea,
  BookingStatus,
  CancelBookingResult,
  CreateBookingInput,
  CreateBookingResult,
  LabBooking,
  LabSpace,
  LabSpaceId,
  QuickShift,
  SpaceDayStatus,
} from './types';

export const BOOKINGS_STORAGE_KEY = 'ohmega_lab_bookings_v1';
const VISITOR_TOKEN_KEY = 'ohmega_lab_visitor_token_v1';

const LAB_BOOKING_COLUMNS =
  'id, protocol, space_id, requester_name, requester_email, area, booking_date, start_time, end_time, participants, purpose, rules_accepted, status, created_by, visitor_token, created_at';

interface LabBookingRow {
  id: string;
  protocol: string;
  space_id: LabSpaceId;
  requester_name: string;
  requester_email: string;
  area: BookingArea;
  booking_date: string;
  start_time: string;
  end_time: string;
  participants: number;
  purpose: string;
  rules_accepted: boolean;
  status: BookingStatus;
  created_by: string | null;
  visitor_token: string | null;
  created_at: string;
}

function normalizeTime(value: string): string {
  return value.trim().slice(0, 5);
}

export function timeToMinutes(hhmm: string): number | null {
  const normalized = normalizeTime(hhmm);
  if (!/^\d{2}:\d{2}$/.test(normalized)) return null;
  const [h, m] = normalized.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function spacesConflict(spaceA: LabSpaceId, spaceB: LabSpaceId): boolean {
  if (spaceA === spaceB) return true;
  return spaceA === 'sala-completa' || spaceB === 'sala-completa';
}

export function intervalsOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a0 = timeToMinutes(startA);
  const a1 = timeToMinutes(endA);
  const b0 = timeToMinutes(startB);
  const b1 = timeToMinutes(endB);
  if (a0 === null || a1 === null || b0 === null || b1 === null) return false;
  return a0 < b1 && a1 > b0;
}

export function findBookingConflict(
  candidate: Pick<CreateBookingInput, 'spaceId' | 'bookingDate' | 'startTime' | 'endTime'>,
  existingBookings: readonly LabBooking[],
): LabBooking | undefined {
  return existingBookings.find(
    booking =>
      booking.status === 'confirmado' &&
      booking.bookingDate === candidate.bookingDate &&
      spacesConflict(candidate.spaceId, booking.spaceId) &&
      intervalsOverlap(candidate.startTime, candidate.endTime, booking.startTime, booking.endTime),
  );
}

export function formatConflictMessage(targetSpaceId: LabSpaceId, conflict: LabBooking): string {
  const existingSpace = getSpaceById(conflict.spaceId);
  if (conflict.spaceId === targetSpaceId) {
    return `Conflito de horário: ${existingSpace.name} já possui reserva confirmada por ${conflict.requesterName} das ${conflict.startTime} às ${conflict.endTime}.`;
  }
  if (conflict.spaceId === 'sala-completa') {
    return `Conflito com Sala Completa: o laboratório inteiro já está reservado por ${conflict.requesterName} das ${conflict.startTime} às ${conflict.endTime}.`;
  }
  return `Conflito de espaço integrado: ${existingSpace.name} já está reservada por ${conflict.requesterName} das ${conflict.startTime} às ${conflict.endTime}, impedindo a reserva da Sala Completa.`;
}

export function getVisitorToken(): string {
  try {
    const existing = localStorage.getItem(VISITOR_TOKEN_KEY);
    if (existing) return existing;
    const created = `vis-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
    localStorage.setItem(VISITOR_TOKEN_KEY, created);
    return created;
  } catch {
    return 'vis-fallback';
  }
}

function readStoredBookings(): LabBooking[] {
  try {
    const raw = localStorage.getItem(BOOKINGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LabBooking[]) : [];
  } catch {
    return [];
  }
}

function writeStoredBookings(bookings: LabBooking[]): void {
  try {
    localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Ambiente sem escrita em storage mantém fluxo em memória da chamada.
  }
}

function mapRowToBooking(row: LabBookingRow): LabBooking {
  return {
    id: row.id,
    protocol: row.protocol,
    spaceId: row.space_id,
    requesterName: row.requester_name,
    requesterEmail: row.requester_email,
    area: row.area,
    bookingDate: row.booking_date,
    startTime: normalizeTime(row.start_time),
    endTime: normalizeTime(row.end_time),
    participants: row.participants,
    purpose: row.purpose,
    rulesAccepted: row.rules_accepted,
    status: row.status,
    createdBy: row.created_by,
    visitorToken: row.visitor_token,
    createdAt: row.created_at,
  };
}

function sortBookings(bookings: LabBooking[]): LabBooking[] {
  return [...bookings].sort((a, b) => {
    const dateCompare = a.bookingDate.localeCompare(b.bookingDate);
    return dateCompare !== 0 ? dateCompare : a.startTime.localeCompare(b.startTime);
  });
}

export function getLocalBookingsSnapshot(referenceDateIso: string = formatIsoDateLocal()): LabBooking[] {
  const seeds = buildInitialSeedBookings(referenceDateIso);
  const stored = readStoredBookings();
  const byId = new Map<string, LabBooking>();
  for (const seed of seeds) byId.set(seed.id, seed);
  for (const item of stored) byId.set(item.id, item);
  return sortBookings(Array.from(byId.values()).filter(item => item.status === 'confirmado'));
}

export async function fetchRemoteBookings(): Promise<LabBooking[] | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('lab_bookings')
      .select(LAB_BOOKING_COLUMNS)
      .eq('status', 'confirmado')
      .order('booking_date', { ascending: true })
      .order('start_time', { ascending: true });
    if (error || !Array.isArray(data) || data.length === 0) return null;
    const stored = readStoredBookings();
    const cancelledIds = new Set(stored.filter(b => b.status === 'cancelado').map(b => b.id));
    const byId = new Map<string, LabBooking>();
    for (const row of data as LabBookingRow[]) {
      if (!cancelledIds.has(row.id)) byId.set(row.id, mapRowToBooking(row));
    }
    for (const item of stored) {
      if (item.status === 'confirmado' && !byId.has(item.id)) byId.set(item.id, item);
    }
    return sortBookings(Array.from(byId.values()));
  } catch {
    return null;
  }
}

export async function listBookings(referenceDateIso: string = formatIsoDateLocal()): Promise<LabBooking[]> {
  const remote = await fetchRemoteBookings();
  return remote ?? getLocalBookingsSnapshot(referenceDateIso);
}

export function generateBookingProtocol(bookingDate: string, existing: readonly LabBooking[]): string {
  const year = /^\d{4}/.test(bookingDate) ? bookingDate.slice(0, 4) : String(new Date().getFullYear());
  const used = new Set(existing.map(b => b.protocol));
  for (let attempt = 0; attempt < 50; attempt++) {
    const code = String(Math.floor(1000 + Math.random() * 9000));
    const protocol = `OHM-${year}-${code}`;
    if (!used.has(protocol)) return protocol;
  }
  return `OHM-${year}-${String(Date.now()).slice(-4)}`;
}

export function validateBookingInput(
  input: CreateBookingInput,
  existingBookings: readonly LabBooking[],
): CreateBookingResult | null {
  const space = getSpaceById(input.spaceId);
  if (input.requesterName.trim().length < 3) {
    return { ok: false, kind: 'validation', message: 'Informe o nome completo da pessoa responsável.' };
  }
  if (!/^\S+@\S+\.\S+$/.test(input.requesterEmail.trim())) {
    return { ok: false, kind: 'validation', message: 'Informe um e-mail institucional ou de contato válido.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.bookingDate)) {
    return { ok: false, kind: 'validation', message: 'Selecione uma data válida para o agendamento.' };
  }
  const startMin = timeToMinutes(input.startTime);
  const endMin = timeToMinutes(input.endTime);
  const openMin = timeToMinutes(LAB_OPERATING_HOURS.open) ?? 450;
  const closeMin = timeToMinutes(LAB_OPERATING_HOURS.close) ?? 1320;
  if (startMin === null || endMin === null) {
    return { ok: false, kind: 'validation', message: 'Informe horários válidos de início e término.' };
  }
  if (endMin <= startMin) {
    return { ok: false, kind: 'validation', message: 'O horário de término deve ser posterior ao horário de início.' };
  }
  if (startMin < openMin || endMin > closeMin) {
    return {
      ok: false,
      kind: 'validation',
      message: `O laboratório funciona das ${LAB_OPERATING_HOURS.open} às ${LAB_OPERATING_HOURS.close}. Ajuste a faixa horária.`,
    };
  }
  if (endMin - startMin < LAB_OPERATING_HOURS.minDurationMinutes) {
    return { ok: false, kind: 'validation', message: 'A reserva deve ter duração mínima de 30 minutos.' };
  }
  if (!Number.isInteger(input.participants) || input.participants < 1) {
    return { ok: false, kind: 'validation', message: 'Informe ao menos 1 participante.' };
  }
  if (input.participants > space.capacity) {
    return {
      ok: false,
      kind: 'capacity',
      message: `Limite de capacidade excedido: ${space.name} comporta até ${space.capacity} pessoas.`,
    };
  }
  if (input.purpose.trim().length < 8) {
    return { ok: false, kind: 'validation', message: 'Descreva a finalidade técnica ou acadêmica da reserva.' };
  }
  if (!input.rulesAccepted) {
    return {
      ok: false,
      kind: 'validation',
      message: 'Confirme conformidade com o Regimento Interno e o uso obrigatório de calçado fechado.',
    };
  }
  const conflict = findBookingConflict(input, existingBookings);
  if (conflict) {
    return {
      ok: false,
      kind: 'conflict',
      message: formatConflictMessage(input.spaceId, conflict),
      conflictingBooking: conflict,
    };
  }
  return null;
}

export async function createBooking(
  input: CreateBookingInput,
  referenceDateIso: string = formatIsoDateLocal(),
): Promise<CreateBookingResult> {
  const current = await listBookings(referenceDateIso);
  const validationError = validateBookingInput(input, current);
  if (validationError) return validationError;

  const visitorToken = getVisitorToken();
  const newBooking: LabBooking = {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `bk-${Date.now()}`,
    protocol: generateBookingProtocol(input.bookingDate, current),
    spaceId: input.spaceId,
    requesterName: input.requesterName.trim(),
    requesterEmail: input.requesterEmail.trim(),
    area: input.area,
    bookingDate: input.bookingDate,
    startTime: normalizeTime(input.startTime),
    endTime: normalizeTime(input.endTime),
    participants: input.participants,
    purpose: input.purpose.trim(),
    rulesAccepted: true,
    status: 'confirmado',
    createdBy: input.userId ?? null,
    visitorToken,
    createdAt: new Date().toISOString(),
  };

  let source: 'supabase' | 'local' = 'local';
  if (isSupabaseConfigured) {
    try {
      const { data, error } = await supabase
        .from('lab_bookings')
        .insert({
          id: newBooking.id,
          protocol: newBooking.protocol,
          space_id: newBooking.spaceId,
          requester_name: newBooking.requesterName,
          requester_email: newBooking.requesterEmail,
          area: newBooking.area,
          booking_date: newBooking.bookingDate,
          start_time: newBooking.startTime,
          end_time: newBooking.endTime,
          participants: newBooking.participants,
          purpose: newBooking.purpose,
          rules_accepted: true,
          status: 'confirmado',
          created_by: newBooking.createdBy,
          visitor_token: newBooking.visitorToken,
        })
        .select(LAB_BOOKING_COLUMNS)
        .single();
      if (!error && data) source = 'supabase';
    } catch {
      source = 'local';
    }
  }

  const stored = readStoredBookings();
  writeStoredBookings([...stored.filter(b => b.id !== newBooking.id), newBooking]);
  return { ok: true, booking: newBooking, source };
}

export function canCancelBooking(booking: LabBooking, currentUserId?: string | null): boolean {
  if (booking.status !== 'confirmado') return false;
  if (currentUserId && booking.createdBy === currentUserId) return true;
  return Boolean(booking.visitorToken && booking.visitorToken === getVisitorToken());
}

export async function cancelBooking(
  booking: LabBooking,
  currentUserId?: string | null,
): Promise<CancelBookingResult> {
  if (!canCancelBooking(booking, currentUserId)) {
    return { ok: false, message: 'Somente a pessoa responsável pela reserva pode cancelá-la.' };
  }
  if (isSupabaseConfigured) {
    try {
      await supabase
        .from('lab_bookings')
        .update({ status: 'cancelado' })
        .eq('id', booking.id)
        .select('id');
    } catch {
      // Mantém cancelamento sincronizado localmente caso sem sessão ou RLS.
    }
  }
  const stored = readStoredBookings();
  const updated: LabBooking = { ...booking, status: 'cancelado' };
  writeStoredBookings([...stored.filter(b => b.id !== booking.id), updated]);
  return { ok: true };
}

export function getSpaceDayStatus(
  spaceId: LabSpaceId,
  bookingDate: string,
  bookings: readonly LabBooking[],
): SpaceDayStatus {
  const hasAnyConflict = bookings.some(
    b => b.status === 'confirmado' && b.bookingDate === bookingDate && spacesConflict(spaceId, b.spaceId),
  );
  if (!hasAnyConflict) return 'livre';
  const occupiedShifts = QUICK_SHIFTS.filter(shift =>
    Boolean(findBookingConflict({ spaceId, bookingDate, startTime: shift.startTime, endTime: shift.endTime }, bookings)),
  );
  return occupiedShifts.length === QUICK_SHIFTS.length ? 'ocupado' : 'parcial';
}

export function findShiftConflict(
  spaceId: LabSpaceId,
  bookingDate: string,
  shift: QuickShift,
  bookings: readonly LabBooking[],
): LabBooking | undefined {
  return findBookingConflict(
    { spaceId, bookingDate, startTime: shift.startTime, endTime: shift.endTime },
    bookings,
  );
}

export function countBookingsInWindow(bookings: readonly LabBooking[], startDateIso: string, days = 7): number {
  const endDateIso = addDaysIso(startDateIso, days - 1);
  return bookings.filter(
    b => b.status === 'confirmado' && b.bookingDate >= startDateIso && b.bookingDate <= endDateIso,
  ).length;
}

function escapeIcsText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}

export function buildBookingIcs(booking: LabBooking, space: LabSpace): string {
  const dateCompact = booking.bookingDate.replace(/-/g, '');
  const startCompact = `${ normalizeTime(booking.startTime).replace(':', '') }00`;
  const endCompact = `${ normalizeTime(booking.endTime).replace(':', '') }00`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const description = escapeIcsText(
    `Protocolo: ${booking.protocol}\nResponsável: ${booking.requesterName}\nVínculo: ${booking.area}\nParticipantes: ${booking.participants}\nFinalidade: ${booking.purpose}`,
  );
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ohmega UFMT//Sistema de Agendamento//PT-BR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${booking.protocol}@ohmega.ufmt.br`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${dateCompact}T${startCompact}`,
    `DTEND:${dateCompact}T${endCompact}`,
    `SUMMARY:${escapeIcsText(`Reserva Ohmega (${booking.protocol}) - ${space.shortName}`)}`,
    `LOCATION:${escapeIcsText(`${space.name} — FAET/DENE UFMT`)}`,
    `DESCRIPTION:${description}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export function downloadBookingIcs(booking: LabBooking, space: LabSpace): void {
  const ics = buildBookingIcs(booking, space);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${booking.protocol.toLowerCase()}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
