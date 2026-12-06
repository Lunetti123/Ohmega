import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProfile } from '../features/auth/useAuth';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import LoadingScreen from '../components/LoadingScreen';
import {
  buildProjectEvents,
  expandRecurring,
  getProgress,
  todayISO,
} from '../features/agenda/eventos';
import type { EventoAgenda, EventoNaTela } from '../features/agenda/types';
import { useCriarEvento } from '../features/agenda/useCriarEvento';
import { useDadosAgenda } from '../features/agenda/useDadosAgenda';
import { useDetalheEvento } from '../features/agenda/useDetalheEvento';
import { useEditarEvento } from '../features/agenda/useEditarEvento';
import { useFiltrosAgenda } from '../features/agenda/useFiltrosAgenda';
import {
  canEditEvent,
  filterUsers,
  getEventMembers,
  getUpcoming,
  groupByMonth,
} from '../features/agenda/view';
import AgendaHeader, { type ModoAgenda } from '../features/agenda/components/AgendaHeader';
import AgendaFiltros from '../features/agenda/components/AgendaFiltros';
import CalendarioMes from '../features/agenda/components/CalendarioMes';
import { DiaSelecionado, ProximosEventos } from '../features/agenda/components/PainelLateral';
import ListaEventos from '../features/agenda/components/ListaEventos';
import DetalheEventoModal from '../features/agenda/components/DetalheEventoModal';
import EventoFormModal from '../features/agenda/components/EventoFormModal';

export default function Agenda() {
  const nav = useNavigate();
  useDocumentTitle('Agenda Oficial');
  const { toasts, addToast, removeToast } = useToast();

  const profile = useProfile();
  const [showProjects, setShowProjects] = useState(true);
  const [curDate, setCurDate] = useState(new Date());
  const [selDate, setSelDate] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ModoAgenda>('calendar');
  const [memberSearch, setMemberSearch] = useState('');

  const { loading, rawEvents, allMembers, eventMembers, projects, reload } = useDadosAgenda();
  const filtros = useFiltrosAgenda();
  const detalhe = useDetalheEvento({ profile, eventMembers, addToast, reload });
  const criar = useCriarEvento({ profile, allMembers, addToast, reload });
  const editar = useEditarEvento({
    rawEvents,
    allMembers,
    eventMembers,
    addToast,
    reload,
    onOpen: () => detalhe.setViewEv(null),
  });

  // Prazos e inícios de projetos viram eventos virtuais (some quando o botão "Projetos" está desligado)
  const todayStr = todayISO();
  const projectEvents = showProjects ? buildProjectEvents(projects, todayStr) : [];
  const events = [...expandRecurring(rawEvents, curDate), ...projectEvents];
  const uniqueUpcoming = getUpcoming([...rawEvents, ...projectEvents], todayStr);
  const selEvs = selDate ? filtros.filtrar(events.filter(e => e.event_date === selDate)) : [];
  const getMembers = (evId: string) => getEventMembers(eventMembers, evId);
  const progressOf = (evId: string) => getProgress(getMembers(evId));
  const listEvents = filtros
    .filtrar(showProjects ? [...rawEvents, ...projectEvents] : rawEvents)
    .sort((a, b) => a.event_date.localeCompare(b.event_date));
  const filtMembers = filterUsers(allMembers, memberSearch);

  /** Evento de projeto leva ao projeto; os demais abrem os detalhes. */
  const openEvent = (ev: EventoNaTela<EventoAgenda>) => {
    if (ev._isProject) nav(`/projetos/${ev._projectId}`);
    else detalhe.setViewEv(ev);
  };

  /** Num "próximo evento": leva o calendário até o mês dele, seleciona o dia e abre os detalhes. */
  const pickUpcoming = (ev: EventoNaTela<EventoAgenda>) => {
    if (ev._isProject) {
      nav(`/projetos/${ev._projectId}`);
      return;
    }
    setSelDate(ev.event_date);
    const p = ev.event_date.split('-');
    setCurDate(new Date(+p[0], +p[1] - 1, 1));
    detalhe.setViewEv(ev);
  };

  if (loading) return <LoadingScreen message="Carregando o circuito da agenda..." />;

  const viewEv = detalhe.viewEv;
  const editEv = editar.editEv;

  return (
    <>
      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="p-4 md:p-8">
          <AgendaHeader
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            showProjects={showProjects}
            onToggleProjects={() => setShowProjects(p => !p)}
            projectsCount={projects.length}
            showFilters={filtros.showFilters}
            onToggleFilters={filtros.toggleFilters}
            onNewEvent={() => criar.openNew(selDate ?? todayStr)}
          />

          {filtros.showFilters && (
            <AgendaFiltros
              filterType={filtros.filterType}
              onFilterTypeChange={filtros.setFilterType}
              filterStatus={filtros.filterStatus}
              onFilterStatusChange={filtros.setFilterStatus}
              filterPriority={filtros.filterPriority}
              onFilterPriorityChange={filtros.setFilterPriority}
              onClear={filtros.clear}
            />
          )}

          {/* ── MODO CALENDÁRIO ───────────────────────────── */}
          {viewMode === 'calendar' && (
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 md:gap-6 animate-fade-in-up">
              <CalendarioMes
                curDate={curDate}
                onCurDateChange={setCurDate}
                events={events}
                filtrar={filtros.filtrar}
                selDate={selDate}
                onSelDateChange={setSelDate}
                todayStr={todayStr}
                getProgress={progressOf}
                onOpenEvent={openEvent}
              />

              {/* Painel lateral */}
              <div className="space-y-5">
                <DiaSelecionado
                  selDate={selDate}
                  events={selEvs}
                  todayStr={todayStr}
                  getProgress={progressOf}
                  onOpenEvent={openEvent}
                  onCreate={criar.openNew}
                />
                <ProximosEventos events={uniqueUpcoming} onPick={pickUpcoming} />
              </div>
            </div>
          )}

          {/* ── MODO LISTA ────────────────────────────────── */}
          {viewMode === 'list' && (
            <ListaEventos
              byMonth={groupByMonth(listEvents)}
              todayStr={todayStr}
              getProgress={progressOf}
              getMembers={getMembers}
              onOpenEvent={openEvent}
            />
          )}
        </div>

        {viewEv && (
          <DetalheEventoModal
            ev={viewEv}
            members={getMembers(viewEv.id)}
            progress={progressOf(viewEv.id)}
            allMembers={allMembers}
            currentUserId={profile.id}
            todayStr={todayStr}
            canEdit={canEditEvent(viewEv, profile.id, profile.role)}
            onClose={() => detalhe.setViewEv(null)}
            onStatusChange={detalhe.handleStatusChange}
            onComplete={detalhe.handleComplete}
            onEdit={() => editar.openEdit(viewEv)}
            onDelete={() => detalhe.requestDelete(viewEv.id)}
          />
        )}

        {/* ── Modal Criar Evento ───────────────────────── */}
        {criar.showModal && (
          <EventoFormModal
            title="Criar Evento"
            form={criar.form}
            setForm={criar.setForm}
            saving={criar.saving}
            allMembers={allMembers}
            filtMembers={filtMembers}
            memberSearch={memberSearch}
            setMemberSearch={setMemberSearch}
            showEmoji={criar.showEmoji}
            setShowEmoji={criar.setShowEmoji}
            showColor={criar.showColor}
            setShowColor={criar.setShowColor}
            toggleMember={criar.toggleMember}
            toggleAll={criar.toggleAll}
            onClose={criar.close}
            onSubmit={criar.handleCreate}
            submitLabel="Criar Evento"
          />
        )}

        {/* ── Modal Editar Evento ──────────────────────── */}
        {editEv && (
          <EventoFormModal
            title={`Editar: ${editEv.title}`}
            form={editar.form}
            setForm={editar.setForm}
            saving={editar.saving}
            allMembers={allMembers}
            filtMembers={filtMembers}
            memberSearch={memberSearch}
            setMemberSearch={setMemberSearch}
            showEmoji={editar.showEmoji}
            setShowEmoji={editar.setShowEmoji}
            showColor={editar.showColor}
            setShowColor={editar.setShowColor}
            toggleMember={editar.toggleMember}
            toggleAll={editar.toggleAll}
            onClose={editar.close}
            onSubmit={editar.handleEdit}
            submitLabel="Salvar Alterações"
            isEdit
          />
        )}
      </main>

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!detalhe.confirmDelete}
        title="Apagar Evento"
        message="Essa ação apagará o evento e todas as suas repetições. Não dá pra desfazer!"
        confirmLabel="Apagar"
        danger
        onConfirm={detalhe.confirmDeleteAction}
        onCancel={() => detalhe.setConfirmDelete(null)}
      />
    </>
  );
}
