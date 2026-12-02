import { useMemo, useState } from 'react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useProfile } from '../features/auth/useAuth';
import LoadingScreen from '../components/LoadingScreen';
import { getProgress, todayISO } from '../features/agenda/eventos';
import { useDadosDashboard } from '../features/dashboard/useDadosDashboard';
import { buildResumo } from '../features/dashboard/view';
import DashboardHeader from '../features/dashboard/components/DashboardHeader';
import ContaEmAnalise from '../features/dashboard/components/ContaEmAnalise';
import SaudacaoDashboard from '../features/dashboard/components/SaudacaoDashboard';
import MetricasDashboard from '../features/dashboard/components/MetricasDashboard';
import AgendaResumo from '../features/dashboard/components/AgendaResumo';
import CalendarioDashboard from '../features/dashboard/components/CalendarioDashboard';
import FeedAtividade from '../features/dashboard/components/FeedAtividade';
import {
  EventosEmAtraso,
  ProximosEventosResumo,
} from '../features/dashboard/components/AlertasEventos';
import MinhasTarefas from '../features/dashboard/components/MinhasTarefas';
import {
  AtividadeDeHoje,
  UltimaAtualizacao,
} from '../features/dashboard/components/RodapeDashboard';

export default function Dashboard() {
  useDocumentTitle('Visão Geral');
  const profile = useProfile();
  const [currentDate, setCurrentDate] = useState(new Date());
  const dados = useDadosDashboard(profile.id);

  const todayStr = todayISO();
  const { rawEvents, projects, myEventMembers, allEventMembers } = dados;
  const resumo = useMemo(
    () => buildResumo({ rawEvents, projects, myEventMembers, currentDate, todayStr }),
    [rawEvents, projects, myEventMembers, currentDate, todayStr],
  );
  const progressOf = (evId: string) =>
    getProgress(allEventMembers.filter(m => m.event_id === evId));

  if (dados.loading) return <LoadingScreen message="Energizando o sistema..." />;

  return (
    <main className="flex-1 flex flex-col min-h-screen overflow-y-auto bg-[#121212]">
      <DashboardHeader
        profile={profile}
        overdueEvents={resumo.overdueEvents}
        overdueList={resumo.overdueList}
        todayStr={todayStr}
      />

      <div className="p-4 md:p-8 space-y-6 md:space-y-8">
        {profile.role === 'public' ? (
          <ContaEmAnalise />
        ) : (
          <>
            <SaudacaoDashboard name={profile.name} weeklyComparison={dados.weeklyComparison} />

            <MetricasDashboard
              eventsThisMonth={resumo.eventsThisMonth}
              upcomingCount={resumo.sortedFuture.length}
              overdueEvents={resumo.overdueEvents}
              activeProjectCount={dados.activeProjectCount}
            />

            <AgendaResumo
              nextEvent={resumo.nextEvent}
              myPending={resumo.myPending}
              myUpcomingEvents={resumo.myUpcomingEvents}
              getProgress={progressOf}
            />

            {/* Calendário + Feed de Atividade */}
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fade-in-up">
              <CalendarioDashboard
                currentDate={currentDate}
                onCurrentDateChange={setCurrentDate}
                events={resumo.allEvents}
              />
              <FeedAtividade logs={dados.auditLogs} />
            </div>

            <EventosEmAtraso overdueList={resumo.overdueList} />

            <ProximosEventosResumo events={resumo.sortedFuture} getProgress={progressOf} />

            <MinhasTarefas tasks={dados.myTasks} projectsMap={dados.projectsMap} />

            <AtividadeDeHoje logs={dados.allTodayLogs} />

            <UltimaAtualizacao />
          </>
        )}
      </div>
    </main>
  );
}
