import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, FileText, X } from 'lucide-react';
import { REGIMENTO_INTERNO_PDF_URL } from '../../lib/publicMode';
import { BOOKING_AREAS, LAB_OPERATING_HOURS, LAB_SPACES, getSpaceById } from './data';
import type { BookingArea, BookingDraft, CreateBookingInput, LabSpaceId } from './types';

interface BookingFormModalProps {
  open: boolean;
  draft: BookingDraft;
  defaultName: string;
  defaultEmail: string;
  userId?: string | null;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (input: CreateBookingInput) => Promise<void>;
}

const INPUT_LIGHT =
  'min-h-11 w-full rounded-control border border-ink/20 bg-paper px-3.5 py-2 text-sm text-ink placeholder:text-mute transition-colors focus:border-ohmega-green-700 focus:outline-none';
const LABEL_LIGHT =
  'mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-graphite';

export default function BookingFormModal({
  open,
  draft,
  defaultName,
  defaultEmail,
  userId,
  submitting,
  errorMessage,
  onClose,
  onSubmit,
}: BookingFormModalProps) {
  const [spaceId, setSpaceId] = useState<LabSpaceId>(draft.spaceId);
  const [bookingDate, setBookingDate] = useState(draft.bookingDate);
  const [startTime, setStartTime] = useState(draft.startTime);
  const [endTime, setEndTime] = useState(draft.endTime);
  const [requesterName, setRequesterName] = useState(defaultName);
  const [requesterEmail, setRequesterEmail] = useState(defaultEmail);
  const [area, setArea] = useState<BookingArea>('Baterias e Eletrônica');
  const [participants, setParticipants] = useState(() =>
    Math.min(2, getSpaceById(draft.spaceId).capacity),
  );
  const [purpose, setPurpose] = useState('');
  const [rulesAccepted, setRulesAccepted] = useState(false);

  if (!open) return null;

  const selectedSpace = getSpaceById(spaceId);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await onSubmit({
      spaceId,
      requesterName,
      requesterEmail,
      area,
      bookingDate,
      startTime,
      endTime,
      participants,
      purpose,
      rulesAccepted,
      userId,
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-modal-reserva"
      className="fixed inset-0 z-50 flex items-center justify-center bg-night/75 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-card border border-line bg-paper text-ink"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line bg-night px-5 py-4 text-soft sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-ohmega-green">
              Sistema de Reservas · Ohmega UFMT
            </p>
            <h2 id="titulo-modal-reserva" className="mt-1 text-lg font-extrabold sm:text-xl">
              Nova Reserva de Laboratório ou Sala
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar formulário de reserva"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-control border border-night-line bg-night-2 text-soft transition-colors hover:border-night-edge"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-control border border-danger/30 bg-danger-bg p-3.5 text-sm font-medium text-danger"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label htmlFor="reserva-espaco" className={LABEL_LIGHT}>
              Espaço ou bancada
            </label>
            <select
              id="reserva-espaco"
              value={spaceId}
              onChange={e => {
                const next = e.target.value as LabSpaceId;
                setSpaceId(next);
                setParticipants(prev => Math.min(prev, getSpaceById(next).capacity));
              }}
              className={INPUT_LIGHT}
              required
            >
              {LAB_SPACES.map(space => (
                <option key={space.id} value={space.id}>
                  {space.name} (até {space.capacity} pessoas)
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-mute">{selectedSpace.summary}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reserva-nome" className={LABEL_LIGHT}>
                Nome completo da pessoa responsável
              </label>
              <input
                id="reserva-nome"
                type="text"
                value={requesterName}
                onChange={e => setRequesterName(e.target.value)}
                placeholder="Ex.: Maria Souza (Engenharia Elétrica)"
                className={INPUT_LIGHT}
                required
              />
            </div>

            <div>
              <label htmlFor="reserva-email" className={LABEL_LIGHT}>
                E-mail institucional ou contato
              </label>
              <input
                id="reserva-email"
                type="email"
                value={requesterEmail}
                onChange={e => setRequesterEmail(e.target.value)}
                placeholder="nome@ufmt.br"
                className={INPUT_LIGHT}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reserva-area" className={LABEL_LIGHT}>
                Macroárea ou vínculo institucional
              </label>
              <select
                id="reserva-area"
                value={area}
                onChange={e => setArea(e.target.value as BookingArea)}
                className={INPUT_LIGHT}
              >
                {BOOKING_AREAS.map(option => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="reserva-participantes" className={LABEL_LIGHT}>
                Número de participantes (máx. {selectedSpace.capacity})
              </label>
              <input
                id="reserva-participantes"
                type="number"
                min={1}
                max={selectedSpace.capacity}
                value={participants}
                onChange={e => setParticipants(Number(e.target.value) || 1)}
                className={`${INPUT_LIGHT} tabular-nums`}
                required
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="reserva-data" className={LABEL_LIGHT}>
                Data da utilização
              </label>
              <input
                id="reserva-data"
                type="date"
                value={bookingDate}
                onChange={e => setBookingDate(e.target.value)}
                className={`${INPUT_LIGHT} tabular-nums`}
                style={{ colorScheme: 'light' }}
                required
              />
            </div>

            <div>
              <label htmlFor="reserva-inicio" className={LABEL_LIGHT}>
                Horário de início
              </label>
              <input
                id="reserva-inicio"
                type="time"
                min={LAB_OPERATING_HOURS.open}
                max={LAB_OPERATING_HOURS.close}
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                className={`${INPUT_LIGHT} tabular-nums`}
                style={{ colorScheme: 'light' }}
                required
              />
            </div>

            <div>
              <label htmlFor="reserva-fim" className={LABEL_LIGHT}>
                Horário de término
              </label>
              <input
                id="reserva-fim"
                type="time"
                min={LAB_OPERATING_HOURS.open}
                max={LAB_OPERATING_HOURS.close}
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                className={`${INPUT_LIGHT} tabular-nums`}
                style={{ colorScheme: 'light' }}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="reserva-finalidade" className={LABEL_LIGHT}>
              Finalidade da atividade (pesquisa, ensaio, reunião ou extensão)
            </label>
            <textarea
              id="reserva-finalidade"
              rows={3}
              value={purpose}
              onChange={e => setPurpose(e.target.value)}
              placeholder="Descreva o projeto, ensaio, curso ou reunião programada (ex.: iniciação científica, mestrado, TCC, validação de bancada)."
              className={INPUT_LIGHT}
              required
            />
          </div>

          <div className="rounded-control border border-ohmega-green/40 bg-ohmega-green-50 p-3.5">
            <label
              htmlFor="reserva-regras"
              className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-ink"
            >
              <input
                id="reserva-regras"
                type="checkbox"
                checked={rulesAccepted}
                onChange={e => setRulesAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#3B7D30]"
                required
              />
              <span>
                Declaro ciência das Regras de Uso e do Dress Code do{' '}
                <a
                  href={REGIMENTO_INTERNO_PDF_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-bold text-ohmega-green-700 underline underline-offset-2"
                >
                  Regimento Interno (PDF)
                </a>
                , comprometendo-me ao uso obrigatório de calçado fechado (proibido chinelos),
                inspeção elétrica prévia e organização da bancada ao encerrar o turno.
              </span>
            </label>
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <a
              href={REGIMENTO_INTERNO_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-ohmega-green-700 hover:underline sm:justify-start"
            >
              <FileText aria-hidden="true" className="h-4 w-4" />
              Abrir Regimento Interno (PDF)
            </a>
            <div className="flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-ink/25 bg-paper px-5 text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-soft"
              >
                Cancelar
              </button>
              <button type="submit" disabled={submitting} className="btn-primary min-h-11">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                {submitting ? 'Confirmando...' : 'Confirmar Reserva'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
