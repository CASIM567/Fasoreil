import { useState, useEffect } from "react";
import { usersAPI, interventionsAPI, servicesAPI, devisAPI, notificationsAPI, messagesAPI } from "../api";
import InterventionMap from "../components/InterventionMap";
import { supabase } from "../api/supabaseClient";
import { 
  Wrench, Loader2, MapPin, Search, Plus, CheckCircle, 
  AlertCircle, Clock, Trash2, UserPlus, MessageSquare, 
  Send, ChevronRight, X, Wallet, Smartphone, Mail, Lock, Settings, Save, HardHat,
  ArrowLeft, ClipboardList, Users, MoreVertical
} from "lucide-react";



const statuts = {
  nouvelle: { label: 'Nouvelle', color: '#e67e22', bg: '#fef3e8' },
  devis_envoye: { label: 'Devis envoyé', color: '#2980b9', bg: '#e8f4fd' },
  en_cours: { label: 'En cours', color: '#8e44ad', bg: '#f5eafd' },
  terminee: { label: 'Terminée', color: '#27ae60', bg: '#e8f8f1' },
  annulee: { label: 'Annulée', color: '#e74c3c', bg: '#fdeaea' },
};

export function DashboardAdmin({ setActivePage }) {
  const [stats, setStats] = useState({ total: 0, nouvelles: 0, enCours: 0, terminees: 0, revenue: 0 });
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        const res = await interventionsAPI.getAll();
        const data = res.data.interventions || [];
        
        const total = data.length;
        const nouvelles = data.filter(i => i.statut === 'nouvelle').length;
        const enCours = data.filter(i => i.statut === 'en_cours').length;
        const terminees = data.filter(i => i.statut === 'terminee').length;
        
        const revenue = data.reduce((sum, i) => {
          const devisList = Array.isArray(i.devis) ? i.devis : [];
          const paid = devisList.reduce((s, d) => s + (d.montant_paye || 0), 0);
          return sum + paid;
        }, 0);

        setStats({ total, nouvelles, enCours, terminees, revenue });
        setRecent(data.slice(0, 8));
      } catch (err) {
        console.error("Erreur chargement dashboard:", err);
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Initialisation du système...</p>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-700">
      <div className="mb-12">
        <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Tableau de bord</h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Résumé de l'activité de Faso Riel.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
        {[
          { label: 'Interventions', value: stats.total, icon: <Wrench />, color: 'bg-primary-600', shadow: 'shadow-primary-100' },
          { label: 'Nouveaux', value: stats.nouvelles, icon: <AlertCircle />, color: 'bg-amber-500', shadow: 'shadow-amber-100' },
          { label: 'En cours', value: stats.enCours, icon: <Clock />, color: 'bg-indigo-500', shadow: 'shadow-indigo-100' },
          { label: 'Terminées', value: stats.terminees, icon: <CheckCircle />, color: 'bg-green-500', shadow: 'shadow-green-100' },
        ].map((s, i) => (
          <div key={i} className="premium-card p-8 flex flex-col group hover:scale-[1.02] transition-all">
            <div className={`w-14 h-14 rounded-2xl ${s.color} text-white flex items-center justify-center mb-6 shadow-lg ${s.shadow} dark:shadow-none group-hover:rotate-6 transition-transform`}>
               {s.icon}
            </div>
            <div className="text-4xl font-black text-slate-900 dark:text-white mb-1">{s.value}</div>
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Revenue Card */}
        <div className="lg:col-span-4">
           <div className="bg-slate-900 p-10 rounded-3xl h-full flex flex-col justify-between text-white relative overflow-hidden group">
              <div className="relative z-10">
                 <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mb-6">
                    <Wallet className="w-6 h-6" />
                 </div>
                 <h4 className="text-slate-400 font-bold text-xs uppercase tracking-widest mb-2">Revenus encaissés</h4>
                 <div className="text-4xl font-black">{stats.revenue.toLocaleString()} FCFA</div>
              </div>
              <div className="mt-10 relative z-10">
                 <button onClick={() => setActivePage({ id: 'devis' })} className="w-full py-4 bg-white text-slate-950 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-500 hover:text-white transition-all">Détails financiers</button>
              </div>
              {/* Background abstract element */}
              <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-primary-600 rounded-full blur-[80px] opacity-20 group-hover:opacity-40 transition-opacity"></div>
           </div>
        </div>

        {/* Recent Activity Table */}
        <div className="lg:col-span-8">
           <div className="bg-white dark:bg-slate-900 rounded-[48px] border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none p-4">
              <div className="px-6 py-6 flex items-center justify-between">
                 <h3 className="text-xl font-black text-slate-900 dark:text-white">Activités récentes</h3>
                 <button onClick={() => setActivePage({ id: 'interventions' })} className="text-primary-600 font-black text-[10px] uppercase tracking-widest hover:underline">Voir tout</button>
              </div>
              <div className="overflow-hidden">
                 <table className="w-full text-left">
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                       {recent.map(inv => (
                          <tr key={inv.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                             <td className="px-6 py-5">
                                <div className="font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">{inv.titre}</div>
                                <div className="text-xs text-slate-400 mt-0.5">{inv.client?.prenom} {inv.client?.nom}</div>
                             </td>
                             <td className="px-6 py-5 text-right">
                                <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                                  inv.statut === 'terminee' ? 'bg-green-50 text-green-600' : 
                                  inv.statut === 'en_cours' ? 'bg-indigo-50 text-indigo-600' : 
                                  'bg-amber-50 text-amber-600'
                                }`}>
                                   {statuts[inv.statut]?.label || inv.statut}
                                </span>
                             </td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
                 {recent.length === 0 && <div className="py-10 text-center text-slate-400 font-medium">Aucune activité récente</div>}
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}

export function InterventionsAdmin({ setActivePage, activePage }) {
  const [currentFilter, setCurrentFilter] = useState('tous');
  const [interventionsList, setInterventionsList] = useState([]);
  const [techs, setTechs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInt, setSelectedInt] = useState(null);
  const [assignForm, setAssignForm] = useState({ techId: '', dateFin: '' });
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = async () => {
    try {
      const [intRes, techRes] = await Promise.all([
        interventionsAPI.getAll(),
        usersAPI.getAll('technicien')
      ]);
      const allInts = intRes.data.interventions || [];
      setInterventionsList(allInts);
      
      const allTechs = techRes.data.users || [];
      const freeTechs = allTechs.filter(t => !allInts.some(i => i.technicien_id === t.id && i.statut === 'en_cours'));
      setTechs(freeTechs);
    } catch (err) {
      console.error("Erreur chargement:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, [activePage?.subId]);
  
  // Realtime subscription (global + selected)
  useEffect(() => {
    const globalChannel = supabase
      .channel('admin-interventions-global')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'interventions' }, (payload) => {
        loadData();
        if (selectedInt && payload.new && payload.new.id === selectedInt.id) {
          setSelectedInt(payload.new);
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(globalChannel); };
  }, [selectedInt?.id]);

  const filteredList = interventionsList.filter(i => {
    if (activePage?.subId) {
      if (i.client_id !== activePage.subId && i.technicien_id !== activePage.subId) return false;
    }
    const matchesSearch = 
      i.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.client?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.client?.prenom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      i.adresse?.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;
    if (currentFilter === 'tous') return true;
    if (currentFilter === 'nouvelle') return i.statut === 'nouvelle' || i.statut === 'devis_envoye';
    return i.statut === currentFilter;
  });

  const tabItems = [
    { id: 'tous', label: 'Tout voir', count: interventionsList.length },
    { id: 'nouvelle', label: 'Nouveaux', count: interventionsList.filter(i => i.statut === 'nouvelle' || i.statut === 'devis_envoye').length },
    { id: 'en_cours', label: 'En cours', count: interventionsList.filter(i => i.statut === 'en_cours').length },
    { id: 'terminee', label: 'Terminés', count: interventionsList.filter(i => i.statut === 'terminee').length },
  ];

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!assignForm.techId) return;
    try {
      await interventionsAPI.update(selectedInt.id, { 
        technicien_id: assignForm.techId, 
        statut: 'en_cours',
        date_fin_prevue: assignForm.dateFin || null
      });
      window.showToast("Mission planifiée !");
      setAssignForm({ techId: '', dateFin: '' });
      setSelectedInt(null);
      loadData();
    } catch (err) {
      window.showToast("Erreur lors de l'assignation.", "error");
    }
  };

  const handleRevoke = async (id) => {
    if (!window.confirm("Révoquer cette mission ?")) return;
    try {
      await interventionsAPI.update(id, { technicien_id: null, statut: 'nouvelle', date_fin_prevue: null });
      window.showToast("Mission révoquée.");
      loadData();
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Récupération des missions...</p>
    </div>
  );

  if (selectedInt) {
    const s = statuts[selectedInt.statut] || statuts.nouvelle;
    return (
      <div className="animate-in slide-in-from-bottom-10 duration-700 h-full">
        <div className="flex items-center gap-6 mb-10">
          <button onClick={() => setSelectedInt(null)} className="w-14 h-14 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl flex items-center justify-center text-slate-400 hover:text-primary-600 transition-all shadow-sm group">
            <ChevronRight className="w-6 h-6 rotate-180 group-hover:-translate-x-1 transition-transform" />
          </button>
          <div>
            <div className="flex items-center gap-3 mb-1">
               <span className="text-[10px] font-black text-primary-600 uppercase tracking-widest">#{selectedInt.id.slice(0, 8)}</span>
               <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border" style={{ color: s.color, backgroundColor: s.bg, borderColor: s.color + '20' }}>{s.label}</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{selectedInt.titre}</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-8">
             <div className="premium-card p-10 grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><Mail className="w-3 h-3" /> Client</label>
                      <div className="flex items-center gap-4">
                         <div className="w-12 h-12 bg-primary-50 text-primary-600 rounded-xl flex items-center justify-center font-black text-lg">{selectedInt.client?.nom?.[0]}</div>
                         <div>
                            <div className="font-black text-slate-900 dark:text-white">{selectedInt.client?.prenom} {selectedInt.client?.nom}</div>
                            <div className="text-sm font-bold text-slate-400">{selectedInt.client?.telephone}</div>
                         </div>
                      </div>
                   </div>
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><AlertCircle className="w-3 h-3" /> Description</label>
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-800/50 p-6 rounded-2xl border border-slate-100 dark:border-slate-800">{selectedInt.description}</p>
                   </div>
                </div>
                <div className="space-y-6">
                   <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><MapPin className="w-3 h-3" /> Lieu</label>
                      <div className="font-bold text-slate-900 dark:text-white text-sm bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center gap-3"><MapPin className="w-4 h-4 text-primary-500" />{selectedInt.adresse}</div>
                   </div>
                   <div className="rounded-[32px] overflow-hidden border border-slate-100 dark:border-slate-800 shadow-sm h-64">
                    <InterventionMap lat={selectedInt.latitude} lng={selectedInt.longitude} address={selectedInt.adresse} />
                  </div>
                </div>
             </div>
             <div className="bg-slate-900 dark:bg-primary-950/20 rounded-[40px] p-10 flex flex-col md:flex-row items-center justify-between gap-8 border border-white/5 dark:border-primary-900/50">
                <div className="text-center md:text-left">
                   <h3 className="text-xl font-black text-white mb-2">Besoin de discuter ?</h3>
                   <p className="text-slate-400 font-medium text-sm">Accédez à l'historique complet pour coordonner la mission.</p>
                </div>
                <button onClick={() => setActivePage({ id: 'support-chat', subId: selectedInt.client_id, role: 'client' })} className="px-10 py-5 bg-primary-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-2xl shadow-primary-500/20 hover:scale-105 transition-all flex items-center gap-3 shrink-0"><MessageSquare className="w-5 h-5" />Ouvrir le chat</button>
             </div>
          </div>

          <div className="lg:col-span-4 space-y-6">
             {selectedInt.technicien ? (
                <div className="premium-card p-8">
                   <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-6 block">Expert Assigné</label>
                   <div className="flex items-center gap-4 mb-6">
                      <div className="w-16 h-16 rounded-2xl bg-green-500 text-white flex items-center justify-center font-black text-xl">{selectedInt.technicien.nom?.[0]}</div>
                      <div>
                         <div className="font-black text-slate-900 dark:text-white text-lg">{selectedInt.technicien.prenom} {selectedInt.technicien.nom}</div>
                         <div className="text-xs font-black text-green-600 uppercase tracking-widest">{selectedInt.technicien.specialite}</div>
                      </div>
                   </div>
                   <div className="space-y-4">
                      <div className="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-800">
                         <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Date estimée</div>
                         <div className="font-bold text-slate-900 dark:text-white">{selectedInt.date_fin_prevue ? new Date(selectedInt.date_fin_prevue).toLocaleDateString() : 'Non définie'}</div>
                      </div>
                      <button onClick={() => handleRevoke(selectedInt.id)} className="w-full py-4 bg-red-50 text-red-600 rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-red-600 hover:text-white transition-all flex items-center justify-center gap-2"><Trash2 className="w-4 h-4" /> Révoquer</button>
                   </div>
                </div>
             ) : (
                <div className="bg-primary-600 rounded-[40px] p-10 text-white shadow-2xl shadow-primary-200 dark:shadow-none">
                   <h4 className="text-2xl font-black mb-8 leading-tight">Planification</h4>
                   <form onSubmit={handleAssign} className="space-y-6">
                      <div className="space-y-3">
                         <label className="text-[10px] font-black text-white/60 uppercase tracking-widest ml-1">Choisir l'expert</label>
                         <select required value={assignForm.techId} onChange={e => setAssignForm({ ...assignForm, techId: e.target.value })} className="w-full bg-white/10 border border-white/20 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:bg-white/20 transition-all appearance-none cursor-pointer">
                            <option value="" className="text-slate-900">Expert disponible...</option>
                            {techs.map(t => (<option key={t.id} value={t.id} className="text-slate-900">{t.prenom} {t.nom} ({t.specialite})</option>))}
                         </select>
                      </div>
                      <div className="space-y-3">
                         <label className="text-[10px] font-black text-white/60 uppercase tracking-widest ml-1">Date de fin</label>
                         <input type="date" value={assignForm.dateFin} onChange={e => setAssignForm({ ...assignForm, dateFin: e.target.value })} className="w-full bg-white/10 border border-white/20 rounded-2xl px-6 py-4 text-sm font-bold text-white outline-none focus:bg-white/20 transition-all" />
                      </div>
                      <button type="submit" className="w-full py-5 bg-white text-primary-600 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:scale-105 transition-all mt-4">Démarrer</button>
                   </form>
                </div>
             )}
             <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 p-8 rounded-[40px] shadow-sm">
                <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-widest mb-4">Statut actuel</h4>
                <div className="flex items-center gap-4">
                   <div className="w-3 h-3 rounded-full animate-pulse" style={{ backgroundColor: s.color }}></div>
                   <div className="font-black text-lg" style={{ color: s.color }}>{s.label}</div>
                </div>
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Interventions</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Supervisez les missions techniques.</p>
          {activePage?.subId && (
            <div className="mt-2 text-sm font-bold text-primary-600 bg-primary-50 dark:bg-primary-900/20 px-3 py-1.5 rounded-lg inline-flex items-center gap-2">
              <Search className="w-4 h-4" /> Filtré pour l'utilisateur sélectionné
              <button onClick={() => setActivePage({ id: 'interventions' })} className="ml-2 hover:bg-primary-100 dark:hover:bg-primary-900/50 p-1 rounded-full"><X className="w-3 h-3" /></button>
            </div>
          )}
        </div>
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary-600 transition-colors" />
          <input type="text" placeholder="Rechercher..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="pl-12 pr-6 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[20px] w-full md:w-80 outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all shadow-sm" />
        </div>
      </div>

      <div className="flex gap-2 p-1.5 bg-slate-100 dark:bg-slate-950 rounded-[24px] mb-8 w-fit border border-slate-200/50 dark:border-slate-800">
        {tabItems.map(tab => (
          <button key={tab.id} onClick={() => { setCurrentFilter(tab.id); setSelectedInt(null); }} className={`flex items-center gap-3 px-6 py-3 rounded-[20px] font-bold text-xs transition-all ${currentFilter === tab.id ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-lg' : 'text-slate-500 hover:text-slate-700'}`}>
            {tab.label}
            <span className={`px-2 py-0.5 rounded-lg text-[10px] ${currentFilter === tab.id ? 'bg-primary-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>{tab.count}</span>
          </button>
        ))}
      </div>

      <div className="premium-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800">
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Titre</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Client</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Expert</th>
                <th className="px-6 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {filteredList.map(inv => {
                const s = statuts[inv.statut] || statuts.nouvelle;
                return (
                  <tr key={inv.id} onClick={() => setSelectedInt(inv)} className="group cursor-pointer hover:bg-slate-50/80 transition-all">
                    <td className="px-6 py-5">
                      <div className="text-[10px] font-black text-primary-600">#{inv.id.slice(0, 8)}</div>
                      <div className="font-bold text-slate-900 dark:text-white">{inv.titre}</div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="font-bold text-slate-700 dark:text-slate-300">{inv.client?.prenom} {inv.client?.nom}</div>
                    </td>
                    <td className="px-6 py-5">
                      {inv.technicien ? <div className="font-bold text-slate-700 text-sm">{inv.technicien.prenom} {inv.technicien.nom}</div> : <span className="text-[10px] font-black text-amber-600">Non assigné</span>}
                    </td>
                    <td className="px-6 py-5">
                      <span className="inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase border" style={{ color: s.color, backgroundColor: s.bg, borderColor: s.color + '20' }}>{s.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredList.length === 0 && <div className="py-20 text-center text-slate-500 font-bold">Aucune intervention.</div>}
        </div>
      </div>
    </div>
  );
}

export function ClientsAdmin({ setActivePage, activePage }) {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClient, setSelectedClient] = useState(null);
  const [discussion, setDiscussion] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const loadData = async () => {
    try {
      const [uRes, iRes] = await Promise.all([
        usersAPI.getAll('client'),
        interventionsAPI.getAll()
      ]);
      const cl = uRes.data.users || [];
      const ints = iRes.data.interventions || [];
      const processed = cl.map(c => ({
        ...c,
        intCount: ints.filter(x => x.client_id === c.id).length,
        lastInt: ints.filter(x => x.client_id === c.id).sort((a,b) => new Date(b.created_at) - new Date(a.created_at))[0]
      }));
      setClients(processed);

      // Si un subId est présent dans l'URL/State, on sélectionne ce client
      if (activePage?.subId && !selectedClient) {
        const target = processed.find(x => x.id === activePage.subId);
        if (target) loadDiscussion(target);
      }
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [activePage?.subId]);

  const loadDiscussion = async (client) => {
    setSelectedClient(client);
    setLoadingChat(true);
    try {
      const res = await messagesAPI.getDiscussion(client.id);
      setDiscussion(res.data.messages || []);
    } catch (err) { console.error(err); } finally { setLoadingChat(false); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !selectedClient) return;
    try {
      await messagesAPI.sendMessage({ receiver_id: selectedClient.id, text: newMsg });
      setNewMsg('');
      loadDiscussion(selectedClient);
    } catch (err) { window.showToast("Erreur d'envoi", "error"); }
  };

  useEffect(() => {
    if (!selectedClient) return;
    const channel = supabase.channel(`client-chat-${selectedClient.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, () => {
        loadDiscussion(selectedClient);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedClient?.id]);

  const filtered = clients.filter(c => 
    ((c.nom || '') + ' ' + (c.prenom || '')).toLowerCase().includes(searchTerm.toLowerCase()) ||
    (c.telephone || '').includes(searchTerm)
  );

  if (loading && clients.length === 0) return <div className="p-20 text-center"><Loader2 className="animate-spin mx-auto w-10 h-10 text-primary-600" /></div>;

  return (
    <div className="h-[calc(100vh-160px)] flex bg-white dark:bg-slate-900 rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl animate-in fade-in duration-700">
      
      {/* Sidebar - Liste des Clients */}
      <div className="w-80 lg:w-96 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 shrink-0">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Clients</h2>
            <div className="flex gap-2">
               <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400"><Users className="w-5 h-5" /></button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Rechercher un client..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all" 
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {filtered.map(c => (
            <button 
              key={c.id} 
              onClick={() => loadDiscussion(c)}
              className={`w-full p-5 flex items-center gap-4 border-b border-slate-100/50 dark:border-slate-800/30 transition-all ${selectedClient?.id === c.id ? 'bg-white dark:bg-slate-800 shadow-sm border-l-4 border-l-primary-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800/50'}`}
            >
              <div className="relative">
                {c.avatar_url ? (
                  <img src={c.avatar_url} alt="" className="w-12 h-12 rounded-2xl object-cover shadow-lg shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center text-xs font-black shadow-lg shrink-0">
                    {(c.prenom?.[0] || '')}{(c.nom?.[0] || '')}
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
              </div>
              <div className="flex-1 text-left overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-slate-900 dark:text-white truncate text-sm">{c.prenom} {c.nom}</span>
                  {c.intCount > 0 && <span className="text-[9px] font-black bg-primary-100 text-primary-600 px-1.5 py-0.5 rounded-full">{c.intCount}</span>}
                </div>
                <div className="text-[10px] text-slate-500 truncate font-medium flex items-center gap-1">
                  <Smartphone className="w-3 h-3" /> {c.telephone}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col relative bg-[#e5ddd5] dark:bg-slate-950 overflow-hidden">
        {selectedClient ? (
          <>
            {/* WhatsApp Background Pattern */}
            <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}></div>
            
            {/* Chat Header */}
            <div className="relative z-10 px-8 py-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4 cursor-pointer" onClick={() => setShowInfo(!showInfo)}>
                 {selectedClient.avatar_url ? (
                   <img src={selectedClient.avatar_url} alt="" className="w-10 h-10 rounded-xl object-cover shadow-sm" />
                 ) : (
                   <div className="w-10 h-10 rounded-xl bg-slate-950 dark:bg-white text-white dark:text-slate-950 flex items-center justify-center font-black text-xs">
                      {selectedClient.prenom?.[0]}{selectedClient.nom?.[0]}
                   </div>
                 )}
                 <div>
                    <h4 className="font-black text-slate-900 dark:text-white leading-none">{selectedClient.prenom} {selectedClient.nom}</h4>
                    <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">En ligne</span>
                 </div>
              </div>
              <div className="flex items-center gap-4">
                 <button onClick={() => setShowInfo(!showInfo)} className={`p-2 transition-colors ${showInfo ? 'text-primary-600' : 'text-slate-400 hover:text-primary-600'}`}><MoreVertical className="w-5 h-5" /></button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="relative z-10 flex-1 overflow-y-auto p-8 space-y-4 scrollbar-hide">
              {loadingChat ? (
                <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin w-8 h-8 text-primary-600" /></div>
              ) : discussion.map((m, idx) => {
                const isMe = m.sender_role === 'admin';
                return (
                  <div key={m.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                    <div className={`relative max-w-[75%] px-5 py-3 shadow-sm ${isMe ? 'bg-primary-600 text-white rounded-[20px] rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-[20px] rounded-tl-none'}`}>
                      <p className="text-sm font-medium leading-relaxed">{m.text}</p>
                      <div className="text-[9px] mt-1 font-bold uppercase opacity-60 flex justify-end gap-1 items-center">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {isMe && <CheckCircle className="w-2.5 h-2.5" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Chat Footer */}
            <div className="relative z-10 p-6 bg-white/90 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800">
               <form onSubmit={handleSend} className="flex gap-4 items-center">
                  <button type="button" className="p-2 text-slate-400 hover:text-primary-600 transition-colors"><Plus className="w-6 h-6" /></button>
                  <input 
                    value={newMsg} 
                    onChange={e => setNewMsg(e.target.value)} 
                    placeholder="Écrivez votre message..." 
                    className="flex-1 px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all" 
                  />
                  <button 
                    type="submit" 
                    disabled={!newMsg.trim()}
                    className="w-14 h-14 bg-primary-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform disabled:opacity-50 disabled:scale-100"
                  >
                    <Send className="w-5 h-5" />
                  </button>
               </form>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-12 opacity-40">
             <div className="w-32 h-32 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center mb-8">
                <MessageSquare className="w-16 h-16 text-primary-600" />
             </div>
             <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Messagerie Clients</h3>
             <p className="max-w-xs mt-4 text-slate-500 font-medium">Sélectionnez un client dans la liste pour voir l'historique et envoyer un message.</p>
          </div>
        )}
      </div>

      {/* Info Panel (Right Sidebar) */}
      {selectedClient && showInfo && (
        <div className="w-80 lg:w-96 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col animate-in slide-in-from-right duration-500 overflow-y-auto scrollbar-hide relative">
          <button onClick={() => setShowInfo(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-slate-800 rounded-full transition-colors z-10"><X className="w-5 h-5" /></button>
          <div className="p-8 text-center border-b border-slate-100 dark:border-slate-800 mt-4">
            {selectedClient.avatar_url ? (
              <img src={selectedClient.avatar_url} alt="" className="w-24 h-24 rounded-3xl object-cover shadow-2xl mx-auto mb-6" />
            ) : (
              <div className="w-24 h-24 bg-slate-950 dark:bg-white text-white dark:text-slate-950 rounded-3xl flex items-center justify-center text-3xl font-black shadow-2xl mx-auto mb-6">
                {selectedClient.prenom?.[0]}{selectedClient.nom?.[0]}
              </div>
            )}
            <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-none">{selectedClient.prenom} {selectedClient.nom}</h3>
            <p className="text-xs font-black text-primary-600 uppercase tracking-[0.2em] mt-3">Client Fasoriel</p>
          </div>

          <div className="p-8 space-y-8">
            <div className="space-y-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Coordonnées</h4>
              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                 <Smartphone className="w-5 h-5 text-slate-400" />
                 <span className="font-bold text-sm">{selectedClient.telephone}</span>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                 <Mail className="w-5 h-5 text-slate-400" />
                 <span className="font-bold text-sm truncate">{selectedClient.email}</span>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Résumé d'activité</h4>
              <div className="grid grid-cols-2 gap-4">
                 <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-2xl">
                    <div className="text-2xl font-black text-blue-600">{selectedClient.intCount}</div>
                    <div className="text-[9px] font-black text-blue-400 uppercase tracking-widest">Missions</div>
                 </div>
                 <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-2xl">
                    <div className="text-2xl font-black text-amber-600">{selectedClient.lastInt ? '1' : '0'}</div>
                    <div className="text-[9px] font-black text-amber-400 uppercase tracking-widest">Encours</div>
                 </div>
              </div>
            </div>

            <div className="pt-4 space-y-3">
              <button 
                onClick={() => setActivePage({ id: 'interventions', subId: selectedClient.id })}
                className="w-full py-4 bg-slate-950 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-600 transition-all flex items-center justify-center gap-3"
              >
                <ClipboardList className="w-4 h-4" /> Voir l'historique
              </button>
              <button 
                onClick={() => setActivePage({ id: 'interventions' })} // Simuler création
                className="w-full py-4 border-2 border-slate-100 dark:border-slate-800 text-slate-900 dark:text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
              >
                Nouvelle Intervention
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


export function SupportChatAdmin() {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [discussion, setDiscussion] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [filter, setFilter] = useState('all'); // all, client, technicien

  const loadContacts = async () => {
    try {
      const [clRes, techRes] = await Promise.all([
        usersAPI.getAll('client'),
        usersAPI.getAll('technicien')
      ]);
      const all = [
        ...(clRes.data.users || []).map(u => ({ ...u, role: 'client' })),
        ...(techRes.data.users || []).map(u => ({ ...u, role: 'technicien' }))
      ];
      setContacts(all);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { loadContacts(); }, []);

  const loadDiscussion = async (user) => {
    setSelectedUser(user);
    setLoadingChat(true);
    try {
      const res = await messagesAPI.getDiscussion(user.id);
      setDiscussion(res.data.messages || []);
    } catch (err) { console.error(err); } finally { setLoadingChat(false); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !selectedUser) return;
    try {
      await messagesAPI.sendMessage({ receiver_id: selectedUser.id, text: newMsg });
      setNewMsg('');
      loadDiscussion(selectedUser);
    } catch (err) { window.showToast("Erreur d'envoi", "error"); }
  };

  useEffect(() => {
    if (!selectedUser) return;
    const channel = supabase.channel(`admin-chat-${selectedUser.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, () => {
        loadDiscussion(selectedUser);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedUser?.id]);

  const filtered = contacts.filter(c => {
    const matchesSearch = ((c.nom || '') + ' ' + (c.prenom || '')).toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filter === 'all' || c.role === filter;
    return matchesSearch && matchesFilter;
  });

  if (loading) return <div className="p-20 text-center"><Loader2 className="animate-spin mx-auto w-10 h-10 text-primary-600" /></div>;

  return (
    <div className="h-[calc(100vh-160px)] flex bg-white dark:bg-slate-900 rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl animate-in fade-in duration-700">
      
      {/* Sidebar WhatsApp */}
      <div className="w-80 lg:w-96 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 shrink-0">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <h2 className="text-xl font-black text-slate-900 dark:text-white mb-6 tracking-tight">Messagerie</h2>
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Rechercher..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all" 
            />
          </div>
          <div className="flex gap-2">
             <button onClick={() => setFilter('all')} className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>Tous</button>
             <button onClick={() => setFilter('client')} className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'client' ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>Clients</button>
             <button onClick={() => setFilter('technicien')} className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${filter === 'technicien' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>Experts</button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {filtered.map(c => (
            <button 
              key={c.id} 
              onClick={() => loadDiscussion(c)}
              className={`w-full p-5 flex items-center gap-4 border-b border-slate-100/50 dark:border-slate-800/30 transition-all ${selectedUser?.id === c.id ? 'bg-white dark:bg-slate-800 shadow-sm border-l-4 border-l-primary-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800/50'}`}
            >
              {c.avatar_url ? (
                <img src={c.avatar_url} alt="" className="w-12 h-12 rounded-2xl object-cover shadow-lg shrink-0" />
              ) : (
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white text-xs font-black shadow-lg shrink-0 ${c.role === 'client' ? 'bg-primary-600' : 'bg-slate-900'}`}>
                  {(c.prenom?.[0] || '')}{(c.nom?.[0] || '')}
                </div>
              )}
              <div className="flex-1 text-left overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-slate-900 dark:text-white truncate text-sm">{c.prenom} {c.nom}</span>
                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded-md ${c.role === 'client' ? 'bg-blue-100 text-blue-600' : 'bg-green-100 text-green-600'}`}>{c.role === 'client' ? 'Client' : 'Expert'}</span>
                </div>
                <div className="text-[10px] text-slate-500 truncate font-medium">{c.telephone}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Area Chat WhatsApp */}
      <div className="flex-1 flex flex-col relative bg-[#e5ddd5] dark:bg-slate-950 overflow-hidden">
        {selectedUser ? (
          <>
            <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}></div>
            
            <div className="relative z-10 px-8 py-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4">
                 {selectedUser.avatar_url ? (
                   <img src={selectedUser.avatar_url} alt="" className="w-10 h-10 rounded-xl object-cover" />
                 ) : (
                   <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-xs text-white ${selectedUser.role === 'client' ? 'bg-primary-600' : 'bg-slate-900'}`}>
                      {selectedUser.prenom?.[0]}{selectedUser.nom?.[0]}
                   </div>
                 )}
                 <h4 className="font-black text-slate-900 dark:text-white">{selectedUser.prenom} {selectedUser.nom}</h4>
              </div>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto p-8 space-y-4 scrollbar-hide">
              {loadingChat ? (
                <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin w-8 h-8 text-primary-600" /></div>
              ) : discussion.map((m, idx) => {
                const isMe = m.sender_role === 'admin';
                return (
                  <div key={m.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                    <div className={`relative max-w-[75%] px-5 py-3 shadow-sm ${isMe ? 'bg-primary-600 text-white rounded-[20px] rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-[20px] rounded-tl-none'}`}>
                      <p className="text-sm font-medium leading-relaxed">{m.text}</p>
                      <div className="text-[9px] mt-1 font-bold uppercase opacity-60 flex justify-end gap-1 items-center">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {isMe && <CheckCircle className="w-2.5 h-2.5" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 p-6 bg-white/90 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800">
               <form onSubmit={handleSend} className="flex gap-4 items-center">
                  <button type="button" className="p-2 text-slate-400 hover:text-primary-600 transition-colors"><Plus className="w-6 h-6" /></button>
                  <input value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Écrivez votre message..." className="flex-1 px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all" />
                  <button type="submit" disabled={!newMsg.trim()} className="w-14 h-14 bg-primary-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform disabled:opacity-50"><Send className="w-5 h-5" /></button>
               </form>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-12 opacity-40">
             <div className="w-32 h-32 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center mb-8">
                <MessageSquare className="w-16 h-16 text-primary-600" />
             </div>
             <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Messagerie Globale</h3>
             <p className="max-w-xs mt-4 text-slate-500 font-medium">Sélectionnez un contact pour démarrer une discussion.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function TechniciensAdmin({ setActivePage, activePage }) {
  const [techs, setTechs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTech, setSelectedTech] = useState(null);
  const [discussion, setDiscussion] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loadingChat, setLoadingChat] = useState(false);
  const [showInfo, setShowInfo] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nom: '', prenom: '', email: '', telephone: '', specialite: '' });

  const loadData = async () => {
    try {
      const res = await usersAPI.getAll('technicien');
      const data = res.data.users || [];
      setTechs(data);
      
      if (activePage?.subId && !selectedTech) {
        const target = data.find(x => x.id === activePage.subId);
        if (target) loadDiscussion(target);
      }
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  useEffect(() => { loadData(); }, [activePage?.subId]);

  const loadDiscussion = async (tech) => {
    setSelectedTech(tech);
    setLoadingChat(true);
    try {
      const res = await messagesAPI.getDiscussion(tech.id);
      setDiscussion(res.data.messages || []);
    } catch (err) { console.error(err); } finally { setLoadingChat(false); }
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim() || !selectedTech) return;
    try {
      await messagesAPI.sendMessage({ receiver_id: selectedTech.id, text: newMsg });
      setNewMsg('');
      loadDiscussion(selectedTech);
    } catch (err) { window.showToast("Erreur d'envoi", "error"); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await usersAPI.createTechnicien(form);
      setShowForm(false);
      setForm({ nom: '', prenom: '', email: '', telephone: '', specialite: '' });
      loadData();
      window.showToast(`✅ Technicien créé ! Ses identifiants ont été envoyés.`, 'success');
    } catch (err) { window.showToast("Erreur lors de la création.", "error"); }
  };

  useEffect(() => {
    if (!selectedTech) return;
    const channel = supabase.channel(`tech-chat-${selectedTech.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, () => {
        loadDiscussion(selectedTech);
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedTech?.id]);

  const filtered = techs.filter(t => 
    ((t.nom || '') + ' ' + (t.prenom || '')).toLowerCase().includes(searchTerm.toLowerCase()) ||
    (t.specialite || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading && techs.length === 0) return <div className="p-20 text-center"><Loader2 className="animate-spin mx-auto w-10 h-10 text-primary-600" /></div>;

  return (
    <div className="h-[calc(100vh-160px)] flex bg-white dark:bg-slate-900 rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl animate-in fade-in duration-700">
      
      {/* Sidebar - Experts */}
      <div className="w-80 lg:w-96 flex flex-col border-r border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 shrink-0">
        <div className="p-6 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Experts</h2>
            <button 
              onClick={() => setShowForm(true)}
              className="p-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl hover:scale-110 transition-transform shadow-lg"
            >
              <UserPlus className="w-5 h-5" />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Rechercher un expert..." 
              value={searchTerm} 
              onChange={e => setSearchTerm(e.target.value)} 
              className="w-full pl-10 pr-4 py-3 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all" 
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {filtered.map(t => (
            <button 
              key={t.id} 
              onClick={() => loadDiscussion(t)}
              className={`w-full p-5 flex items-center gap-4 border-b border-slate-100/50 dark:border-slate-800/30 transition-all ${selectedTech?.id === t.id ? 'bg-white dark:bg-slate-800 shadow-sm border-l-4 border-l-primary-600' : 'hover:bg-slate-100 dark:hover:bg-slate-800/50'}`}
            >
              <div className="relative">
                {t.avatar_url ? (
                  <img src={t.avatar_url} alt="" className="w-12 h-12 rounded-2xl object-cover shadow-inner shrink-0" />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-600 flex items-center justify-center text-xs font-black shadow-inner shrink-0">
                    {(t.prenom?.[0] || '')}{(t.nom?.[0] || '')}
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-white dark:border-slate-900 rounded-full"></div>
              </div>
              <div className="flex-1 text-left overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-slate-900 dark:text-white truncate text-sm">{t.prenom} {t.nom}</span>
                </div>
                <div className="text-[9px] font-black text-primary-600/60 uppercase tracking-widest truncate">{t.specialite || 'Généraliste'}</div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col relative bg-[#e5ddd5] dark:bg-slate-950 overflow-hidden">
        {selectedTech ? (
          <>
            <div className="absolute inset-0 opacity-[0.06] pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}></div>
            
            <div className="relative z-10 px-8 py-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-4 cursor-pointer" onClick={() => setShowInfo(!showInfo)}>
                 {selectedTech.avatar_url ? (
                   <img src={selectedTech.avatar_url} alt="" className="w-10 h-10 rounded-xl object-cover shadow-sm" />
                 ) : (
                   <div className="w-10 h-10 rounded-xl bg-primary-100 text-primary-600 flex items-center justify-center font-black text-xs">
                      {selectedTech.prenom?.[0]}{selectedTech.nom?.[0]}
                   </div>
                 )}
                 <div>
                    <h4 className="font-black text-slate-900 dark:text-white leading-none">{selectedTech.prenom} {selectedTech.nom}</h4>
                    <span className="text-[10px] font-bold text-green-500 uppercase tracking-widest">En ligne</span>
                 </div>
              </div>
              <div className="flex items-center gap-4">
                 <button onClick={() => setShowInfo(!showInfo)} className={`p-2 transition-colors ${showInfo ? 'text-primary-600' : 'text-slate-400 hover:text-primary-600'}`}><MoreVertical className="w-5 h-5" /></button>
              </div>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto p-8 space-y-4 scrollbar-hide">
              {loadingChat ? (
                <div className="h-full flex items-center justify-center"><Loader2 className="animate-spin w-8 h-8 text-primary-600" /></div>
              ) : discussion.map((m, idx) => {
                const isMe = m.sender_role === 'admin';
                return (
                  <div key={m.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                    <div className={`relative max-w-[75%] px-5 py-3 shadow-sm ${isMe ? 'bg-primary-600 text-white rounded-[20px] rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-[20px] rounded-tl-none'}`}>
                      <p className="text-sm font-medium leading-relaxed">{m.text}</p>
                      <div className="text-[9px] mt-1 font-bold uppercase opacity-60 flex justify-end gap-1 items-center">
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {isMe && <CheckCircle className="w-2.5 h-2.5" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="relative z-10 p-6 bg-white/90 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800">
               <form onSubmit={handleSend} className="flex gap-4 items-center">
                  <button type="button" className="p-2 text-slate-400 hover:text-primary-600 transition-colors"><Plus className="w-6 h-6" /></button>
                  <input value={newMsg} onChange={e => setNewMsg(e.target.value)} placeholder="Écrivez votre message..." className="flex-1 px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all" />
                  <button type="submit" disabled={!newMsg.trim()} className="w-14 h-14 bg-primary-600 text-white rounded-2xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform disabled:opacity-50"><Send className="w-5 h-5" /></button>
               </form>
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-12 opacity-40">
             <div className="w-32 h-32 bg-primary-100 dark:bg-primary-900/20 rounded-full flex items-center justify-center mb-8">
                <HardHat className="w-16 h-16 text-primary-600" />
             </div>
             <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Messagerie Experts</h3>
             <p className="max-w-xs mt-4 text-slate-500 font-medium">Sélectionnez un expert pour coordonner ses interventions.</p>
          </div>
        )}
      </div>

      {/* Info Panel */}
      {selectedTech && showInfo && (
        <div className="w-80 lg:w-96 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col animate-in slide-in-from-right duration-500 overflow-y-auto scrollbar-hide relative">
          <button onClick={() => setShowInfo(false)} className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-slate-800 rounded-full transition-colors z-10"><X className="w-5 h-5" /></button>
          <div className="p-8 text-center border-b border-slate-100 dark:border-slate-800 mt-4">
            {selectedTech.avatar_url ? (
              <img src={selectedTech.avatar_url} alt="" className="w-24 h-24 rounded-3xl object-cover shadow-xl mx-auto mb-6" />
            ) : (
              <div className="w-24 h-24 bg-primary-100 text-primary-600 rounded-3xl flex items-center justify-center text-3xl font-black shadow-xl mx-auto mb-6">
                {selectedTech.prenom?.[0]}{selectedTech.nom?.[0]}
              </div>
            )}
            <h3 className="text-2xl font-black text-slate-900 dark:text-white leading-none">{selectedTech.prenom} {selectedTech.nom}</h3>
            <p className="text-xs font-black text-primary-600 uppercase tracking-[0.2em] mt-3">{selectedTech.specialite || 'Expert Technique'}</p>
          </div>

          <div className="p-8 space-y-8">
            <div className="space-y-4">
              <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Coordonnées</h4>
              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                 <Smartphone className="w-5 h-5 text-slate-400" />
                 <span className="font-bold text-sm">{selectedTech.telephone}</span>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                 <Mail className="w-5 h-5 text-slate-400" />
                 <span className="font-bold text-sm truncate">{selectedTech.email}</span>
              </div>
            </div>

            <div className="pt-4">
              <button 
                onClick={() => setActivePage({ id: 'interventions' })}
                className="w-full py-4 bg-slate-950 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-primary-600 transition-all flex items-center justify-center gap-3"
              >
                <ClipboardList className="w-4 h-4" /> Voir ses missions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Inscription */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setShowForm(false)}></div>
           <div className="relative bg-white dark:bg-slate-900 w-full max-w-xl rounded-[32px] p-10 shadow-2xl animate-in zoom-in-95 duration-300">
              <div className="flex justify-between items-center mb-8">
                 <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Inscrire un expert</h3>
                 <button onClick={() => setShowForm(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"><X className="w-6 h-6" /></button>
              </div>
              
              <form onSubmit={handleCreate} className="space-y-6">
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Prénom</label>
                       <input type="text" required value={form.prenom} onChange={e => setForm({...form, prenom: e.target.value})} className="w-full px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Nom</label>
                       <input type="text" required value={form.nom} onChange={e => setForm({...form, nom: e.target.value})} className="w-full px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20" />
                    </div>
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Email (Identifiant Gmail)</label>
                    <input type="email" required value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20" />
                 </div>
                 <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Téléphone</label>
                       <input type="tel" required value={form.telephone} onChange={e => setForm({...form, telephone: e.target.value})} className="w-full px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20" />
                    </div>
                    <div className="space-y-2">
                       <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">Spécialité</label>
                       <input type="text" required value={form.specialite} onChange={e => setForm({...form, specialite: e.target.value})} className="w-full px-6 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20" />
                    </div>
                 </div>
                 <button type="submit" className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all shadow-xl mt-4">Confirmer l'inscription</button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}


export function DevisAdmin() {
  const [devisList, setDevisList] = useState([]);
  const [ints, setInts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payingId, setPayingId] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showGen, setShowGen] = useState(false);
  const [genForm, setGenForm] = useState({ intId: '', montant: '', desc: '' });
  const [searchTerm, setSearchTerm] = useState('');

  const loadData = async () => {
    try {
      const [devRes, intRes] = await Promise.all([devisAPI.getAll(), interventionsAPI.getAll()]);
      setDevisList(devRes.data.devis || []);
      setInts(intRes.data.interventions.filter(i => 
        i.statut === 'nouvelle' && (!i.devis || i.devis.length === 0)
      ));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleGenDevis = async (e) => {
    e.preventDefault();
    try {
      await devisAPI.create({
        intervention_id: genForm.intId,
        montant_total: parseFloat(genForm.montant),
        description: genForm.desc,
        valide_jusqu_au: new Date(Date.now() + 15 * 24 * 3600 * 1000).toISOString()
      });
      window.showToast("Devis généré et envoyé au client !");
      setShowGen(false);
      setGenForm({ intId: '', montant: '', desc: '' });
      loadData();
    } catch (err) {
      window.showToast("Erreur lors de la génération.", "error");
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();
    try {
      await devisAPI.enregistrerPaiement(payingId, parseFloat(paymentAmount));
      setPayingId(null);
      setPaymentAmount('');
      loadData();
      window.showToast("Paiement encaissé avec succès !");
    } catch (err) {
      window.showToast("Erreur lors de l'enregistrement.", "error");
    }
  };

  const filteredDevis = devisList.filter(d => 
    d.intervention?.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.intervention?.client?.nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    d.intervention?.client?.prenom?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const totalEncaisse = devisList.reduce((sum, d) => sum + (d.montant_paye || 0), 0);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Calcul des finances...</p>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Finances & Devis</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Gérez la facturation et les encaissements.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary-600 transition-colors" />
            <input 
              type="text" 
              placeholder="Rechercher un devis..." 
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="pl-12 pr-6 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] w-full md:w-64 outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all shadow-sm"
            />
          </div>
          <button 
            onClick={() => setShowGen(true)}
            className="flex items-center gap-2 px-6 py-4 bg-primary-600 text-white rounded-[24px] font-black text-xs uppercase tracking-widest shadow-xl shadow-primary-200 hover:scale-105 transition-all"
          >
            <Plus className="w-5 h-5" /> Créer un devis
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Statistics Cards */}
        <div className="lg:col-span-12 grid grid-cols-1 md:grid-cols-3 gap-6 mb-4">
          <div className="bg-slate-900 p-8 rounded-[40px] text-white flex justify-between items-center relative overflow-hidden">
             <div className="relative z-10">
                <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Total encaissé</div>
                <div className="text-3xl font-black">{totalEncaisse.toLocaleString()} FCFA</div>
             </div>
             <Wallet className="w-12 h-12 text-slate-800 absolute -right-2 -bottom-2" />
          </div>
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 flex justify-between items-center">
             <div>
                <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Devis en attente</div>
                <div className="text-3xl font-black text-slate-900 dark:text-white">{devisList.filter(d => d.statut_paiement === 'non_paye').length}</div>
             </div>
             <Clock className="w-10 h-10 text-amber-500" />
          </div>
          <div className="bg-white dark:bg-slate-900 p-8 rounded-[40px] border border-slate-100 dark:border-slate-800 flex justify-between items-center">
             <div>
                <div className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Paiements complets</div>
                <div className="text-3xl font-black text-slate-900 dark:text-white">{devisList.filter(d => d.statut_paiement === 'paye').length}</div>
             </div>
             <CheckCircle className="w-10 h-10 text-green-500" />
          </div>
        </div>

        {/* Table Area */}
        <div className="lg:col-span-12">
          <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
            <table className="w-full text-left">
               <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950/50 border-b border-slate-100 dark:border-slate-800 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                     <th className="px-8 py-6">Mission / Client</th>
                     <th className="px-8 py-6">Montant Total</th>
                     <th className="px-8 py-6">Déjà Payé</th>
                     <th className="px-8 py-6">Statut</th>
                     <th className="px-8 py-6 text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
                  {filteredDevis.map(d => (
                    <tr key={d.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group">
                       <td className="px-8 py-6">
                          <div className="font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">{d.intervention?.titre}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{d.intervention?.client?.prenom} {d.intervention?.client?.nom}</div>
                       </td>
                       <td className="px-8 py-6 font-black text-slate-900 dark:text-white">{d.montant_total.toLocaleString()} FCFA</td>
                       <td className="px-8 py-6">
                          <div className="text-sm font-bold text-green-600">{d.montant_paye?.toLocaleString() || 0} FCFA</div>
                          <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full mt-2 overflow-hidden">
                             <div className="h-full bg-green-500" style={{ width: `${Math.min((d.montant_paye/d.montant_total)*100, 100)}%` }}></div>
                          </div>
                       </td>
                       <td className="px-8 py-6">
                          <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                            d.statut_paiement === 'paye' ? 'bg-green-50 text-green-600 border-green-100' : 
                            d.statut_paiement === 'partiel' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
                            'bg-slate-50 text-slate-400 border-slate-100'
                          }`}>
                            {d.statut_paiement === 'paye' ? 'Réglé' : d.statut_paiement === 'partiel' ? 'Acompte' : 'À régler'}
                          </span>
                       </td>
                       <td className="px-8 py-6 text-right">
                          {d.statut_paiement !== 'paye' && (
                            <button 
                              onClick={() => setPayingId(d.id)}
                              className="px-4 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-xl text-xs font-black uppercase tracking-widest hover:scale-105 transition-all"
                            >
                              + Encaisser
                            </button>
                          )}
                       </td>
                    </tr>
                  ))}
               </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Génération Devis */}
      {showGen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[40px] shadow-2xl p-10 animate-in zoom-in-95 duration-300 relative">
              <button onClick={() => setShowGen(false)} className="absolute top-8 right-8 p-2 hover:bg-slate-100 rounded-full text-slate-400"><X className="w-6 h-6" /></button>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-8 tracking-tight">Nouveau Devis</h3>
              <form onSubmit={handleGenDevis} className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mission concernée *</label>
                    <select 
                      required 
                      value={genForm.intId} 
                      onChange={e => setGenForm({ ...genForm, intId: e.target.value })}
                      className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10"
                    >
                      <option value="">Sélectionner une mission</option>
                      {ints.map(i => <option key={i.id} value={i.id}>{i.titre} ({i.client?.nom})</option>)}
                    </select>
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant Total (FCFA) *</label>
                    <input required type="number" placeholder="0" value={genForm.montant} onChange={e => setGenForm({ ...genForm, montant: e.target.value })} className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10" />
                 </div>
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Détails de la prestation</label>
                    <textarea rows={3} placeholder="Détails du travail à effectuer..." value={genForm.desc} onChange={e => setGenForm({ ...genForm, desc: e.target.value })} className="w-full px-5 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 resize-none" />
                 </div>
                 <button type="submit" className="w-full py-5 bg-primary-600 text-white rounded-[24px] font-black text-sm uppercase tracking-widest shadow-xl shadow-primary-200">Générer & Envoyer</button>
              </form>
           </div>
        </div>
      )}

      {/* Modal Paiement */}
      {payingId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
           <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[40px] shadow-2xl p-10 animate-in zoom-in-95 duration-300 relative">
              <button onClick={() => setPayingId(null)} className="absolute top-8 right-8 p-2 hover:bg-slate-100 rounded-full text-slate-400"><X className="w-6 h-6" /></button>
              <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-8 tracking-tight">Encaisser un paiement</h3>
              <form onSubmit={handlePayment} className="space-y-6">
                 <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Montant du versement (FCFA)</label>
                    <input required type="number" placeholder="Montant encaissé" value={paymentAmount} onChange={e => setPaymentAmount(e.target.value)} className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-[24px] font-bold text-center text-2xl text-primary-600 outline-none focus:ring-4 focus:ring-primary-500/10" />
                 </div>
                 <button type="submit" className="w-full py-5 bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-[24px] font-black text-sm uppercase tracking-widest shadow-xl">Valider l'encaissement</button>
              </form>
           </div>
        </div>
      )}
    </div>
  );
}

export function ServicesAdmin() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formVisible, setFormVisible] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [uploading, setUploading] = useState(false);
  
  const [form, setForm] = useState({
    nom: '',
    description: '',
    image_url: '',
    details: []
  });

  const loadServices = async () => {
    setLoading(true);
    try {
      const res = await servicesAPI.getAll();
      setServices(res.data.services || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadServices(); }, []);

  const openForm = (service = null) => {
    if (service) {
      setEditingService(service.id);
      setForm({
        nom: service.nom,
        description: service.description || '',
        image_url: service.image_url || '',
        details: Array.isArray(service.details) ? service.details : []
      });
    } else {
      setEditingService(null);
      setForm({ nom: '', description: '', image_url: '', details: [] });
    }
    setFormVisible(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `services/${fileName}`;

      const { data, error } = await supabase.storage
        .from('service-images')
        .upload(filePath, file);

      if (error) throw error;

      const { data: { publicUrl } } = supabase.storage
        .from('service-images')
        .getPublicUrl(filePath);

      setForm({ ...form, image_url: publicUrl });
      alert("Image téléchargée avec succès !");
    } catch (err) {
      console.error(err);
      alert("Erreur lors du téléchargement de l'image. Vérifiez que le bucket 'service-images' existe en mode public sur Supabase.");
    } finally {
      setUploading(false);
    }
  };

  const handleAddDetail = () => {
    setForm({ ...form, details: [...form.details, { titre: '', description: '' }] });
  };

  const handleDetailChange = (index, field, value) => {
    const newDetails = [...form.details];
    newDetails[index][field] = value;
    setForm({ ...form, details: newDetails });
  };

  const handleRemoveDetail = (index) => {
    const newDetails = [...form.details];
    newDetails.splice(index, 1);
    setForm({ ...form, details: newDetails });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingService) {
        await servicesAPI.update(editingService, form);
      } else {
        await servicesAPI.create(form);
      }
      setFormVisible(false);
      loadServices();
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'enregistrement");
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Voulez-vous vraiment supprimer ce service ?")) {
      try {
        await servicesAPI.delete(id);
        loadServices();
      } catch (err) {
        console.error(err);
        alert("Erreur lors de la suppression");
      }
    }
  };

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 mb-10">
        <div>
          <h2 className="text-3xl font-black text-slate-900">Catalogue des Services</h2>
          <p className="text-slate-500 mt-1">Configurez les prestations visibles par vos clients.</p>
        </div>
        <button 
          onClick={() => openForm()} 
          className="flex items-center gap-2 px-6 py-3 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-2xl transition-all shadow-lg shadow-primary-100"
        >
          <span>+ Ajouter une prestation</span>
        </button>
      </div>

      {formVisible && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity" onClick={() => setFormVisible(false)}></div>
          
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden relative z-10 flex flex-col animate-in zoom-in-95 duration-300">
            <div className="flex justify-between items-center p-8 border-b border-slate-50 shrink-0">
              <h3 className="text-2xl font-black text-slate-900">
                {editingService ? 'Modifier la prestation' : 'Nouvelle prestation'}
              </h3>
              <button onClick={() => setFormVisible(false)} className="w-12 h-12 flex items-center justify-center bg-slate-50 hover:bg-slate-100 text-slate-400 rounded-full transition-colors text-3xl">×</button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 sm:p-10 custom-scrollbar">
              <form id="adminServiceForm" onSubmit={handleSubmit} className="space-y-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Nom de la prestation *</label>
                      <input 
                        required 
                        value={form.nom} 
                        onChange={e => setForm({ ...form, nom: e.target.value })} 
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary-50 focus:border-primary-600 outline-none transition-all font-medium"
                        placeholder="Ex: Maintenance Informatique" 
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Description générale</label>
                      <textarea 
                        value={form.description} 
                        onChange={e => setForm({ ...form, description: e.target.value })} 
                        rows={4}
                        className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-4 focus:ring-primary-50 focus:border-primary-600 outline-none transition-all font-medium resize-none"
                        placeholder="Décrivez brièvement le service..." 
                      />
                    </div>

                    <div className="p-6 bg-primary-50/50 rounded-2xl border border-primary-100">
                      <label className="text-xs font-black text-primary-600 uppercase tracking-widest block mb-4">Image de couverture</label>
                      <div className="flex flex-col sm:flex-row items-center gap-6">
                        <div className="w-32 h-32 rounded-2xl border-2 border-dashed border-primary-200 bg-white overflow-hidden shrink-0 flex items-center justify-center relative group">
                          {form.image_url ? (
                            <>
                              <img src={form.image_url} alt="Aperçu" className="w-full h-full object-cover" />
                              <button 
                                type="button"
                                onClick={() => setForm({...form, image_url: ''})}
                                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                              >
                                Supprimer
                              </button>
                            </>
                          ) : (
                            <div className="text-primary-100">Image</div>
                          )}
                        </div>
                        <div className="flex-1 space-y-3">
                          <input 
                            type="file" 
                            id="service-image"
                            accept="image/*" 
                            onChange={handleImageUpload} 
                            disabled={uploading}
                            className="hidden"
                          />
                          <label 
                            htmlFor="service-image"
                            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm cursor-pointer transition-all ${uploading ? 'bg-slate-100 text-slate-400' : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-100'}`}
                          >
                            {uploading ? 'Chargement...' : 'Choisir une image'}
                          </label>
                          <p className="text-[11px] text-slate-400">JPG, PNG ou WebP. Max 5Mo.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-black text-slate-500 uppercase tracking-widest">Points clés (Détails)</label>
                      <button 
                        type="button" 
                        onClick={handleAddDetail}
                        className="text-xs font-bold text-primary-600 hover:text-primary-700 flex items-center gap-1 bg-primary-50 px-3 py-1.5 rounded-lg transition-all"
                      >
                        + Ajouter un point
                      </button>
                    </div>
                    
                    <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
                      {form.details.map((detail, idx) => (
                        <div key={idx} className="p-5 bg-white border border-slate-100 rounded-2xl shadow-sm space-y-3 relative group">
                          <button 
                            type="button" 
                            onClick={() => handleRemoveDetail(idx)}
                            className="absolute top-4 right-4 text-slate-300 hover:text-red-500 transition-colors"
                          >
                            ×
                          </button>
                          <input 
                            value={detail.titre} 
                            onChange={e => handleDetailChange(idx, 'titre', e.target.value)}
                            className="w-full bg-transparent font-bold text-slate-800 outline-none border-b border-slate-50 focus:border-primary-500 pb-1"
                            placeholder="Titre du point" 
                          />
                          <textarea 
                            value={detail.description} 
                            onChange={e => handleDetailChange(idx, 'description', e.target.value)}
                            className="w-full bg-transparent text-sm text-slate-500 outline-none resize-none"
                            placeholder="Description..."
                            rows={2}
                          />
                        </div>
                      ))}
                      {form.details.length === 0 && (
                        <div className="text-center py-10 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          <p className="text-sm text-slate-400">Aucun point technique ajouté.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </form>
            </div>
            <div className="p-8 bg-slate-50 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-4 shrink-0">
              <button type="button" onClick={() => setFormVisible(false)} className="px-8 py-4 bg-white hover:bg-gray-100 text-slate-600 font-bold rounded-2xl border border-slate-200 transition-all">Annuler</button>
              <button form="adminServiceForm" type="submit" className="px-10 py-4 bg-primary-600 hover:bg-primary-700 text-white font-bold rounded-2xl transition-all shadow-xl shadow-primary-100">Enregistrer le service</button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-32 bg-white rounded-[40px] border border-slate-100 shadow-sm">
          <Loader2 className="w-16 h-16 animate-spin text-primary-600 mb-6" />
          <p className="text-slate-400 font-black text-sm tracking-[0.3em] uppercase">Chargement du catalogue</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-10">
          {services.map(s => (
            <div key={s.id} className="group bg-white rounded-[40px] border border-slate-100 overflow-hidden shadow-sm hover:shadow-[0_32px_64px_-12px_rgba(0,0,0,0.08)] hover:-translate-y-4 transition-all duration-700 flex flex-col">
              <div className="aspect-[16/10] bg-slate-50 relative overflow-hidden">
                {s.image_url ? (
                  <img src={s.image_url} alt={s.nom} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-primary-50">
                    <Wrench className="w-12 h-12 text-primary-100 opacity-20" />
                  </div>
                )}
                <div className="absolute top-6 right-6 flex gap-2">
                  <button 
                    onClick={() => openForm(s)} 
                    className="px-6 py-2.5 bg-white/90 backdrop-blur-xl shadow-2xl rounded-2xl text-primary-600 font-bold text-sm hover:bg-primary-600 hover:text-white transition-all transform hover:scale-105"
                  >
                    Modifier
                  </button>
                </div>
                <div className="absolute bottom-6 left-6">
                  <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${s.actif ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {s.actif ? 'Actif' : 'Inactif'}
                  </span>
                </div>
              </div>
              <div className="p-10 flex-1 flex flex-col">
                <h3 className="text-2xl font-black text-slate-900 mb-3 group-hover:text-primary-600 transition-colors">{s.nom}</h3>
                <p className="text-slate-500 line-clamp-3 leading-relaxed mb-6 flex-1">
                  {s.description || "Aucune description définie pour cette prestation."}
                </p>
                <div className="flex items-center gap-2 pt-6 border-t border-slate-50">
                  <div className="flex -space-x-2">
                    <div className="w-8 h-8 rounded-full border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">
                      {s.details?.length || 0}
                    </div>
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-300 ml-2">Points techniques</span>
                </div>
              </div>
            </div>
          ))}
          {services.length === 0 && (
            <div className="col-span-full py-20 text-center bg-white rounded-2xl border border-dashed border-gray-200">
              <p className="text-gray-400">Aucun service dans le catalogue.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function SettingsAdmin() {
  const [settings, setSettings] = useState({ 
    email_user: '', email_pass: '', company_name: '',
    contact_phone: '', contact_email: '', contact_address: '' 
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await usersAPI.getCompanySettings();
        const s = res.data.settings || {};
        setSettings({
          email_user: s.email_user || '',
          email_pass: s.email_pass || '',
          company_name: s.company_name || '',
          contact_phone: s.contact_phone || '',
          contact_email: s.contact_email || '',
          contact_address: s.contact_address || ''
        });
      } catch (err) {
        console.error("Erreur chargement paramètres:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await usersAPI.updateCompanySettings(settings);
      window.showToast("Paramètres mis à jour avec succès !");
    } catch (err) {
      window.showToast("Erreur lors de la sauvegarde.", "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Chargement des paramètres...</p>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500 max-w-4xl mx-auto">
      <div className="mb-12">
        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Paramètres Généraux</h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Gérez l'identité et la communication de votre plateforme.</p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Section Entreprise */}
        <div className="bg-white dark:bg-slate-900 rounded-[40px] border border-slate-100 dark:border-slate-800 shadow-xl shadow-slate-200/40 dark:shadow-none overflow-hidden">
          <div className="p-8 border-b border-slate-50 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20 flex items-center gap-4">
            <div className="w-12 h-12 bg-primary-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-primary-200">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white">Paramètres de l'entreprise</h3>
              <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Configuration de la communication</p>
            </div>
          </div>

          <form onSubmit={handleSave} className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nom de l'entreprise</label>
                <input 
                  type="text" 
                  value={settings.company_name}
                  onChange={e => setSettings({...settings, company_name: e.target.value})}
                  placeholder="Ex: Faso Riel"
                  className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email d'envoi (Gmail)</label>
                <div className="relative">
                   <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                   <input 
                    type="email" 
                    value={settings.email_user}
                    onChange={e => setSettings({...settings, email_user: e.target.value})}
                    placeholder="contact@entreprise.com"
                    className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
                Mot de passe d'application Google 
                <span className="bg-amber-100 text-amber-700 px-2 py-0.5 rounded-lg normal-case font-bold">Code de 16 caractères</span>
              </label>
              <div className="relative">
                 <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                 <input 
                  type="password" 
                  value={settings.email_pass}
                  onChange={e => setSettings({...settings, email_pass: e.target.value})}
                  placeholder="•••• •••• •••• ••••"
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all"
                />
              </div>
              <p className="text-[10px] text-slate-400 font-medium leading-relaxed p-2 italic">
                Ce mot de passe est différent de votre mot de passe habituel. Il s'agit du code généré par Google dans "Sécurité > Mots de passe des applications".
              </p>
            </div>

            <hr className="border-slate-100 dark:border-slate-800 my-8" />
            <h4 className="text-lg font-black text-slate-900 dark:text-white mb-6">Informations de contact public</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Téléphone de contact</label>
                <input 
                  type="text" 
                  value={settings.contact_phone}
                  onChange={e => setSettings({...settings, contact_phone: e.target.value})}
                  placeholder="+226 00 00 00 00"
                  className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all"
                />
              </div>

              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email public</label>
                <input 
                  type="email" 
                  value={settings.contact_email}
                  onChange={e => setSettings({...settings, contact_email: e.target.value})}
                  placeholder="contact@entreprise.com"
                  className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Adresse physique</label>
              <input 
                type="text" 
                value={settings.contact_address}
                onChange={e => setSettings({...settings, contact_address: e.target.value})}
                placeholder="Ouagadougou, Burkina Faso"
                className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-2xl font-bold outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all"
              />
            </div>

            <div className="pt-6">
              <button 
                type="submit" 
                disabled={saving}
                className="w-full md:w-auto px-10 py-5 bg-primary-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-primary-200 hover:scale-105 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
              >
                {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Enregistrer les paramètres
              </button>
            </div>
          </form>
        </div>

        {/* Section Aide/Statut */}
        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/50 rounded-[40px] p-8 flex items-start gap-6">
           <div className="w-12 h-12 bg-amber-500 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg shadow-amber-200 dark:shadow-none">
              <AlertCircle className="w-6 h-6" />
           </div>
           <div>
              <h4 className="text-lg font-black text-amber-800 dark:text-amber-400 mb-1">Comment configurer Gmail ?</h4>
              <p className="text-sm font-medium text-amber-700 dark:text-amber-500 leading-relaxed">
                Pour que l'envoi d'emails fonctionne, vous devez activer la "Validation en deux étapes" sur votre compte Google, puis aller dans <strong>Sécurité > Mots de passe des applications</strong> pour générer le code de 16 caractères à saisir ci-dessus.
              </p>
           </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageTitle: { fontSize: '20px', fontWeight: '700', color: '#1a1a2e', marginBottom: '20px' },
  sectionTitle: { fontSize: '15px', fontWeight: '600', color: '#1a1a2e', margin: '24px 0 12px' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '16px' },
  statCard: { background: '#fff', borderRadius: '14px', padding: '20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', border: '1px solid #e8ecf4' },
  statIcon: { fontSize: '24px' },
  statValue: { fontSize: '28px', fontWeight: '700' },
  statLabel: { fontSize: '12px', color: '#888' },
  revenueCard: { background: 'linear-gradient(135deg, #1a3a6e, #2563a8)', borderRadius: '14px', padding: '20px 24px', marginBottom: '24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  revLabel: { color: 'rgba(255,255,255,0.8)', fontSize: '13px' },
  revValue: { color: '#fff', fontSize: '26px', fontWeight: '700' },
  revIcon: { fontSize: '36px' },
  table: { background: '#fff', borderRadius: '14px', overflow: 'hidden', border: '1px solid #e8ecf4' },
  tableHeader: { display: 'flex', padding: '12px 16px', background: '#f8f9fd', borderBottom: '1px solid #e8ecf4', fontSize: '12px', fontWeight: '600', color: '#888', gap: '12px' },
  tableRow: { display: 'flex', padding: '14px 16px', borderBottom: '1px solid #f0f2f8', alignItems: 'center', gap: '12px' },
  badge: { padding: '4px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: '700' },
  viewAll: { marginTop: '14px', background: 'transparent', border: 'none', color: '#1a3a6e', fontWeight: '600', cursor: 'pointer' },
  cardsGrid: { display: 'flex', flexDirection: 'column', gap: '12px' },
  personCard: { background: '#fff', borderRadius: '14px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px', border: '1px solid #e8ecf4' },
  avatar: { width: '46px', height: '46px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '700' },
  personName: { fontSize: '14px', fontWeight: '600' },
  personInfo: { fontSize: '12px', color: '#888' },
  intCount: { textAlign: 'center', minWidth: '60px' },
  detailPanel: { background: '#fff', borderRadius: '16px', border: '1px solid #e8ecf4', display: 'flex', flexDirection: 'column', height: 'fit-content', position: 'sticky', top: '20px' },
  panelHeader: { padding: '16px', borderBottom: '1px solid #f0f0f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  panelContent: { padding: '16px' },
  panelLabel: { fontSize: '11px', fontWeight: '700', color: '#888', marginBottom: '6px', textTransform: 'uppercase' },
  panelText: { fontSize: '13px', color: '#333', lineHeight: '1.5', background: '#f9f9f9', padding: '10px', borderRadius: '8px' },
  panelInput: { width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd', fontSize: '13px', marginBottom: '12px', outline: 'none' },
  panelBtn: { width: '100%', background: '#1a3a6e', color: '#fff', border: 'none', padding: '12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' },
  chatBox: { marginTop: '20px', borderTop: '1px solid #eee', paddingTop: '16px' },
  chatMessages: { maxHeight: '200px', overflowY: 'auto', marginBottom: '10px' },
  addBtn: { background: '#e8f4fd', color: '#1a3a6e', border: 'none', padding: '8px 16px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' },
  createForm: { background: '#fff', borderRadius: '14px', padding: '20px', border: '1px solid #e8ecf4', marginBottom: '20px' },
  assignCard: { background: '#f8f9fd', padding: '14px', borderRadius: '12px', marginBottom: '20px' },
};
