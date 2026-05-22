import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { interventionsAPI, servicesAPI, devisAPI, paymentsAPI, messagesAPI } from "../api";
import { supabase } from "../api/supabaseClient";
import { 
  Wrench, FileText, CheckCircle, Clock, MapPin, Navigation2,
  CreditCard, Send, Loader2, MessageSquare, AlertCircle,
  ChevronRight, X, ArrowRight, Wallet, Info, Plus
} from "lucide-react";

const ADMIN_ID = '9ca46364-b1a9-4dbf-9356-609d655c4495';


const statuts = {
  nouvelle: { label: 'Demande reçue', color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200' },
  devis_envoye: { label: 'Devis envoyé', color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200' },
  en_cours: { label: 'En cours', color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200' },
  terminee: { label: 'Terminée', color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200' },
  annulee: { label: 'Annulée', color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200' },
};

const paiementStatuts = {
  paye: { label: 'Payé', color: 'text-green-700', bg: 'bg-green-100' },
  partiel: { label: 'Acompte versé', color: 'text-orange-700', bg: 'bg-orange-100' },
  non_paye: { label: 'En attente', color: 'text-gray-700', bg: 'bg-gray-100' },
};

export function NouvelleDemande({ setActivePage }) {
  const { currentUser } = useAuth();
  const [form, setForm] = useState({ 
    serviceId: '', 
    description: '', 
    adresse: currentUser.adresse || '', 
    localisation: '', 
    latitude: null, 
    longitude: null 
  });
  const [loading, setLoading] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [servicesList, setServicesList] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  
  const [currentView, setCurrentView] = useState('catalogue'); // 'catalogue' or 'form'

  useEffect(() => {
    servicesAPI.getAll()
      .then(res => {
        const list = res.data.services || res.data || [];
        setServicesList(Array.isArray(list) ? list : []);
      })
      .catch(err => console.error(err))
      .finally(() => setLoadingServices(false));
  }, []);

  const handleSelectService = (service) => {
    setSelectedService(service);
    setForm({ ...form, serviceId: service.id });
    setCurrentView('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGetLocation = () => {
    if (!('geolocation' in navigator)) {
      window.showToast("La géolocalisation n'est pas supportée par votre navigateur.", "error");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          // Reverse geocoding via API publique
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`);
          const data = await res.json();
          const adresse = data.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
          setForm(f => ({ ...f, latitude, longitude, adresse }));
          window.showToast("Position détectée !");
        } catch {
          setForm(f => ({ ...f, latitude, longitude, adresse: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}` }));
        } finally {
          setGpsLoading(false);
        }
      },
      (err) => {
        setGpsLoading(false);
        window.showToast("Impossible d'accéder à votre position. Vérifiez les autorisations.", "error");
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.description || !form.adresse) {
      window.showToast("Veuillez remplir tous les champs obligatoires (*)", "error");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        titre: selectedService ? selectedService.nom : "Intervention",
        description: form.description,
        service_id: selectedService?.id,
        adresse: form.adresse,
        localisation: form.adresse,
        latitude: form.latitude,
        longitude: form.longitude,
      };
      await interventionsAPI.create(payload);
      setSubmitted(true);
      window.showToast("Votre demande a été envoyée avec succès !");
    } catch (err) {
      window.showToast("Erreur lors de la création de la demande.", "error");
    } finally {
      setLoading(false);
    }
  };

  if (submitted) return (
    <div className="flex flex-col items-center justify-center py-20 animate-slide-up">
      <div className="w-24 h-24 bg-green-50 dark:bg-green-950 rounded-full flex items-center justify-center mb-8 shadow-xl shadow-green-100 dark:shadow-none">
        <CheckCircle className="w-12 h-12 text-green-600" />
      </div>
      <h2 className="text-4xl font-black text-slate-900 dark:text-white mb-4 tracking-tight">C'est en route !</h2>
      <p className="text-slate-500 dark:text-slate-400 font-medium mb-10 max-w-md text-center text-lg leading-relaxed">
        Votre demande a bien été enregistrée. Un expert Faso Riel prendra contact avec vous très rapidement.
      </p>
      <button 
        onClick={() => setActivePage('mes-interventions')}
        className="btn-primary px-10"
      >
        Suivre ma demande
      </button>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto pb-20">
      {currentView === 'catalogue' ? (
        <div className="animate-in fade-in duration-700">
          <div className="mb-12">
            <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Comment pouvons-nous vous aider ?</h2>
            <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Sélectionnez le service qui correspond à votre besoin.</p>
          </div>

          {loadingServices ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
              <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Chargement du catalogue...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {servicesList.map(service => (
                <div 
                  key={service.id} 
                  className="premium-card overflow-hidden group hover:scale-[1.02] cursor-pointer"
                  onClick={() => handleSelectService(service)}
                >
                  <div className="h-56 relative overflow-hidden">
                    <img 
                      src={service.image_url || `https://api.dicebear.com/7.x/shapes/svg?seed=${service.nom}`} 
                      alt={service.nom} 
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-900/90 via-slate-900/20 to-transparent flex items-end p-8">
                      <h3 className="text-xl font-black text-white leading-tight">{service.nom}</h3>
                    </div>
                  </div>
                  <div className="p-8">
                    <p className="text-slate-500 dark:text-slate-400 text-sm line-clamp-2 mb-6 font-medium leading-relaxed">
                      {service.description}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-slate-50 dark:border-slate-800">
                       <div className="flex items-center gap-1 text-blue-600 font-black text-[10px] uppercase tracking-widest">
                         Découvrir <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                       </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="animate-slide-in-right space-y-12">
          {/* Form Header with Back Button */}
          <div className="flex items-center gap-6">
            <button 
              onClick={() => setCurrentView('catalogue')}
              className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
            >
              <ChevronRight className="w-6 h-6 rotate-180" />
            </button>
            <div>
              <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{selectedService?.nom}</h2>
              <p className="text-slate-500 dark:text-slate-400 font-medium">Finalisez votre demande d'intervention.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
            {/* Left: Form */}
            <div className="lg:col-span-2 space-y-8">
              <div className="premium-card p-8 sm:p-10 space-y-10">
                <form onSubmit={handleSubmit} className="space-y-8">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 flex items-center gap-2">
                      <Info className="w-3 h-3" /> Description de la panne / Besoin *
                    </label>
                    <textarea 
                      required
                      rows={6}
                      placeholder="Ex: Mon climatiseur fuit depuis ce matin et ne fait plus de froid..." 
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                      className="w-full px-6 py-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-blue-500/20 transition-all resize-none dark:text-white"
                    />
                  </div>

                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4 flex items-center gap-2">
                      <MapPin className="w-3 h-3" /> Lieu de l'intervention *
                    </label>
                    <div className="flex gap-3">
                      <input 
                        required
                        type="text" 
                        placeholder="Ex: Secteur 15, Rue 12.30, Ouagadougou" 
                        value={form.adresse}
                        onChange={e => setForm({ ...form, adresse: e.target.value })}
                        className="flex-1 px-6 py-5 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-blue-500/20 transition-all dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleGetLocation}
                        disabled={gpsLoading}
                        title="Détecter ma position automatiquement"
                        className={`shrink-0 w-16 h-16 rounded-2xl flex items-center justify-center transition-all shadow-sm border ${
                          form.latitude 
                            ? 'bg-green-50 border-green-200 text-green-600 hover:bg-green-100' 
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-600'
                        }`}
                      >
                        {gpsLoading 
                          ? <Loader2 className="w-5 h-5 animate-spin" />
                          : <Navigation2 className={`w-5 h-5 ${form.latitude ? 'fill-current' : ''}`} />
                        }
                      </button>
                    </div>
                    {form.latitude && (
                      <p className="text-[10px] font-bold text-green-600 ml-4 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> Position GPS enregistrée
                      </p>
                    )}
                  </div>

                  <div className="pt-6">
                    <button 
                      type="submit" 
                      disabled={loading}
                      className="btn-primary w-full py-5 flex items-center justify-center gap-4 text-sm"
                    >
                      {loading ? <Loader2 className="w-6 h-6 animate-spin" /> : <Send className="w-5 h-5" />} 
                      Envoyer ma demande d'expert
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {/* Right: Info / Summary */}
            <div className="space-y-6">
              <div className="premium-card p-8 bg-slate-900 text-white overflow-hidden relative group">
                <h4 className="text-lg font-black mb-4 relative z-10">Pourquoi Faso Riel ?</h4>
                <ul className="space-y-4 relative z-10">
                  {[
                    "Experts certifiés",
                    "Intervention rapide (< 4h)",
                    "Tarifs transparents",
                    "Suivi en temps réel"
                  ].map((text, i) => (
                    <li key={i} className="flex items-center gap-3 text-xs font-bold text-slate-300">
                      <CheckCircle className="w-4 h-4 text-blue-500" /> {text}
                    </li>
                  ))}
                </ul>
                <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-blue-600 rounded-full blur-[80px] opacity-20 group-hover:opacity-40 transition-opacity"></div>
              </div>

              <div className="premium-card p-8 border-amber-100 dark:border-amber-900/30">
                 <div className="flex items-center gap-4 text-amber-600 mb-4">
                    <Clock className="w-5 h-5" />
                    <span className="text-xs font-black uppercase tracking-widest">Disponibilité</span>
                 </div>
                 <p className="text-sm text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
                   Nos techniciens sont disponibles de 08h00 à 18h00 du Lundi au Samedi pour vos interventions à domicile ou en entreprise.
                 </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function MesInterventions() {
  const { currentUser } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInt, setSelectedInt] = useState(null);
  const [message, setMessage] = useState('');

  const loadData = async () => {
    try {
      const res = await interventionsAPI.getAll();
      setList(res.data.interventions.filter(i => i.client_id === currentUser.id));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel('client-interventions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'interventions' }, () => {
        loadData();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      const updatedHistory = [...(selectedInt.chat_history || []), { sender_id: currentUser.id, sender_role: 'client', text: message, created_at: new Date().toISOString() }];
      await interventionsAPI.update(selectedInt.id, { chat_history: updatedHistory });
      setMessage('');
      loadData();
      window.showToast("Message envoyé !");
    } catch (err) {
      window.showToast("Erreur d'envoi", "error");
    }
  };

  if (loading) return (
     <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Synchronisation...</p>
     </div>
  );

  return (
    <div className="animate-in fade-in duration-700 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Mes Interventions</h2>
          <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Suivez l'état de vos demandes en temps réel.</p>
        </div>
        <div className="premium-card p-4 flex items-center gap-4">
           <div className="w-10 h-10 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-xl flex items-center justify-center"><Clock className="w-5 h-5" /></div>
           <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Actives</p>
              <p className="text-sm font-black text-slate-900 dark:text-white">{list.filter(i => i.statut !== 'terminee').length}</p>
           </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className={`space-y-6 ${selectedInt ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
          {list.map(inv => {
            const s = statuts[inv.statut] || statuts.nouvelle;
            const isSelected = selectedInt?.id === inv.id;
            return (
              <div 
                key={inv.id} 
                className={`premium-card p-8 cursor-pointer transition-all ${isSelected ? 'ring-2 ring-blue-600 shadow-xl' : ''}`}
                onClick={() => setSelectedInt(inv)}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                   <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${s.bg} ${s.color}`}>
                         <Wrench className="w-6 h-6" />
                      </div>
                      <div>
                         <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{inv.titre}</h3>
                         <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">{new Date(inv.created_at).toLocaleDateString()}</p>
                      </div>
                   </div>
                   <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest border self-start sm:self-center ${s.bg} ${s.color} ${s.border}`}>
                      {s.label}
                   </span>
                </div>
                
                <p className="text-slate-500 dark:text-slate-400 text-sm font-medium leading-relaxed line-clamp-2 mb-6">
                   {inv.description}
                </p>

                <div className="flex flex-wrap items-center gap-6 pt-6 border-t border-slate-50 dark:border-slate-800">
                   <div className="flex items-center gap-2 text-xs font-black text-slate-400 uppercase tracking-widest">
                      <MapPin className="w-4 h-4" /> {inv.adresse}
                   </div>
                   {inv.technicien && (
                      <div className="flex items-center gap-2 text-xs font-black text-blue-600 uppercase tracking-widest">
                         <div className="w-6 h-6 rounded-full bg-blue-100 border border-blue-200"></div>
                         Expert : {inv.technicien.prenom}
                      </div>
                   )}
                </div>
              </div>
            );
          })}
          {list.length === 0 && (
             <div className="py-20 text-center flex flex-col items-center">
                <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                   <AlertCircle className="w-10 h-10 text-slate-200" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">Aucune intervention</h3>
                <p className="text-slate-500 mt-2">Dès que vous en créerez une, elle apparaîtra ici.</p>
             </div>
          )}
        </div>

        {selectedInt && (
          <div className="lg:col-span-5 h-[calc(100vh-160px)] sticky top-28 animate-slide-in-right">
            <div className="premium-card h-full flex flex-col overflow-hidden">
               <div className="p-8 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between shrink-0">
                  <div>
                    <h4 className="text-xl font-black text-slate-900 dark:text-white">Discussion</h4>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Intervention #{selectedInt.id.slice(0, 8)}</p>
                  </div>
                  <button onClick={() => setSelectedInt(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400"><X className="w-6 h-6" /></button>
               </div>

               <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-slate-50/30 dark:bg-slate-950/20">
                  {(selectedInt.chat_history || []).map((m, idx) => {
                     const isMe = m.sender_role === 'client';
                     return (
                       <div key={idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[85%] px-5 py-4 rounded-2xl text-sm font-medium shadow-sm ${
                            isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-tl-none'
                          }`}>
                             {m.text}
                          </div>
                       </div>
                     );
                  })}
                  {(selectedInt.chat_history || []).length === 0 && (
                     <div className="py-10 text-center opacity-30 grayscale">
                        <MessageSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-[10px] font-black uppercase tracking-widest">Aucun message</p>
                     </div>
                  )}
               </div>

               <div className="p-6 border-t border-slate-50 dark:border-slate-800 shrink-0">
                  <form onSubmit={handleSendMessage} className="relative">
                     <input 
                       type="text" 
                       placeholder="Écrivez ici..." 
                       value={message}
                       onChange={e => setMessage(e.target.value)}
                       className="w-full pl-6 pr-16 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-2xl font-bold outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-sm dark:text-white"
                     />
                     <button type="submit" className="absolute right-2 top-2 w-10 h-10 bg-slate-900 dark:bg-white text-white dark:text-slate-950 rounded-xl flex items-center justify-center shadow-lg hover:scale-105 transition-all">
                        <Send className="w-4 h-4" />
                     </button>
                  </form>
               </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function MesDevis() {
  const { currentUser } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, devis: null, phone: '', loading: false, url: '' });

  const loadDevis = () => {
    devisAPI.getAll().then(res => {
      setList(res.data.devis.filter(d => d.intervention?.client_id === currentUser.id));
      setLoading(false);
    });
  };

  useEffect(() => {
    loadDevis();
  }, []);

  const handleInitPayment = async (e) => {
    e.preventDefault();
    setPaymentModal(prev => ({ ...prev, loading: true }));
    try {
      const res = await paymentsAPI.initPayment({ 
        devis_id: paymentModal.devis.id, 
        telephone: paymentModal.phone 
      });
      if (res.data.success) {
        // En mode test/sandbox, on pourrait rediriger. 
        // Ici on affiche le lien pour le prototype.
        setPaymentModal(prev => ({ ...prev, loading: false, url: res.data.payment_url }));
        
        // Optionnel : on peut faire un window.location.href = res.data.payment_url;
      }
    } catch (err) {
      console.error(err);
      alert("Erreur lors de l'initialisation du paiement");
      setPaymentModal(prev => ({ ...prev, loading: false }));
    }
  };

  // Fonction pour simuler le callback de CinetPay (Pour vos tests locaux)
  const handleSimulateWebhook = async () => {
    try {
      await paymentsAPI.simulateWebhook({
        devis_id: paymentModal.devis.id,
        montant: paymentModal.devis.montant_total
      });
      window.showToast?.("Paiement validé avec succès !", "success");
      setPaymentModal({ isOpen: false, devis: null, phone: '', loading: false, url: '' });
      loadDevis();
    } catch (err) {
      console.error(err);
      alert("Erreur de simulation");
    }
  };

  if (loading) return (
     <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
        <p className="text-slate-400 font-black text-[10px] uppercase tracking-widest">Chargement...</p>
     </div>
  );

  return (
    <div className="animate-in fade-in duration-700 max-w-6xl mx-auto">
      <div className="mb-12">
        <h2 className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">Mes Devis & Factures</h2>
        <p className="text-slate-500 dark:text-slate-400 font-medium mt-1">Gérez vos paiements en toute simplicité.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {list.map(d => {
          const ps = paiementStatuts[d.statut_paiement] || paiementStatuts.non_paye;
          return (
            <div key={d.id} className="premium-card p-10 flex flex-col justify-between group">
              <div className="mb-10">
                 <div className="flex justify-between items-start mb-8">
                    <div className="w-14 h-14 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl flex items-center justify-center shadow-lg">
                       <FileText className="w-6 h-6" />
                    </div>
                    <span className={`px-4 py-2 rounded-full text-[10px] font-black uppercase tracking-widest ${ps.bg} ${ps.color}`}>
                       {ps.label}
                    </span>
                 </div>
                 <h4 className="text-lg font-black text-slate-900 dark:text-white mb-2 group-hover:text-blue-600 transition-colors">{d.intervention?.titre}</h4>
                 <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Réf : DEVIS-{d.id.slice(0, 6)}</p>
              </div>

              <div className="pt-8 border-t border-slate-50 dark:border-slate-800 space-y-6">
                 <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Montant total</p>
                    <p className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{d.montant_total.toLocaleString()} <span className="text-sm font-bold">FCFA</span></p>
                 </div>
                 
                 <button 
                   disabled={d.statut_paiement === 'paye'}
                   onClick={() => setPaymentModal({ isOpen: true, devis: d, phone: currentUser.telephone || '', loading: false, url: '' })}
                   className={`w-full flex items-center justify-center gap-2 text-xs font-bold py-3 rounded-xl transition-all ${
                     d.statut_paiement === 'paye' 
                       ? 'bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800 dark:text-slate-500' 
                       : 'bg-primary-600 text-white hover:bg-primary-700 shadow-lg shadow-primary-500/30'
                   }`}
                 >
                    <CreditCard className="w-4 h-4" /> {d.statut_paiement === 'paye' ? 'Déjà réglé' : 'Régler par Mobile Money'}
                 </button>
              </div>
            </div>
          );
        })}
        {list.length === 0 && (
           <div className="lg:col-span-3 py-20 text-center flex flex-col items-center opacity-40">
              <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                 <Wallet className="w-10 h-10 text-slate-200" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Aucun devis</h3>
              <p className="text-slate-500 mt-2">Vos factures apparaîtront ici.</p>
           </div>
        )}
      </div>

      {/* MODALE DE PAIEMENT CINETPAY */}
      {paymentModal.isOpen && paymentModal.devis && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-[2rem] w-full max-w-md shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800 animate-in zoom-in-95 duration-300">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-black text-slate-900 dark:text-white">Paiement Sécurisé</h3>
                <button onClick={() => setPaymentModal({ isOpen: false, devis: null, phone: '', loading: false, url: '' })} className="p-2 bg-slate-50 dark:bg-slate-800 rounded-full text-slate-400 hover:text-slate-600">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {!paymentModal.url ? (
                <>
                  <div className="bg-primary-50 dark:bg-primary-900/20 p-6 rounded-2xl mb-8 border border-primary-100 dark:border-primary-800/30">
                    <p className="text-[10px] font-black text-primary-600 uppercase tracking-widest mb-1">Montant à régler</p>
                    <p className="text-3xl font-black text-primary-700 dark:text-primary-400">
                      {paymentModal.devis.montant_total.toLocaleString()} <span className="text-sm">FCFA</span>
                    </p>
                  </div>

                  <form onSubmit={handleInitPayment} className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-2">Numéro Mobile Money</label>
                      <input 
                        type="tel" 
                        required
                        placeholder="Ex: 00 00 00 00"
                        value={paymentModal.phone}
                        onChange={e => setPaymentModal({...paymentModal, phone: e.target.value})}
                        className="w-full px-6 py-4 bg-slate-50 dark:bg-slate-800 border-none rounded-xl font-bold outline-none focus:ring-2 focus:ring-primary-500/20 transition-all dark:text-white"
                      />
                    </div>

                    <button 
                      type="submit" 
                      disabled={paymentModal.loading}
                      className="w-full py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 font-bold rounded-xl hover:scale-[1.02] transition-transform flex justify-center items-center gap-2"
                    >
                      {paymentModal.loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CreditCard className="w-5 h-5" /> Payer maintenant</>}
                    </button>
                  </form>
                </>
              ) : (
                <div className="text-center py-6 space-y-6">
                  <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-10 h-10 text-green-500" />
                  </div>
                  <h4 className="text-xl font-black">Transaction Initiée !</h4>
                  <p className="text-sm text-slate-500 leading-relaxed font-medium">
                    Vous allez être redirigé vers la passerelle CinetPay pour finaliser votre paiement sur votre mobile.
                  </p>
                  <div className="space-y-3 pt-4">
                    <a 
                      href={paymentModal.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full flex items-center justify-center py-4 bg-primary-600 text-white font-bold rounded-xl hover:bg-primary-700 transition-colors"
                    >
                      Ouvrir CinetPay
                    </a>
                    
                    {/* BOUTON SIMULATEUR POUR VOS TESTS */}
                    <button 
                      onClick={handleSimulateWebhook}
                      className="w-full flex items-center justify-center py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors text-xs"
                    >
                      [DEV] Simuler le succès du paiement
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SupportChat() {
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
      .channel('chat-admin-client')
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
      window.showToast?.("Erreur d'envoi", "error");
    }
  };

  if (loading) return (
     <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 className="w-10 h-10 text-primary-600 animate-spin" />
        <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">Connexion au service client...</p>
     </div>
  );

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-160px)] flex flex-col animate-in fade-in duration-500">
      
      {/* Header Support */}
      <div className="mb-6 flex items-center justify-between px-4">
         <div>
            <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight leading-none">Messagerie Support</h2>
            <p className="text-slate-500 dark:text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">Ligne directe avec l'assistance Fasoriel</p>
         </div>
         <div className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-950 text-green-600 rounded-full text-[10px] font-black uppercase tracking-widest">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div> Support en ligne
         </div>
      </div>

      <div className="flex-1 bg-white dark:bg-slate-900 rounded-[32px] overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col relative">
        
        {/* WhatsApp Background Pattern */}
        <div className="absolute inset-0 opacity-[0.06] bg-[#e5ddd5] dark:bg-slate-950 pointer-events-none" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}></div>

        {/* Messages Area */}
        <div className="relative z-10 flex-1 overflow-y-auto p-8 space-y-4 scrollbar-hide">
          <div className="flex justify-center mb-8">
             <span className="px-4 py-1.5 bg-white/50 dark:bg-slate-800/50 backdrop-blur-sm rounded-xl text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest border border-white/20">Aujourd'hui</span>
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
                <p className="text-slate-500 font-black uppercase tracking-widest text-[10px]">Démarrez la discussion pour toute question ou réclamation.</p>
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
