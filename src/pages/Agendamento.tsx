import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  FileText,
  Printer,
  Trash2,
  Users,
} from 'lucide-react';
import PublicLayout from '../components/PublicLayout';
import { BTN_LIGHT_SECONDARY } from '../components/EquipeSecoes';
import { useAuth } from '../features/auth/useAuth';
import BookingFormModal from '../features/agendamento/BookingFormModal';
import {
  canCancelBooking,
  cancelBooking,
  countBookingsInWindow,
  createBooking,
  downloadBookingIcs,
  findShiftConflict,
  getSpaceDayStatus,
  listBookings,
} from '../features/agendamento/api';
import {
  LAB_OPERATING_HOURS,
  LAB_SPACES,
  QUICK_SHIFTS,
  addDaysIso,
  formatDayChipPtBr,
  formatFullDatePtBr,
  formatIsoDateLocal,
  getSpaceById,
  getUpcomingWeekDates,
} from '../features/agendamento/data';
import type {
  BookingDraft,
  CreateBookingInput,
  LabBooking,
  LabSpaceId,
  SpaceDayStatus,
} from '../features/agendamento/types';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { exportToCSV } from '../lib/csv';
import { REGIMENTO_INTERNO_PDF_URL, isGuestProfile } from '../lib/publicMode';

const STATUS_BADGE: Record<SpaceDayStatus, { label: string; className: string }> = {
  livre: {
    label: 'Livre',
    className: 'bg-ohmega-green-50 text-ohmega-green-700 border border-ohmega-green/40',
  },
  parcial: {
    label: 'Parcial',
    className: 'bg-warn-bg text-warn border border-warn/30',
  },
  ocupado: {
    label: 'Ocupado',
    className: 'bg-danger-bg text-danger border border-danger/30',
  },
};

export default function Agendamento() {
  useDocumentTitle('Agendamento do Laboratório e Sala');
  const { profile } = useAuth();
  const realUser = isGuestProfile(profile) ? null : profile;

  const todayIso = useMemo(() => formatIsoDateLocal(), []);
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedSpaceId, setSelectedSpaceId] = useState<LabSpaceId | 'all'>('all');
  const [bookings, setBookings] = useState<LabBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<LabBooking | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [draft, setDraft] = useState<BookingDraft>({
    spaceId: 'bancada-eletronica',
    bookingDate: todayIso,
    startTime: '08:00',
    endTime: '12:00',
  });

  const refreshBookings = useCallback(async () => {
    const data = await listBookings(todayIso);
    setBookings(data);
    setLoading(false);
  }, [todayIso]);

  useEffect(() => {
    let active = true;
    listBookings(todayIso).then(data => {
      if (!active) return;
      setBookings(data);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [todayIso]);

  const weekDates = useMemo(() => getUpcomingWeekDates(selectedDate, 7), [selectedDate]);
  const weeklyCount = useMemo(
    () => countBookingsInWindow(bookings, todayIso, 7),
    [bookings, todayIso],
  );

  const dayBookings = useMemo(
    () =>
      bookings.filter(
        b =>
          b.bookingDate === selectedDate &&
          (selectedSpaceId === 'all' || b.spaceId === selectedSpaceId),
      ),
    [bookings, selectedDate, selectedSpaceId],
  );

  const shiftSpaces = useMemo(
    () =>
      selectedSpaceId === 'all'
        ? LAB_SPACES
        : LAB_SPACES.filter(space => space.id === selectedSpaceId),
    [selectedSpaceId],
  );

  function openNewBooking(spaceId?: LabSpaceId, startTime = '08:00', endTime = '12:00') {
    setFormError(null);
    setDraft({
      spaceId: spaceId ?? (selectedSpaceId === 'all' ? 'bancada-eletronica' : selectedSpaceId),
      bookingDate: selectedDate,
      startTime,
      endTime,
    });
    setModalOpen(true);
  }

  async function handleCreate(input: CreateBookingInput) {
    setSubmitting(true);
    setFormError(null);
    const result = await createBooking(input, todayIso);
    setSubmitting(false);

    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    setModalOpen(false);
    setSelectedDate(result.booking.bookingDate);
    setReceipt(result.booking);
    setFeedback(`Reserva confirmada com protocolo ${result.booking.protocol}.`);
    await refreshBookings();
  }

  async function handleCancel(booking: LabBooking) {
    const result = await cancelBooking(booking, realUser?.id);
    if (!result.ok) {
      setFeedback(result.message);
      return;
    }
    if (receipt?.id === booking.id) setReceipt(null);
    setFeedback(`Reserva ${booking.protocol} cancelada.`);
    await refreshBookings();
  }

  function handleExportUsageCsv() {
    exportToCSV(
      `ohmega-registros-uso-laboratorio-${todayIso}.csv`,
      [
        'Protocolo',
        'Data',
        'Início',
        'Término',
        'Espaço',
        'Responsável',
        'Área / Vínculo',
        'Participantes',
        'Finalidade',
        'Status',
      ],
      bookings.map(b => [
        b.protocol,
        b.bookingDate,
        b.startTime,
        b.endTime,
        getSpaceById(b.spaceId).name,
        b.requesterName,
        b.area,
        b.participants,
        b.purpose,
        b.status,
      ]),
    );
  }

  return (
    <PublicLayout>
      <section aria-labelledby="titulo-agendamento" className="border-b border-night-line bg-night text-soft">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
            FAET/DENE · UFMT · Sistema de Reservas
          </p>
          <h1
            id="titulo-agendamento"
            className="mt-3 text-3xl font-extrabold uppercase leading-tight tracking-[0.03em] sm:text-4xl"
          >
            Agendamento do Laboratório e Sala
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-night-mute sm:text-lg">
            Reserve bancadas de eletrônica, ensaios de motores, estação de simulação OpenDSS ou a
            sala completa da equipe Ohmega. Verificação automática de conflitos de horário e
            registro aberto de utilização multiusuária para pesquisa, desenvolvimento e extensão.
          </p>

          <dl className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Espaços disponíveis
              </dt>
              <dd className="mt-1.5 text-2xl font-extrabold text-soft tabular-nums">
                {LAB_SPACES.length} ambientes
              </dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Reservas nos próximos 7 dias
              </dt>
              <dd className="mt-1.5 text-2xl font-extrabold text-soft tabular-nums">
                {weeklyCount} confirmadas
              </dd>
            </div>
            <div className="rounded-card border border-night-line bg-night-2 p-5">
              <dt className="text-[11px] font-bold uppercase tracking-[0.08em] text-night-mute">
                Horário de funcionamento
              </dt>
              <dd className="mt-1.5 text-2xl font-extrabold text-soft tabular-nums">
                {LAB_OPERATING_HOURS.open} às {LAB_OPERATING_HOURS.close}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap print:hidden">
            <button type="button" onClick={() => openNewBooking()} className="btn-primary">
              <CalendarPlus aria-hidden="true" className="h-4 w-4" />
              Nova Reserva
            </button>
            <a
              href={REGIMENTO_INTERNO_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              <FileText aria-hidden="true" className="h-4 w-4" />
              Regimento Interno (PDF)
              <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
            </a>
            <Link to="/regras" className="btn-secondary">
              Regras de Uso e Segurança
            </Link>
          </div>
        </div>
      </section>

      <div className="bg-soft text-ink">
        <div className="mx-auto w-full max-w-[1200px] space-y-10 px-5 py-10 sm:px-8 sm:py-14">
          {receipt && (
            <section
              role="status"
              aria-label="Comprovante de reserva confirmada"
              className="rounded-card border border-ohmega-green/50 bg-ohmega-green-50 p-5 sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-ohmega-green-700" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700">
                      Comprovante de reserva confirmada
                    </p>
                    <h2 className="mt-1 text-lg font-extrabold text-ink tabular-nums">
                      Protocolo {receipt.protocol}
                    </h2>
                    <p className="mt-1 text-sm text-graphite">
                      {getSpaceById(receipt.spaceId).name} · {formatFullDatePtBr(receipt.bookingDate)} ·{' '}
                      {receipt.startTime} às {receipt.endTime} · {receipt.requesterName}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => downloadBookingIcs(receipt, getSpaceById(receipt.spaceId))}
                    className={BTN_LIGHT_SECONDARY}
                  >
                    <Download aria-hidden="true" className="h-4 w-4" />
                    Baixar .ics
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className={BTN_LIGHT_SECONDARY}
                  >
                    <Printer aria-hidden="true" className="h-4 w-4" />
                    Imprimir comprovante
                  </button>
                </div>
              </div>
            </section>
          )}

          {feedback && !receipt && (
            <div role="status" className="rounded-control border border-line bg-paper px-4 py-3 text-sm font-semibold text-ink">
              {feedback}
            </div>
          )}

          <section aria-labelledby="titulo-espacos">
            <div className="flex flex-col gap-3 border-b-2 border-ohmega-green pb-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
                  01 · Ambientes e disponibilidade
                </p>
                <h2 id="titulo-espacos" className="mt-1 text-2xl font-extrabold uppercase tracking-[0.03em]">
                  Selecione o Espaço
                </h2>
              </div>
              {selectedSpaceId !== 'all' && (
                <button
                  type="button"
                  onClick={() => setSelectedSpaceId('all')}
                  className="self-start text-xs font-bold text-ohmega-green-700 underline underline-offset-4 sm:self-auto"
                >
                  Mostrar todos os espaços
                </button>
              )}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {LAB_SPACES.map(space => {
                const status = getSpaceDayStatus(space.id, selectedDate, bookings);
                const badge = STATUS_BADGE[status];
                const isSelected = selectedSpaceId === space.id;
                return (
                  <button
                    key={space.id}
                    type="button"
                    onClick={() => setSelectedSpaceId(isSelected ? 'all' : space.id)}
                    className={`flex flex-col justify-between rounded-card border bg-paper p-5 text-left transition-colors ${
                      isSelected ? 'border-ohmega-green-700 ring-1 ring-ohmega-green-700' : 'border-line hover:border-ink/40'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
                          {space.code} · {space.macroArea}
                        </span>
                        <span className={`rounded-control px-2 py-0.5 text-[11px] font-bold uppercase ${badge.className}`}>
                          {badge.label}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-extrabold text-ink">{space.name}</h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-graphite">{space.summary}</p>
                    </div>
                    <div className="mt-4 flex items-center gap-2 border-t border-line pt-3 text-xs font-semibold text-mute">
                      <Users aria-hidden="true" className="h-3.5 w-3.5 text-ohmega-green-700" />
                      <span className="tabular-nums">Capacidade: até {space.capacity} pessoas</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-labelledby="titulo-agenda-dia">
            <div className="flex flex-col gap-4 border-b-2 border-ohmega-green pb-3 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
                  02 · Calendário e turnos rápidos
                </p>
                <h2 id="titulo-agenda-dia" className="mt-1 text-2xl font-extrabold uppercase tracking-[0.03em]">
                  {formatFullDatePtBr(selectedDate)}
                </h2>
              </div>

              <div className="flex flex-wrap items-end gap-2 print:hidden">
                <div>
                  <label htmlFor="filtro-data-lab" className="mb-1 block text-[11px] font-bold uppercase tracking-[0.08em] text-graphite">
                    Escolher data
                  </label>
                  <input
                    id="filtro-data-lab"
                    type="date"
                    value={selectedDate}
                    onChange={e => e.target.value && setSelectedDate(e.target.value)}
                    className="min-h-10 rounded-control border border-ink/20 bg-paper px-3 text-sm font-semibold text-ink tabular-nums"
                    style={{ colorScheme: 'light' }}
                  />
                </div>
                <button type="button" onClick={() => setSelectedDate(addDaysIso(selectedDate, -1))} aria-label="Dia anterior" className={BTN_LIGHT_SECONDARY}>
                  <ChevronLeft aria-hidden="true" className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setSelectedDate(todayIso)} className={BTN_LIGHT_SECONDARY}>
                  Hoje
                </button>
                <button type="button" onClick={() => setSelectedDate(addDaysIso(selectedDate, 1))} aria-label="Próximo dia" className={BTN_LIGHT_SECONDARY}>
                  <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-5 flex gap-2 overflow-x-auto pb-2 print:hidden">
              {weekDates.map(dateIso => {
                const { weekday, dayMonth } = formatDayChipPtBr(dateIso);
                const active = dateIso === selectedDate;
                return (
                  <button
                    key={dateIso}
                    type="button"
                    onClick={() => setSelectedDate(dateIso)}
                    className={`min-w-[82px] shrink-0 rounded-control border px-3 py-2 text-center transition-colors ${
                      active
                        ? 'border-ohmega-green-700 bg-night text-soft'
                        : 'border-line bg-paper text-ink hover:border-ink/40'
                    }`}
                  >
                    <span className={`block text-[11px] font-bold uppercase ${active ? 'text-ohmega-green' : 'text-mute'}`}>
                      {weekday}
                    </span>
                    <span className="mt-0.5 block text-sm font-extrabold tabular-nums">{dayMonth}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-6 space-y-4">
              {shiftSpaces.map(space => (
                <article key={space.id} className="rounded-card border border-line bg-paper p-5">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="text-base font-extrabold text-ink">{space.name}</h3>
                    <span className="text-xs font-semibold text-mute tabular-nums">
                      {space.code} · até {space.capacity} pessoas
                    </span>
                  </div>
                  <div className="mt-4 grid gap-3 md:grid-cols-3">
                    {QUICK_SHIFTS.map(shift => {
                      const conflict = findShiftConflict(space.id, selectedDate, shift, bookings);
                      return (
                        <div
                          key={shift.id}
                          className={`flex flex-col justify-between rounded-control border p-3.5 ${
                            conflict ? 'border-danger/30 bg-danger-bg/60' : 'border-ohmega-green/35 bg-ohmega-green-50/70'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-ink tabular-nums">
                                {shift.rangeLabel}
                              </span>
                              <span className={`text-[11px] font-bold uppercase ${conflict ? 'text-danger' : 'text-ohmega-green-700'}`}>
                                {conflict ? 'Ocupado' : 'Livre'}
                              </span>
                            </div>
                            {conflict && (
                              <p className="mt-1.5 text-xs text-graphite">
                                {conflict.requesterName} ({conflict.startTime}–{conflict.endTime})
                              </p>
                            )}
                          </div>
                          {!conflict && (
                            <button
                              type="button"
                              onClick={() => openNewBooking(space.id, shift.startTime, shift.endTime)}
                              className="btn-primary mt-3 w-full text-xs"
                            >
                              Reservar turno
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section aria-labelledby="titulo-reservas-confirmadas">
            <div className="flex flex-col gap-3 border-b-2 border-ohmega-green pb-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green-700 tabular-nums">
                  03 · Registros efetivos de utilização
                </p>
                <h2 id="titulo-reservas-confirmadas" className="mt-1 text-2xl font-extrabold uppercase tracking-[0.03em]">
                  Reservas Confirmadas do Dia
                </h2>
              </div>
              <button type="button" onClick={handleExportUsageCsv} className={`${BTN_LIGHT_SECONDARY} print:hidden`}>
                <Download aria-hidden="true" className="h-4 w-4" />
                Exportar registro (CSV)
              </button>
            </div>

            {loading ? (
              <div className="mt-6 rounded-card border border-line bg-paper p-8 text-center text-sm text-graphite">
                Carregando agenda do laboratório...
              </div>
            ) : dayBookings.length === 0 ? (
              <div className="mt-6 rounded-card border border-line bg-paper p-8 text-center">
                <Calendar aria-hidden="true" className="mx-auto h-6 w-6 text-ohmega-green-700" />
                <p className="mt-3 text-base font-bold text-ink">
                  Nenhuma reserva registrada para esta data.
                </p>
                <p className="mt-1 text-sm text-graphite">
                  Todos os turnos estão disponíveis para solicitação de uso.
                </p>
              </div>
            ) : (
              <ul className="mt-6 space-y-4">
                {dayBookings.map(booking => {
                  const space = getSpaceById(booking.spaceId);
                  const allowCancel = canCancelBooking(booking, realUser?.id);
                  return (
                    <li key={booking.id} className="rounded-card border border-line bg-paper p-5 sm:p-6">
                      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-control bg-night px-2.5 py-0.5 text-[11px] font-bold text-ohmega-green tabular-nums">
                              {booking.protocol}
                            </span>
                            <span className="rounded-control border border-ohmega-green/40 bg-ohmega-green-50 px-2.5 py-0.5 text-[11px] font-bold text-ohmega-green-700">
                              {booking.area}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-graphite tabular-nums">
                              <Clock aria-hidden="true" className="h-3.5 w-3.5 text-ohmega-green-700" />
                              {booking.startTime} às {booking.endTime}
                            </span>
                          </div>
                          <h3 className="text-base font-extrabold text-ink sm:text-lg">
                            {space.name}
                          </h3>
                          <p className="text-sm leading-relaxed text-graphite">{booking.purpose}</p>
                          <p className="text-xs font-semibold text-mute">
                            Responsável: <span className="text-ink">{booking.requesterName}</span> ·{' '}
                            <span className="tabular-nums">{booking.participants} participante(s)</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2 print:hidden">
                          <button
                            type="button"
                            onClick={() => downloadBookingIcs(booking, space)}
                            className={BTN_LIGHT_SECONDARY}
                          >
                            <Download aria-hidden="true" className="h-4 w-4" />
                            Baixar .ics
                          </button>
                          {allowCancel && (
                            <button
                              type="button"
                              onClick={() => void handleCancel(booking)}
                              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-control border border-danger/30 bg-danger-bg px-4 py-2 text-sm font-bold text-danger transition-colors hover:border-danger"
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                              Cancelar reserva
                            </button>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>

      {modalOpen && (
        <BookingFormModal
          key={`${draft.spaceId}-${draft.bookingDate}-${draft.startTime}-${draft.endTime}`}
          open={modalOpen}
          draft={draft}
          defaultName={realUser?.name ?? ''}
          defaultEmail={realUser?.email ?? ''}
          userId={realUser?.id ?? null}
          submitting={submitting}
          errorMessage={formError}
          onClose={() => setModalOpen(false)}
          onSubmit={handleCreate}
        />
      )}
    </PublicLayout>
  );
}
