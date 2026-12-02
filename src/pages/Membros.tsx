import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { supabase } from '../lib/supabase';
import { authenticateSession, handleFailedAuthSession, signOutClean } from '../lib/auth';
import { logAudit } from '../lib/audit';
import { exportToCSV } from '../lib/csv';
import Sidebar from '../components/Sidebar';
import AuthErrorScreen from '../components/AuthErrorScreen';
import ToastContainer, { useToast } from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import ConfirmDeleteWithInput from '../components/ConfirmDeleteWithInput';
import TeamRoleModal from '../components/TeamRoleModal';
import { useAI } from '../lib/AIContext';
import { equipeSchema, getFirstZodError } from '../lib/schemas';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Users, Search, Shield, CalendarDays, Mail, Menu,
  Plus, X, Trash2, ChevronDown, ChevronRight, Layers, Briefcase, Sparkles, Download, FileText,
} from 'lucide-react';

const ROLES = [
  { key: 'developer',  label: 'Desenvolvedor', color: 'text-purple-400 bg-purple-400/10 border-purple-400/30' },
  { key: 'professora', label: 'Professora',     color: 'text-amber-400 bg-amber-400/10 border-amber-400/30' },
  { key: 'secretario', label: 'Secretário',     color: 'text-blue-400 bg-blue-400/10 border-blue-400/30' },
  { key: 'admin',      label: 'Administrador',  color: 'text-red-400 bg-red-400/10 border-red-400/30' },
  { key: 'member',     label: 'Integrante',     color: 'text-ohmega-green bg-ohmega-green/10 border-ohmega-green/30' },
  { key: 'public',     label: 'Aguardando',     color: 'text-yellow-500 bg-yellow-500/10 border-yellow-500/30' },
];

const TEAM_COLORS = [
  '#00FFA3','#3B82F6','#8B5CF6','#F59E0B','#EF4444',
  '#EC4899','#14B8A6','#F97316','#06B6D4',
];

function getRoleCfg(role: string) {
  return ROLES.find(r => r.key === role) ?? ROLES[5];
}

type ActiveTab = 'membros' | 'equipes';

export default function Membros() {
  const nav = useNavigate();
  useDocumentTitle('Gerir Equipe');
  const { toasts, addToast, removeToast } = useToast();

  const [profile, setProfile]   = useState<any>(null);
  const [loading, setLoading]   = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [sidebar, setSidebar]   = useState(() => window.innerWidth >= 768);
  const [tab, setTab]           = useState<ActiveTab>('membros');

  // Membros
  const [members, setMembers]   = useState<any[]>([]);
  const [search, setSearch]     = useState('');
  const [filterRole, setFilter] = useState('all');
  const [confirmDemote, setConfirmDemote] = useState<{ id: string; name: string } | null>(null);
  const [changingRole, setChangingRole]   = useState<string | null>(null);

  // Equipes
  const [teams, setTeams]                 = useState<any[]>([]);
  const [teamMembers, setTeamMembers]     = useState<Record<string, any[]>>({});
  const [expandedTeam, setExpandedTeam]   = useState<string | null>(null);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [teamForm, setTeamForm]           = useState({ name: '', description: '', color: '#00FFA3' });
  const [savingTeam, setSavingTeam]       = useState(false);
  const [confirmDelTeam, setConfirmDelTeam] = useState<{ id: string; name: string } | null>(null);
  const [showAddMemberModal, setShowAddMemberModal] = useState<string | null>(null); // team_id
  const [addMemberForm, setAddMemberForm] = useState({ user_id: '', sub_role: '', sub_role_description: '' });

  // Cargos
  const [teamRoles, setTeamRoles]     = useState<any[]>([]);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [savingMember, setSavingMember]   = useState(false);
  const [newCargoName, setNewCargoName]   = useState('');
  const [savingCargo, setSavingCargo]     = useState(false);

  const fetchAll = useCallback(async () => {
    const authResult = await authenticateSession({
      allowedRoles: ['admin', 'developer', 'professora', 'secretario'],
    });
    if (authResult.status !== 'ok') {
      const errMsg = await handleFailedAuthSession(authResult, nav);
      if (errMsg) setAuthError(errMsg);
      setLoading(false);
      return;
    }
    setAuthError(null);
    setProfile(authResult.profile);

    const [membersRes, teamsRes, teamMembersRes, rolesRes] = await Promise.all([
      supabase.from('users').select('*').order('created_at', { ascending: true }).limit(200),
      supabase.from('teams').select('*').order('created_at', { ascending: true }),
      supabase.from('team_members').select('*'),
      supabase.from('team_roles').select('*').order('name'),
    ]);

    if (membersRes.data) setMembers(membersRes.data);

    if (teamsRes.data) setTeams(teamsRes.data);
    else setTeams([]);

    if (rolesRes.data) setTeamRoles(rolesRes.data);

    if (teamMembersRes.data) {
      const tm: Record<string, any[]> = {};
      for (const m of teamMembersRes.data) {
        if (!tm[m.team_id]) tm[m.team_id] = [];
        tm[m.team_id].push(m);
      }
      setTeamMembers(tm);
    }

    setLoading(false);
  }, [nav]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // secretario pode aprovar/promover membros aguardando, mas não rebaixar quem já tem acesso
  const canEditRoles = ['admin', 'developer', 'professora', 'secretario'].includes(profile?.role ?? '');
  const { openPanel, pendingFormFill, clearFormFill } = useAI();

  // Form-fill via IA para Nova Equipe
  useEffect(() => {
    if (pendingFormFill?.formId === 'new_team' && showTeamModal) {
      setTeamForm(prev => ({ ...prev, ...pendingFormFill.fields }));
      clearFormFill();
      addToast('Campos preenchidos pela IA! ⚡');
    }
  }, [pendingFormFill, showTeamModal, clearFormFill, addToast]);
  const canDeleteTeam = (team: any) =>
    profile?.role === 'professora' || profile?.role === 'developer' || team.created_by === profile?.id;
  const canCreateRoles = ['developer', 'professora', 'secretario'].includes(profile?.role);

  // ── Membros ─────────────────────────────────────────────────
  const handleRoleChange = async (userId: string, userName: string, newRole: string) => {
    if (userId === profile?.id) { addToast('Você não pode alterar o seu próprio cargo.', 'warning'); return; }
    // secretario não pode promover a developer/professora/admin nem rebaixar esses cargos
    const targetMember = members.find(m => m.id === userId);
    const protectedRoles = ['developer', 'professora', 'admin'];
    if (profile?.role === 'secretario' && (protectedRoles.includes(newRole) || protectedRoles.includes(targetMember?.role))) {
      addToast('Secretário não pode alterar cargos de liderança.', 'warning'); return;
    }
    setChangingRole(userId);
    try {
      await supabase.from('users').update({ role: newRole }).eq('id', userId);
      await logAudit('Alterou role', `${userName}: → ${newRole}`, 'user', userId);
      addToast(`Cargo de ${userName} atualizado! ⚡`);
      fetchAll();
    } catch {
      addToast('Erro ao alterar cargo.', 'error');
    } finally {
      setChangingRole(null);
    }
  };

  const handleDemote = async () => {
    if (!confirmDemote) return;
    await handleRoleChange(confirmDemote.id, confirmDemote.name, 'public');
    setConfirmDemote(null);
  };

  const filtered = members.filter(m => {
    const matchSearch = !search || m.name?.toLowerCase().includes(search.toLowerCase()) || m.email?.toLowerCase().includes(search.toLowerCase());
    const matchRole   = filterRole === 'all' || m.role === filterRole;
    return matchSearch && matchRole;
  });

  // ── Equipes ─────────────────────────────────────────────────
  const handleCreateTeam = async () => {
    const validationError = getFirstZodError(equipeSchema, teamForm);
    if (validationError) { addToast(validationError, 'error'); return; }
    setSavingTeam(true);
    try {
      const { error } = await supabase.from('teams').insert({
        name: teamForm.name.trim(),
        description: teamForm.description.trim() || null,
        color: teamForm.color,
        created_by: profile.id,
      });
      if (error) throw error;
      await logAudit('Criou equipe', teamForm.name, 'team', undefined);
      addToast('Equipe criada! ⚡');
      setShowTeamModal(false);
      setTeamForm({ name: '', description: '', color: '#00FFA3' });
      fetchAll();
    } catch (e: any) {
      addToast('🔥 Fusível queimado! ' + e.message, 'error');
    } finally {
      setSavingTeam(false);
    }
  };

  const handleDeleteTeam = async () => {
    if (!confirmDelTeam) return;
    await supabase.from('teams').delete().eq('id', confirmDelTeam.id);
    setConfirmDelTeam(null);
    addToast('Equipe removida.', 'warning');
    fetchAll();
  };

  const handleAddMemberToTeam = async () => {
    if (!addMemberForm.user_id || !showAddMemberModal) return;
    setSavingMember(true);
    try {
      const u = members.find(m => m.id === addMemberForm.user_id);
      const { error } = await supabase.from('team_members').insert({
        team_id: showAddMemberModal,
        user_id: addMemberForm.user_id,
        sub_role: addMemberForm.sub_role.trim() || null,
        sub_role_description: addMemberForm.sub_role_description.trim() || null,
      });
      if (error) throw error;
      addToast(`${u?.name} adicionado à equipe! ⚡`);
      setShowAddMemberModal(null);
      setAddMemberForm({ user_id: '', sub_role: '', sub_role_description: '' });
      fetchAll();
    } catch (e: any) {
      addToast('🔥 Fusível queimado! ' + e.message, 'error');
    } finally {
      setSavingMember(false);
    }
  };

  const handleQuickCreateCargo = async () => {
    const name = newCargoName.trim();
    if (!name) return;
    setSavingCargo(true);
    try {
      const { error } = await supabase.from('team_roles').insert({ name, created_by: profile?.id });
      if (error) throw error;
      setNewCargoName('');
      addToast(`Cargo "${name}" criado! ⚡`);
      fetchAll();
    } catch (e: any) {
      addToast('Erro ao criar cargo: ' + e.message, 'error');
    } finally { setSavingCargo(false); }
  };

  const handleRemoveMemberFromTeam = async (tmId: string) => {
    await supabase.from('team_members').delete().eq('id', tmId);
    addToast('Membro removido da equipe.', 'warning');
    fetchAll();
  };

  const stats = {
    total:   members.length,
    active:  members.filter(m => m.role !== 'public').length,
    pending: members.filter(m => m.role === 'public').length,
    teams:   teams.length,
  };

  const exportCSV = () => {
    const getRoleLabel = (role: string) => ROLES.find(r => r.key === role)?.label ?? role;
    const getMemberTeams = (id: string) => teams.filter(t => teamMembers[t.id]?.some(tm => tm.user_id === id)).map(t => t.name).join(' | ');
    const headers = ['Nome', 'Email', 'Cargo', 'Equipes', 'Membro desde'];
    const rows = members.map(m => [
      m.name ?? '',
      m.email ?? '',
      getRoleLabel(m.role),
      getMemberTeams(m.id),
      m.joined_project_at ? new Date(m.joined_project_at + 'T00:00:00').toLocaleDateString('pt-BR') : '',
    ]);
    exportToCSV(`ohmega-membros-${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
    addToast('Lista exportada! 📋');
  };

  const exportPDF = () => {
    const getRoleLabel = (role: string) => ROLES.find(r => r.key === role)?.label ?? role;
    const getMemberTeams = (id: string) => teams.filter(t => teamMembers[t.id]?.some(tm => tm.user_id === id)).map(t => t.name).join(', ') || '—';
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Equipe — Ohmega', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(120);
    doc.text(`Gerado em ${new Date().toLocaleDateString('pt-BR')}  |  Total: ${members.length} membros`, 14, 26);
    autoTable(doc, {
      startY: 32,
      head: [['Nome', 'Cargo', 'Equipes', 'Membro desde']],
      body: members.map(m => [
        m.name ?? '',
        getRoleLabel(m.role),
        getMemberTeams(m.id),
        m.joined_project_at ? new Date(m.joined_project_at + 'T00:00:00').toLocaleDateString('pt-BR') : '—',
      ]),
      headStyles: { fillColor: [0, 100, 60] },
      alternateRowStyles: { fillColor: [245, 245, 245] },
      styles: { fontSize: 9 },
    });
    doc.save(`ohmega-membros-${new Date().toISOString().split('T')[0]}.pdf`);
    addToast('PDF exportado! 📄');
  };

  if (loading) return (
    <div className="h-screen bg-ohmega-dark flex flex-col items-center justify-center text-ohmega-green gap-4">
      <div className="w-12 h-12 border-4 border-ohmega-green border-t-transparent animate-spin rounded-full" />
      <p className="font-semibold tracking-widest text-sm uppercase">Identificando os condutores...</p>
    </div>
  );

  if (authError) return (
    <AuthErrorScreen
      message={authError}
      onRetry={() => {
        setLoading(true);
        setAuthError(null);
        fetchAll();
      }}
      onBackToLogin={async () => {
        await signOutClean();
        nav('/login?reason=network_error');
      }}
    />
  );

  return (
    <div className="min-h-screen bg-ohmega-dark text-white flex overflow-hidden">
      <Sidebar isOpen={sidebar} onToggle={() => setSidebar(p => !p)} active="membros" profile={profile} />

      <main className="flex-1 min-h-screen overflow-y-auto bg-[#121212]">
        <div className="max-w-5xl mx-auto p-4 md:p-8">

          {/* Header */}
          <div className="mb-6 md:mb-8 animate-fade-in-up flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-3">
              <button onClick={() => setSidebar(p => !p)} className="md:hidden p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition mt-0.5">
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight flex items-center gap-3">
                  <div className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-ohmega-green/15 border border-ohmega-green/30 flex items-center justify-center flex-shrink-0">
                    <Users className="w-4 h-4 md:w-5 md:h-5 text-ohmega-green" />
                  </div>
                  Gerir Equipe
                </h1>
                <p className="text-gray-400 mt-1 text-sm">Gerencie membros, cargos e equipes do Projeto Ohmega.</p>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              {tab === 'membros' && (
                <>
                  <button onClick={exportCSV} aria-label="Exportar CSV"
                    className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95">
                    <Download className="w-4 h-4" />Exportar CSV
                  </button>
                  <button onClick={exportPDF} aria-label="Exportar PDF"
                    className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95">
                    <FileText className="w-4 h-4" />Exportar PDF
                  </button>
                </>
              )}
              {tab === 'equipes' && (
                <>
                  {canCreateRoles && (
                    <button onClick={() => setShowRoleModal(true)}
                      className="flex items-center gap-2 bg-[#1e1e1e] border border-gray-700 text-gray-300 px-4 py-2.5 rounded-xl font-bold hover:border-gray-500 hover:text-white transition-all text-sm active:scale-95">
                      <Briefcase className="w-4 h-4" />Cargos
                    </button>
                  )}
                  {canEditRoles && (
                    <button onClick={() => setShowTeamModal(true)}
                      className="flex items-center gap-2 bg-ohmega-green text-ohmega-dark px-5 py-2.5 rounded-xl font-bold hover:bg-emerald-400 hover:shadow-[0_0_18px_rgba(0,255,163,0.3)] hover:scale-105 active:scale-95 transition-all text-sm">
                      <Plus className="w-4 h-4" />Nova Equipe
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-fade-in-up">
            {[
              { label: 'Total de contas',   value: stats.total,   color: 'text-white',        bg: 'bg-gray-500/10 border-gray-700/50' },
              { label: 'Membros ativos',    value: stats.active,  color: 'text-ohmega-green', bg: 'bg-ohmega-green/10 border-ohmega-green/20' },
              { label: 'Aguardando acesso', value: stats.pending, color: stats.pending > 0 ? 'text-yellow-400' : 'text-gray-500', bg: 'bg-yellow-500/10 border-yellow-500/20' },
              { label: 'Equipes',           value: stats.teams,   color: 'text-blue-400',     bg: 'bg-blue-500/10 border-blue-500/20' },
            ].map(s => (
              <div key={s.label} className={`border rounded-2xl p-4 text-center hover:scale-[1.02] transition-all ${s.bg}`}>
                <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
                <p className="text-xs text-gray-500 font-bold uppercase mt-1 tracking-wider">{s.label}</p>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mb-6 bg-[#161616] border border-gray-800 rounded-2xl p-1 w-fit animate-fade-in-up">
            {([
              { key: 'membros', label: 'Membros', icon: <Users className="w-4 h-4" /> },
              { key: 'equipes', label: 'Equipes', icon: <Layers className="w-4 h-4" /> },
            ] as { key: ActiveTab; label: string; icon: React.ReactNode }[]).map(t => (
              <button key={t.key} onClick={() => setTab(t.key)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold transition-all ${tab === t.key ? 'bg-ohmega-green/15 text-ohmega-green border border-ohmega-green/30' : 'text-gray-400 hover:text-white'}`}>
                {t.icon}{t.label}
              </button>
            ))}
          </div>

          {/* ── TAB MEMBROS ─────────────────────────────── */}
          {tab === 'membros' && (
            <div className="animate-fade-in-up space-y-4">
              {/* Filtros */}
              <div className="flex gap-3 flex-wrap">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input type="text" value={search} onChange={e => setSearch(e.target.value)}
                    placeholder="Buscar por nome ou e-mail..."
                    className="w-full bg-[#161616] border border-gray-700 rounded-xl pl-9 pr-4 py-2.5 text-sm focus:border-ohmega-green outline-none transition" />
                </div>
                <select value={filterRole} onChange={e => setFilter(e.target.value)}
                  className="bg-[#161616] border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:border-ohmega-green outline-none cursor-pointer">
                  <option value="all">Todos os cargos</option>
                  {ROLES.map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
                </select>
              </div>

              {/* Lista */}
              {filtered.length === 0 && (
                <div className="text-center py-16 text-gray-600">
                  <Users className="w-14 h-14 mx-auto mb-3 opacity-40" />
                  <p className="font-bold">Nenhum membro encontrado</p>
                </div>
              )}
              {filtered.map(m => {
                const roleCfg = getRoleCfg(m.role);
                const isSelf  = m.id === profile?.id;
                // equipes do membro
                const memberTeams = teams.filter(t => teamMembers[t.id]?.some(tm => tm.user_id === m.id));
                return (
                  <div key={m.id} className="bg-[#161616] border border-gray-800 rounded-2xl p-5 flex items-center gap-5 hover:border-gray-700 transition-all group">
                    {/* Avatar */}
                    <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center font-bold text-ohmega-dark overflow-hidden flex-shrink-0 shadow-[0_0_10px_rgba(0,255,163,0.15)] group-hover:shadow-[0_0_16px_rgba(0,255,163,0.25)] transition-shadow">
                      {m.avatar_url
                        ? <img src={m.avatar_url} alt={m.name} loading="lazy" className="w-full h-full object-cover" />
                        : <span className="text-lg">{m.name?.charAt(0).toUpperCase() ?? '?'}</span>}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 flex-wrap">
                        <p className="font-bold text-white truncate">
                          {m.name ?? 'Sem nome'}
                          {isSelf && <span className="text-ohmega-green text-xs ml-1">(você)</span>}
                        </p>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border flex items-center gap-1 ${roleCfg.color}`}>
                          <Shield className="w-2.5 h-2.5" />{roleCfg.label}
                        </span>
                      </div>
                      <div className="flex gap-4 mt-1 flex-wrap">
                        <p className="text-xs text-gray-500 flex items-center gap-1"><Mail className="w-3 h-3" />{m.email}</p>
                        {m.joined_project_at && (
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <CalendarDays className="w-3 h-3" />
                            desde {new Date(m.joined_project_at + 'T00:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                          </p>
                        )}
                      </div>
                      {/* Equipes do membro */}
                      {memberTeams.length > 0 && (
                        <div className="flex gap-1.5 mt-2 flex-wrap">
                          {memberTeams.map(t => (
                            <span key={t.id} className="text-[10px] font-bold px-2 py-0.5 rounded-full border"
                              style={{ color: t.color, borderColor: t.color + '50', background: t.color + '15' }}>
                              {t.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Alterar cargo */}
                    {!isSelf && canEditRoles && (
                      <div className="flex flex-col gap-1 items-end flex-shrink-0">
                        {m.role === 'public' && (
                          <span className="text-[9px] text-yellow-500 font-bold uppercase tracking-wide">Aguardando aprovação</span>
                        )}
                        <div className="flex gap-2 items-center">
                          <select
                            value={m.role}
                            disabled={changingRole === m.id}
                            onChange={e => {
                              if (e.target.value === 'public') setConfirmDemote({ id: m.id, name: m.name });
                              else handleRoleChange(m.id, m.name, e.target.value);
                            }}
                            className={`bg-[#121212] border rounded-xl px-3 py-2 text-sm text-white focus:border-ohmega-green outline-none transition disabled:opacity-50 cursor-pointer ${m.role === 'public' ? 'border-yellow-500/50 animate-pulse' : 'border-gray-700'}`}>
                            {ROLES
                              .filter(r => profile?.role === 'secretario' ? !['developer','professora','admin'].includes(r.key) : true)
                              .map(r => <option key={r.key} value={r.key}>{r.label}</option>)}
                          </select>
                          {changingRole === m.id && <div className="w-4 h-4 border-2 border-ohmega-green border-t-transparent animate-spin rounded-full" />}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── TAB EQUIPES ─────────────────────────────── */}
          {tab === 'equipes' && (
            <div className="animate-fade-in-up space-y-4">
              {teams.length === 0 && (
                <div className="text-center py-20">
                  <div className="w-20 h-20 rounded-2xl bg-ohmega-green/5 border border-ohmega-green/10 flex items-center justify-center mx-auto mb-5">
                    <Layers className="w-10 h-10 text-ohmega-green/30" />
                  </div>
                  <p className="text-gray-400 font-bold text-lg">Nenhuma equipe cadastrada</p>
                  {canEditRoles && (
                    <p className="text-gray-600 text-sm mt-2">
                      Clique em <span className="text-ohmega-green font-bold">+ Nova Equipe</span> para começar!
                    </p>
                  )}
                </div>
              )}

              {teams.map(team => {
                const tms = teamMembers[team.id] ?? [];
                const isExpanded = expandedTeam === team.id;
                return (
                  <div key={team.id} className="bg-[#161616] border border-gray-800 rounded-2xl overflow-hidden hover:border-gray-700 transition-all">
                    {/* Faixa de cor */}
                    <div className="h-1" style={{ backgroundColor: team.color }} />

                    {/* Cabeçalho da equipe */}
                    <div className="p-5 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-extrabold text-lg"
                        style={{ backgroundColor: team.color + '20', color: team.color, border: `1px solid ${team.color}40` }}>
                        {team.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-white text-base">{team.name}</p>
                        {team.description && <p className="text-xs text-gray-500 mt-0.5 truncate">{team.description}</p>}
                        <p className="text-xs text-gray-600 mt-0.5">{tms.length} membro{tms.length !== 1 ? 's' : ''}</p>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {canDeleteTeam(team) && (
                          <button onClick={() => setConfirmDelTeam({ id: team.id, name: team.name })}
                            className="p-2 rounded-xl text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        <button onClick={() => setExpandedTeam(isExpanded ? null : team.id)}
                          className="p-2 rounded-xl text-gray-500 hover:text-white hover:bg-white/5 transition active:scale-90">
                          {isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Membros da equipe (expandido) */}
                    {isExpanded && (
                      <div className="border-t border-gray-800 p-4 space-y-2">
                        {tms.length === 0 && (
                          <p className="text-gray-600 text-xs text-center py-4">Nenhum membro nesta equipe ainda.</p>
                        )}
                        {tms.map(tm => {
                          const u = members.find(m => m.id === tm.user_id);
                          return (
                            <div key={tm.id} className="flex items-center gap-3 bg-[#0e0e0e] rounded-xl p-3 border border-gray-800 group">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-ohmega-green to-emerald-600 flex items-center justify-center text-xs font-bold text-ohmega-dark overflow-hidden flex-shrink-0">
                                {u?.avatar_url
                                  ? <img src={u.avatar_url} alt={u?.name ?? 'Avatar'} loading="lazy" className="w-full h-full object-cover" />
                                  : u?.name?.charAt(0).toUpperCase() ?? '?'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-bold text-sm text-white">{u?.name ?? 'Membro'}</p>
                                {tm.sub_role && (
                                  <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                                    <span className="font-semibold" style={{ color: team.color }}>{tm.sub_role}</span>
                                    {tm.sub_role_description && ` · ${tm.sub_role_description}`}
                                  </p>
                                )}
                              </div>
                              {canEditRoles && (
                                <button onClick={() => handleRemoveMemberFromTeam(tm.id)}
                                  className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-gray-600 hover:text-red-400 hover:bg-red-400/10 transition active:scale-90">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          );
                        })}

                        {canEditRoles && (
                          <button
                            onClick={() => {
                              setShowAddMemberModal(team.id);
                              setAddMemberForm({ user_id: '', sub_role: '', sub_role_description: '' });
                            }}
                            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-gray-700 text-gray-500 hover:text-ohmega-green hover:border-ohmega-green/40 text-xs font-bold transition-all active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />Adicionar membro à equipe
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* Modal: Nova Equipe */}
      {showTeamModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowTeamModal(false)} role="dialog" aria-modal="true" aria-labelledby="equipe-modal-title">
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 id="equipe-modal-title" className="text-xl font-bold flex items-center gap-2"><Layers className="w-5 h-5 text-ohmega-green" />Nova Equipe</h2>
              <button onClick={() => setShowTeamModal(false)} aria-label="Fechar" className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" aria-hidden="true" /></button>
            </div>
            <div className="p-6 space-y-4">
              {/* Preview */}
              <div className="rounded-xl overflow-hidden border border-gray-700">
                <div className="h-1.5" style={{ backgroundColor: teamForm.color }} />
                <div className="px-4 py-3 bg-[#121212] flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
                    style={{ backgroundColor: teamForm.color + '20', color: teamForm.color }}>
                    {teamForm.name.charAt(0).toUpperCase() || '?'}
                  </div>
                  <span className="font-bold text-white text-sm">{teamForm.name || 'Nome da equipe'}</span>
                </div>
              </div>

              <input type="text" value={teamForm.name} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })}
                placeholder="Nome da equipe *"
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition" />

              <textarea value={teamForm.description} onChange={e => setTeamForm({ ...teamForm, description: e.target.value })}
                placeholder="Descrição (opcional)" rows={2}
                className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 focus:border-ohmega-green outline-none transition resize-none" />

              <div>
                <label className="text-xs font-semibold text-gray-400 mb-2 block">Cor da equipe</label>
                <div className="flex gap-2 flex-wrap">
                  {TEAM_COLORS.map(c => (
                    <button key={c} type="button" onClick={() => setTeamForm({ ...teamForm, color: c })}
                      className={`w-8 h-8 rounded-full transition-all hover:scale-125 active:scale-95 ${teamForm.color === c ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1e1e1e] scale-110' : ''}`}
                      style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              <button type="button"
                onClick={() => openPanel('form_team', undefined, { formId: 'new_team' })}
                className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-ohmega-green hover:text-emerald-300 border border-ohmega-green/20 rounded-xl hover:bg-ohmega-green/5 transition">
                <Sparkles className="w-3.5 h-3.5" />Ω Ajuda da IA para preencher
              </button>

              <button onClick={handleCreateTeam} disabled={savingTeam || !teamForm.name.trim()}
                className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]">
                {savingTeam ? 'Criando...' : 'Criar Equipe ⚡'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Adicionar membro à equipe */}
      {showAddMemberModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={() => setShowAddMemberModal(null)}>
          <div className="bg-[#1e1e1e] border border-gray-700 rounded-2xl w-full max-w-sm shadow-2xl animate-scale-in" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-800 flex justify-between items-center">
              <h2 className="text-xl font-bold">Adicionar Membro</h2>
              <button onClick={() => setShowAddMemberModal(null)} className="text-gray-400 hover:text-white transition active:scale-90"><X className="w-6 h-6" /></button>
            </div>
            <div className="p-6 space-y-4">
                      <div>
                <label className="text-xs font-semibold text-gray-400 mb-1 block">Membro</label>
                <select value={addMemberForm.user_id} onChange={e => setAddMemberForm({ ...addMemberForm, user_id: e.target.value })}
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none">
                  <option value="">Selecione um membro...</option>
                  {members
                    .filter(m => !teamMembers[showAddMemberModal]?.some(tm => tm.user_id === m.id))
                    .map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} — {getRoleCfg(m.role).label}{m.role === 'public' ? ' ⚠️' : ''}
                      </option>
                    ))}
                </select>
                {addMemberForm.user_id && members.find(m => m.id === addMemberForm.user_id)?.role === 'public' && (
                  <p className="text-[10px] text-yellow-400 mt-1 flex items-center gap-1">
                    ⚠️ Esta pessoa está em aguardo — considere promovê-la na aba Membros
                  </p>
                )}
              </div>

              {/* Cargo na equipe */}
              <div>
                <label className="text-xs font-semibold text-gray-400 mb-1 block">Cargo na equipe <span className="text-gray-600">(opcional)</span></label>
                <select
                  value={addMemberForm.sub_role}
                  onChange={e => {
                    const selected = teamRoles.find(r => r.name === e.target.value);
                    setAddMemberForm({ ...addMemberForm, sub_role: e.target.value, sub_role_description: selected?.description ?? '' });
                  }}
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-3 py-3 text-white focus:border-ohmega-green outline-none text-sm">
                  <option value="">Sem cargo específico</option>
                  {teamRoles.map(r => <option key={r.id} value={r.name}>{r.name}{r.description ? ` · ${r.description}` : ''}</option>)}
                </select>

                {/* Criar cargo rápido */}
                {canCreateRoles && (
                  <div className="mt-2 flex gap-2">
                    <input type="text" value={newCargoName} onChange={e => setNewCargoName(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleQuickCreateCargo()}
                      placeholder="+ Criar novo cargo (ex: Programador)..."
                      className="flex-1 bg-[#121212] border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:border-ohmega-green outline-none transition" />
                    <button type="button" onClick={handleQuickCreateCargo} disabled={savingCargo || !newCargoName.trim()}
                      className="px-3 py-2 bg-ohmega-green/20 border border-ohmega-green/30 text-ohmega-green rounded-xl text-xs font-bold hover:bg-ohmega-green/30 transition disabled:opacity-50 active:scale-95">
                      {savingCargo ? '...' : 'Criar'}
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-400 mb-1 block">Descrição do cargo <span className="text-gray-600">(opcional)</span></label>
                <input type="text" value={addMemberForm.sub_role_description} onChange={e => setAddMemberForm({ ...addMemberForm, sub_role_description: e.target.value })}
                  placeholder="Breve descrição das responsabilidades..."
                  className="w-full bg-[#121212] border border-gray-700 rounded-xl px-4 py-3 text-sm focus:border-ohmega-green outline-none transition" />
              </div>
              <button onClick={handleAddMemberToTeam} disabled={savingMember || !addMemberForm.user_id}
                className="w-full bg-ohmega-green text-ohmega-dark py-3 rounded-xl font-bold hover:bg-emerald-400 transition-all disabled:opacity-50 active:scale-[0.98]">
                {savingMember ? 'Adicionando...' : 'Adicionar à Equipe ⚡'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastContainer toasts={toasts} removeToast={removeToast} />
      <ConfirmModal
        open={!!confirmDemote}
        title="Remover Acesso"
        message={`Tem certeza que deseja remover o acesso de "${confirmDemote?.name}"? O cargo voltará para "Aguardando".`}
        confirmLabel="Remover Acesso"
        danger
        onConfirm={handleDemote}
        onCancel={() => setConfirmDemote(null)}
      />
      <ConfirmDeleteWithInput
        open={!!confirmDelTeam}
        title="Apagar Equipe"
        message="Todos os membros serão removidos desta equipe. Esta ação não pode ser desfeita."
        confirmationText={confirmDelTeam?.name ?? ''}
        confirmLabel="Apagar Equipe"
        onConfirm={handleDeleteTeam}
        onCancel={() => setConfirmDelTeam(null)}
      />
      <TeamRoleModal
        open={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        roles={teamRoles}
        canCreate={canCreateRoles}
        profile={profile}
        onRolesChanged={fetchAll}
      />
    </div>
  );
}
