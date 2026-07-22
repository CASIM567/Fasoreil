import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { interventionsAPI, messagesAPI } from "../api";
import InterventionMap from "../components/InterventionMap";
import { supabase } from "../api/supabaseClient";
import { 
  MessageSquare, Send, Loader2, MapPin, CheckCircle, X,
  AlertCircle, Clock, ChevronRight, Search, Calendar,
  Navigation2, ClipboardList, History, Plus
} from "lucide-react";



const ADMIN_ID = '9ca46364-b1a9-4dbf-9356-609d655c4495';

const statuts = {
  nouvelle: { label: 'Nouvelle', color: '#e67e22', bg: '#fef3e8' },
  devis_envoye: { label: 'Devis envoyé', color: '#2980b9', bg: '#e8f4fd' },
  en_cours: { label: 'En cours', color: '#8e44ad', bg: '#f5eafd' },
  terminee: { label: 'Terminée', color: '#27ae60', bg: '#e8f8f1' },
  annulee: { label: 'Annulée', color: '#e74c3c', bg: '#fdeaea' },
};

export function MesMissions() {
  const { currentUser } = useAuth();
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMission, setSelectedMission] = useState(null); // Pour le rapport
  const [viewMission, setViewMission] = useState(null); // Pour les détails
  const [report, setReport] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const loadMissions = async () => {
    try {
      const res = await interventionsAPI.getAll();
      const myMissions = res.data.interventions.filter(i => 
        i.technicien_id === currentUser.id && i.statut !== 'terminee'
      );
      setMissions(myMissions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadMissions(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel('tech-missions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'interventions' }, () => {
        loadMissions();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleFinish = async (e) => {
    e.preventDefault();
    try {
      await interventionsAPI.update(selectedMission.id, { 
        rapport_technicien: report,
        statut: 'terminee' 
      });
      window.showToast("Rapport envoyé et mission terminée !");
      setSelectedMission(null);
      setReport('');
      loadMissions();
    } catch (err) {
      window.showToast("Erreur lors de la mise à jour.", "error");
    }
  };

  const filteredMissions = missions.filter(m => 
    m.titre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.adresse?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Récupération de vos missions...</p>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Missions Actuelles</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Gérez vos interventions en cours sur le terrain.</p>
        </div>
        
        <div className="relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-primary-600 transition-colors" />
          <input 
            type="text" 
            placeholder="Rechercher une mission..." 
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-12 pr-6 py-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[24px] w-full md:w-64 outline-none focus:ring-4 focus:ring-primary-500/10 focus:border-primary-600 transition-all shadow-sm"
          />
        </div>
      </div>

      {filteredMissions.length === 0 ? (
        <div className="py-20 text-center flex flex-col items-center">
           <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
              <ClipboardList className="w-10 h-10 text-slate-200" />
           </div>
           <h3 className="text-xl font-bold text-slate-900 dark:text-white">Aucune mission pour le moment</h3>
           <p className="text-slate-500 mt-2">Reposez-vous ou vérifiez vos messages.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {filteredMissions.map(m => {
            const s = statuts[m.statut] || statuts.nouvelle;
            return (
              <div key={m.id} className="premium-card p-6 flex flex-col hover:scale-[1.02] transition-all cursor-pointer overflow-hidden relative">
                <div className="flex justify-between items-start mb-6">
                   <div className="px-3 py-1 bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg text-[10px] font-black uppercase tracking-widest border border-primary-100/50">
                      #{m.id.slice(0, 8)}
                   </div>
                   <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border`} style={{ color: s.color, backgroundColor: s.bg, borderColor: s.color + '20' }}>
                      {s.label}
                   </span>
                </div>

                <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-4 group-hover:text-primary-600 transition-colors">{m.titre}</h3>
                
                <div className="space-y-4 mb-8 text-slate-500 dark:text-slate-400">
                   <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 shrink-0 text-slate-300" />
                      <span className="text-sm font-medium leading-relaxed">{m.adresse}</span>
                   </div>
                   <div className="flex items-center gap-3">
                      <Calendar className="w-5 h-5 shrink-0 text-slate-300" />
                      <span className="text-sm font-bold">{new Date(m.created_at).toLocaleDateString()}</span>
                   </div>
                   {m.date_fin_prevue && (
                      <div className="flex items-center gap-3 text-red-500">
                         <Clock className="w-5 h-5 shrink-0" />
                         <span className="text-sm font-black uppercase tracking-tighter">Échéance : {new Date(m.date_fin_prevue).toLocaleDateString()}</span>
                      </div>
                   )}
                </div>

                <div className="pt-6 border-t border-slate-50 dark:border-slate-800 flex gap-4">
                   <button 
                     onClick={() => setViewMission(m)}
                     className="flex-1 py-4 bg-primary-50 dark:bg-primary-900/20 text-primary-600 dark:text-primary-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-all"
                   >
                      Détails & Itinéraire
                   </button>
                   <button 
                     onClick={() => setSelectedMission(m)}
                     className="flex-1 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:scale-[1.02] transition-all shadow-lg"
                   >
                      Clôturer
                   </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Détails & Itinéraire */}
      {viewMission && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[32px] shadow-2xl p-8 sm:p-10 relative">
               <button onClick={() => setViewMission(null)} className="absolute top-6 right-6 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full text-slate-500 transition-colors"><X className="w-5 h-5" /></button>
               
               <div className="mb-8">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-3 py-1 bg-primary-100 dark:bg-primary-900/40 text-primary-700 dark:text-primary-400 rounded-lg text-[10px] font-black uppercase tracking-widest">
                       Mots du client
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-4 leading-tight">{viewMission.titre}</h3>
                  <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                     {viewMission.description}
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                  <div className="space-y-6">
                     <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Informations Client</h4>
                        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 space-y-3">
                           <div className="font-bold text-slate-900 dark:text-white">{viewMission.client?.nom} {viewMission.client?.prenom}</div>
                           <div className="text-sm text-slate-500">{viewMission.client?.telephone}</div>
                           <div className="text-sm text-slate-500">{viewMission.client?.email}</div>
                        </div>
                     </div>
                     <div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Lieu de l'intervention</h4>
                        <div className="flex items-start gap-3 p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                           <MapPin className="w-5 h-5 shrink-0 text-primary-500 mt-0.5" />
                           <span className="text-sm font-medium leading-relaxed">{viewMission.adresse}</span>
                        </div>
                     </div>
                  </div>
                  
                  <div className="h-full min-h-[250px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 relative">
                     <InterventionMap lat={viewMission.latitude} lng={viewMission.longitude} address={viewMission.adresse} />
                  </div>
               </div>

               <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                  <a 
                    href={`https://www.google.com/maps/dir/?api=1&destination=${viewMission.latitude},${viewMission.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-2 py-4 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold shadow-lg shadow-primary-500/30 transition-all"
                  >
                     <Navigation2 className="w-5 h-5" /> Obtenir l'itinéraire
                  </a>
                  <button 
                    onClick={() => {
                       setViewMission(null);
                       setSelectedMission(viewMission);
                    }}
                    className="flex-1 py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold hover:scale-[1.02] transition-transform"
                  >
                     Rédiger le rapport
                  </button>
               </div>
            </div>
         </div>
      )}

      {/* Modal Rapport */}
      {selectedMission && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-[40px] shadow-2xl p-10 animate-in zoom-in-95 duration-300 relative overflow-hidden">
               <button onClick={() => setSelectedMission(null)} className="absolute top-8 right-8 p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400"><X className="w-6 h-6" /></button>
               <div className="mb-8">
                  <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-1">Rapport de fin de mission</h3>
                  <p className="text-slate-500 font-medium">{selectedMission.titre}</p>
               </div>
               
               <form onSubmit={handleFinish} className="space-y-6">
                  <div className="space-y-3">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Détails techniques du travail effectué *</label>
                     <textarea 
                       required
                       rows={6}
                       placeholder="Décrivez précisément les interventions réalisées..." 
                       value={report} 
                       onChange={e => setReport(e.target.value)} 
                       className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-800 rounded-[24px] font-bold outline-none focus:ring-4 focus:ring-primary-500/10 resize-none" 
                     />
                  </div>
                  <button type="submit" className="w-full py-5 bg-primary-600 text-white rounded-[24px] font-black text-sm uppercase tracking-widest shadow-xl shadow-primary-200">
                     Valider la fin de mission
                  </button>
               </form>
            </div>
         </div>
      )}
    </div>
  );
}

export function HistoriqueMissions() {
  const { currentUser } = useAuth();
  const [missions, setMissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMission, setViewMission] = useState(null);

  const loadData = () => {
    interventionsAPI.getAll().then(res => {
      setMissions(res.data.interventions.filter(i => 
        i.technicien_id === currentUser.id && i.statut === 'terminee'
      ));
      setLoading(false);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel('tech-history')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'interventions' }, () => {
        loadData();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 gap-4">
      <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
      <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Chargement de votre historique...</p>
    </div>
  );

  return (
    <div className="animate-in fade-in duration-500">
      <div className="mb-12">
        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Historique des Missions</h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Consultez vos interventions passées et vos rapports.</p>
      </div>

      <div className="space-y-6">
        {missions.map(m => (
          <div key={m.id} className="premium-card p-8 flex flex-col group hover:scale-[1.02] transition-all cursor-pointer justify-between gap-8 group">
             <div className="flex-1">
                <div className="flex items-center gap-4 mb-4">
                   <div className="w-12 h-12 bg-green-50 dark:bg-green-950 text-green-600 rounded-2xl flex items-center justify-center">
                      <CheckCircle className="w-6 h-6" />
                   </div>
                   <div>
                      <h4 className="text-xl font-black text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">{m.titre}</h4>
                      <p className="text-xs text-slate-400 font-bold">Complétée le {new Date(m.updated_at).toLocaleDateString()}</p>
                   </div>
                </div>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-6 rounded-[24px] text-sm text-slate-600 dark:text-slate-300 font-medium leading-relaxed border border-slate-100 dark:border-slate-800">
                   {m.rapport_technicien}
                </div>
             </div>
             <button 
               onClick={() => setViewMission(m)}
               className="px-6 py-4 bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-900 hover:text-white transition-all shrink-0"
             >
                Consulter Détails
             </button>
          </div>
        ))}
        {missions.length === 0 && (
           <div className="py-20 text-center flex flex-col items-center">
              <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                 <History className="w-10 h-10 text-slate-200" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Aucune archive</h3>
              <p className="text-slate-500 mt-2">Vos missions terminées apparaîtront ici.</p>
           </div>
        )}
      </div>

      {/* Modal Détails Archive */}
      {viewMission && (
         <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-slate-900/80 backdrop-blur-sm animate-in fade-in duration-300">
            <div className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-[32px] shadow-2xl p-8 sm:p-10 relative scrollbar-hide">
               <button onClick={() => setViewMission(null)} className="absolute top-6 right-6 p-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded-full text-slate-500 transition-colors"><X className="w-5 h-5" /></button>
               
               <div className="mb-8">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="px-3 py-1 bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 rounded-lg text-[10px] font-black uppercase tracking-widest">
                       Mission Archivée & Terminée
                    </span>
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mb-6 leading-tight">{viewMission.titre}</h3>
                  
                  <div className="space-y-6">
                    <div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Description du besoin client</h4>
                      <div className="p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                         {viewMission.description}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-[10px] font-black text-green-600 dark:text-green-400 uppercase tracking-widest mb-2">Votre rapport technique</h4>
                      <div className="p-5 bg-green-50/30 dark:bg-green-950/20 rounded-2xl border border-green-100/50 dark:border-green-900/30 text-green-800 dark:text-green-300 font-bold leading-relaxed">
                         {viewMission.rapport_technicien}
                      </div>
                    </div>
                  </div>
               </div>
               
               <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                  <div>
                     <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Informations Client</h4>
                     <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 space-y-3">
                        <div className="font-bold text-slate-900 dark:text-white">{viewMission.client?.nom} {viewMission.client?.prenom}</div>
                        <div className="text-sm text-slate-500">{viewMission.client?.telephone}</div>
                        <div className="text-sm text-slate-500">{viewMission.client?.email}</div>
                     </div>
                  </div>
                  <div>
                     <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Lieu de l'intervention</h4>
                     <div className="flex items-start gap-3 p-5 bg-slate-50 dark:bg-slate-800/50 rounded-2xl">
                        <MapPin className="w-5 h-5 shrink-0 text-primary-500 mt-0.5" />
                        <span className="text-sm font-medium leading-relaxed">{viewMission.adresse}</span>
                     </div>
                  </div>
               </div>

               <div className="flex gap-4 pt-6 border-t border-slate-100 dark:border-slate-800">
                  <button 
                    onClick={() => setViewMission(null)}
                    className="w-full py-4 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-xl font-bold hover:scale-[1.02] transition-transform text-xs uppercase tracking-widest"
                  >
                     Fermer les détails
                  </button>
               </div>
            </div>
         </div>
      )}
    </div>
  );
}

export function ChatAdmin() {
  const { currentUser } = useAuth();
  const [messages, setMessages] = useState([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);

  const loadMessages = async () => {
    try {
      const res = await messagesAPI.getDiscussion(ADMIN_ID);
      setMessages(res.data.messages || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadMessages(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel('chat-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'direct_messages' }, () => {
        loadMessages();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!newMsg.trim()) return;
    try {
      await messagesAPI.sendMessage({ receiver_id: ADMIN_ID, text: newMsg });
      setNewMsg('');
      loadMessages();
    } catch (err) {
      window.showToast("Erreur d'envoi", "error");
    }
  };

  if (loading) return (
     <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Connexion au centre administratif...</p>
     </div>
  );

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-160px)] flex flex-col animate-in fade-in duration-500">
      
      {/* Header Support */}
      <div className="mb-6 flex items-center justify-between px-4">
         <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-none">Centre de Support</h2>
            <p className="text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Ligne directe avec l'administration</p>
         </div>
         <div className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-950 text-green-600 rounded-full text-[10px] font-black uppercase tracking-widest">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div> Agent disponible
         </div>
      </div>

      <div className="flex-1 bg-white dark:bg-slate-900 rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col relative">
        
        {/* WhatsApp Background Pattern */}
        <div className="absolute inset-0 opacity-[0.06] bg-[#e5ddd5] dark:bg-slate-950 pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}></div>

        {/* Messages Area */}
        <div className="relative z-10 flex-1 overflow-y-auto p-8 space-y-4 scrollbar-hide">
          <div className="flex justify-center mb-8">
             <span className="px-4 py-1.5 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-xl text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest border border-white/20">Chat sécurisé</span>
          </div>

          {messages.map((m, idx) => {
            const isMe = m.sender_id === currentUser.id;
            return (
              <div key={m.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2 duration-300`}>
                <div className={`relative max-w-[80%] px-5 py-3.5 shadow-sm ${
                  isMe 
                    ? 'bg-primary-600 text-white rounded-[20px] rounded-tr-none' 
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-[20px] rounded-tl-none border border-white/10'
                }`}>
                  <p className="text-sm font-medium leading-relaxed">{m.text}</p>
                  <div className={`text-[9px] mt-1.5 font-bold uppercase opacity-60 flex justify-end`}>
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })}
          
          {messages.length === 0 && (
             <div className="h-full flex flex-col items-center justify-center text-center opacity-30 mt-20">
                <MessageSquare className="w-20 h-20 text-slate-300 mb-4" />
                <p className="text-slate-500 font-black uppercase tracking-widest text-[10px]">Démarrez la discussion avec l'admin.</p>
             </div>
          )}
        </div>

        {/* Input Area */}
        <div className="relative z-10 p-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-t border-slate-200 dark:border-slate-800">
          <form onSubmit={handleSend} className="flex items-center gap-4">
            <button type="button" className="p-4 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl hover:text-primary-600 transition-colors"><Plus className="w-6 h-6" /></button>
            <div className="flex-1 relative">
              <input 
                value={newMsg} 
                onChange={e => setNewMsg(e.target.value)} 
                placeholder="Tapez votre message ici..." 
                className="w-full pl-6 pr-16 py-4 bg-slate-100 dark:bg-slate-800 border-none rounded-[20px] font-bold outline-none focus:ring-4 focus:ring-primary-500/10 transition-all" 
              />
              <button 
                disabled={!newMsg.trim()}
                className={`absolute right-2 top-2 w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${newMsg.trim() ? 'bg-primary-600 text-white shadow-lg shadow-primary-200' : 'bg-slate-200 text-slate-400 opacity-50'}`}
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
