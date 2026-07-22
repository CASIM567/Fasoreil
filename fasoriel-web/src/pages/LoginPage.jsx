import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { usersAPI } from "../api/index";
import { 
  CheckCircle2, Loader2, ChevronRight, X, Cpu, 
  Zap, Globe, ShieldCheck, Mail, Phone, MapPin, 
  ArrowRight, Users, AlertCircle, Wifi, Network, Video, Wrench
} from "lucide-react";

export default function LoginPage() {
  const { login, loginWithGoogle, register, error } = useAuth();
  
  // Modal state
  const [showLoginModal, setShowLoginModal] = useState(false);
  
  // Auth states
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!showLoginModal) return;

    // Callback pour gérer la réponse de connexion Google
    const handleCredentialResponse = async (response) => {
      setLoading(true);
      try {
        const ok = await loginWithGoogle(response.credential);
        if (ok) {
          setShowLoginModal(false);
        }
      } catch (err) {
        console.error("Erreur Google Sign-In:", err);
      } finally {
        setLoading(false);
      }
    };

    const initializeGoogleSignIn = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID || "813384823713-5h63t48tkuokfh93914ca3c9sb4f6vph.apps.googleusercontent.com",
          callback: handleCredentialResponse,
        });

        const btnDiv = document.getElementById("google-button-div");
        if (btnDiv) {
          window.google.accounts.id.renderButton(btnDiv, {
            theme: "outline",
            size: "large",
            width: btnDiv.offsetWidth || 340,
            text: "signin_with",
            locale: "fr"
          });
        }
      }
    };

    // Charger le script client de Google s'il n'est pas encore présent
    if (!document.getElementById("google-gsi-client")) {
      const script = document.createElement("script");
      script.id = "google-gsi-client";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = initializeGoogleSignIn;
      document.body.appendChild(script);
    } else {
      // Attendre un court instant pour que le DOM se mette à jour et le conteneur soit présent
      const timer = setTimeout(initializeGoogleSignIn, 100);
      return () => clearTimeout(timer);
    }
  }, [showLoginModal, loginWithGoogle]);

  // Dynamic Contact Info
  const [contactInfo, setContactInfo] = useState({
    contact_phone: '+226 00 00 00 00',
    contact_email: 'contact@fasoriel.com',
    contact_address: 'Ouagadougou, Burkina Faso'
  });

  // Scroll logic for navbar
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    
    // Fetch public company settings
    const fetchSettings = async () => {
      try {
        const res = await usersAPI.getPublicCompanySettings();
        if (res.data?.settings) {
          setContactInfo({
            contact_phone: res.data.settings.contact_phone || '+226 00 00 00 00',
            contact_email: res.data.settings.contact_email || 'contact@fasoriel.com',
            contact_address: res.data.settings.contact_address || 'Ouagadougou, Burkina Faso'
          });
        }
      } catch (err) {
        console.error("Impossible de charger les contacts:", err);
      }
    };
    fetchSettings();

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await register({ email, password, nom, prenom, telephone });
      }
    } catch (err) {
      // Error is handled by AuthContext and passed down via 'error' prop
    } finally {
      setLoading(false);
    }
  };

  const scrollToSection = (id) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans scroll-smooth text-slate-900">
      
      {/* HEADER / NAVIGATION */}
      <header className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${scrolled ? 'bg-white/90 backdrop-blur-md shadow-sm py-4' : 'bg-transparent py-6'}`}>
        <div className="max-w-7xl mx-auto px-6 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => scrollToSection('accueil')}>
            <div className="w-3 h-3 bg-primary-600 rounded-full animate-pulse"></div>
            <span className="text-2xl font-extrabold tracking-tight text-slate-900">FASO RIEL</span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8 font-bold text-sm text-slate-600">
            <button onClick={() => scrollToSection('accueil')} className="hover:text-primary-600 transition-colors">Accueil</button>
            <button onClick={() => scrollToSection('presentation')} className="hover:text-primary-600 transition-colors">Présentation</button>
            <button onClick={() => scrollToSection('services')} className="hover:text-primary-600 transition-colors">Domaines d'interventions</button>
            <button onClick={() => scrollToSection('contact')} className="hover:text-primary-600 transition-colors">Contact</button>
          </nav>

          {/* Connect Button */}
          <button 
            onClick={() => setShowLoginModal(true)}
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2.5 rounded-full font-bold text-sm transition-all shadow-lg shadow-primary-500/30 hover:shadow-xl hover:shadow-primary-500/40 hover:-translate-y-0.5 flex items-center gap-2"
          >
            Se connecter <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main>
        {/* HERO SECTION */}
        <section id="accueil" className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary-100 rounded-full blur-[100px] opacity-50 pointer-events-none"></div>
          
          <div className="max-w-7xl mx-auto px-6 relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-8 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary-50 text-primary-700 font-bold text-xs uppercase tracking-widest border border-primary-100">
                <span className="w-2 h-2 rounded-full bg-primary-600 animate-pulse"></span>
                Expertise technologique
              </div>
              <h1 className="text-5xl lg:text-7xl font-black leading-[1.1] tracking-tight">
                L'innovation au service de <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-indigo-600">votre performance.</span>
              </h1>
              <p className="text-lg text-slate-500 font-medium max-w-xl mx-auto lg:mx-0 leading-relaxed">
                FASO RIEL vous accompagne dans la conception, le déploiement et la maintenance de vos infrastructures informatiques, réseaux et énergétiques.
              </p>
              <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
                <button onClick={() => setShowLoginModal(true)} className="w-full sm:w-auto px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-xl hover:shadow-2xl">
                  Accéder à mon espace
                </button>
                <button onClick={() => scrollToSection('services')} className="w-full sm:w-auto px-8 py-4 bg-white text-slate-900 rounded-2xl font-bold border border-slate-200 hover:border-slate-300 transition-all">
                  Découvrir nos services
                </button>
              </div>
            </div>
            <div className="relative hidden lg:block">
              <div className="absolute inset-0 bg-gradient-to-tr from-primary-600 to-indigo-600 rounded-[40px] transform rotate-3 scale-105 opacity-20 blur-xl"></div>
              <img src="/auth_bg.png" alt="Hero Faso Riel" className="relative z-10 rounded-[40px] shadow-2xl object-cover w-full h-[600px] bg-slate-200" onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop'; }} />
              
              {/* Floating Badge */}
              <div className="absolute -bottom-6 -left-6 bg-white p-6 rounded-3xl shadow-xl z-20 flex items-center gap-4 border border-slate-50 animate-bounce-slow">
                 <div className="w-12 h-12 bg-green-100 text-green-600 rounded-2xl flex items-center justify-center"><CheckCircle2 className="w-6 h-6" /></div>
                 <div>
                    <div className="font-black text-slate-900 text-xl">100%</div>
                    <div className="text-xs font-bold text-slate-400 uppercase tracking-widest">Fiabilité garantie</div>
                 </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRESENTATION SECTION */}
        <section id="presentation" className="py-24 bg-white">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
              <div className="order-2 lg:order-1 relative">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-4 pt-8">
                    <img src="https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&q=80&w=600" alt="Tech 1" className="rounded-3xl shadow-lg object-cover h-64 w-full" />
                    <img src="https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&q=80&w=600" alt="Tech 2" className="rounded-3xl shadow-lg object-cover h-48 w-full" />
                  </div>
                  <div className="space-y-4">
                    <img src="https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&q=80&w=600" alt="Tech 3" className="rounded-3xl shadow-lg object-cover h-48 w-full" />
                    <img src="https://images.unsplash.com/photo-1573164713988-8665fc963095?auto=format&fit=crop&q=80&w=600" alt="Tech 4" className="rounded-3xl shadow-lg object-cover h-64 w-full" />
                  </div>
                </div>
              </div>
              <div className="order-1 lg:order-2 space-y-8">
                <div>
                  <h2 className="text-primary-600 font-black text-sm uppercase tracking-[0.2em] mb-3">Présentation</h2>
                  <h3 className="text-4xl md:text-5xl font-black text-slate-900 leading-tight">Qui sommes-nous ?</h3>
                </div>
                <div className="space-y-6 text-lg text-slate-600 font-medium leading-relaxed">
                  <p>
                    Créé par des experts passionnés, <strong>FASO RIEL</strong> est une structure d'ingénierie qui a pour première ambition de fournir des solutions matérielles répondant aux normes internationales les plus exigeantes.
                  </p>
                  <p>
                    Notre mission est d'accompagner la transformation numérique des entreprises au Burkina Faso et dans la sous-région, en proposant des services professionnels dans les domaines de l'informatique, des réseaux de télécommunications, et de la vidéosurveillance.
                  </p>
                </div>
                <ul className="space-y-4 pt-4">
                  {['Expertise reconnue', 'Intervention rapide et efficace', 'Solutions sur mesure et évolutives'].map((item, i) => (
                    <li key={i} className="flex items-center gap-4 text-slate-800 font-bold">
                      <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600"><CheckCircle2 className="w-4 h-4" /></div>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* SERVICES SECTION */}
        <section id="services" className="py-24 bg-slate-900 text-white">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
              <h2 className="text-primary-400 font-black text-sm uppercase tracking-[0.2em]">Nos Expertises</h2>
              <h3 className="text-4xl md:text-5xl font-black leading-tight">Domaines d'interventions</h3>
              <p className="text-slate-400 text-lg">Découvrez l'ensemble de nos compétences métiers pour répondre à vos besoins technologiques.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {[
                { icon: <Video />, title: "Caméras de surveillance", desc: "Mise en place de systèmes CCTV intérieur et extérieur pour votre sécurité." },
                { icon: <Wifi />, title: "Installation réseau Wi-Fi", desc: "Déploiement de réseaux sans fil performants et sécurisés." },
                { icon: <Network />, title: "Câblage réseau structuré", desc: "Installation de câbles RJ45, baies de brassage et infrastructures." },
                { icon: <Wrench />, title: "Maintenance informatique", desc: "Dépannage et entretien régulier de tous vos équipements informatiques." }
              ].map((service, i) => (
                <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-3xl p-8 hover:bg-slate-800 hover:-translate-y-2 transition-all duration-300 group">
                  <div className="w-14 h-14 bg-primary-600/20 text-primary-400 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-primary-600 group-hover:text-white transition-all">
                    {service.icon}
                  </div>
                  <h4 className="text-xl font-black mb-3">{service.title}</h4>
                  <p className="text-slate-400 leading-relaxed font-medium text-sm">{service.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CONTACT SECTION */}
        <section id="contact" className="py-24 bg-slate-50">
          <div className="max-w-7xl mx-auto px-6">
            <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 overflow-hidden">
              <div className="grid grid-cols-1 lg:grid-cols-2">
                <div className="p-12 lg:p-20 bg-primary-900 text-white relative overflow-hidden">
                   <div className="absolute top-0 right-0 w-64 h-64 bg-primary-600 rounded-full blur-[80px] opacity-50"></div>
                   <div className="relative z-10 space-y-8">
                      <h3 className="text-4xl font-black">Besoin d'une intervention ?</h3>
                      <p className="text-primary-200 text-lg">Notre équipe est à votre disposition pour toute demande de devis ou d'assistance technique.</p>
                      
                      <div className="space-y-6 pt-8">
                        <div className="flex items-center gap-6">
                          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center"><Phone className="w-6 h-6 text-primary-300" /></div>
                          <div><div className="text-xs font-bold text-primary-300 uppercase tracking-widest mb-1">Téléphone</div><div className="text-xl font-bold">{contactInfo.contact_phone}</div></div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center"><Mail className="w-6 h-6 text-primary-300" /></div>
                          <div><div className="text-xs font-bold text-primary-300 uppercase tracking-widest mb-1">Email</div><div className="text-xl font-bold">{contactInfo.contact_email}</div></div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center"><MapPin className="w-6 h-6 text-primary-300" /></div>
                          <div><div className="text-xs font-bold text-primary-300 uppercase tracking-widest mb-1">Adresse</div><div className="text-xl font-bold">{contactInfo.contact_address}</div></div>
                        </div>
                      </div>
                   </div>
                </div>
                <div className="p-12 lg:p-20 flex flex-col justify-center items-center text-center">
                  <div className="w-20 h-20 bg-primary-50 rounded-full flex items-center justify-center mb-6"><Users className="w-10 h-10 text-primary-600" /></div>
                  <h4 className="text-2xl font-black text-slate-900 mb-4">Connectez-vous pour demander un service</h4>
                  <p className="text-slate-500 font-medium mb-8">Pour garantir un suivi personnalisé de vos demandes et interventions, veuillez accéder à votre espace client.</p>
                  <button onClick={() => setShowLoginModal(true)} className="px-10 py-4 bg-primary-600 text-white rounded-full font-black uppercase tracking-widest shadow-xl shadow-primary-500/30 hover:scale-105 transition-all">
                    Se connecter maintenant
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-slate-950 text-slate-400 py-12 text-center text-sm">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="font-black text-white text-xl tracking-tight">FASO RIEL</div>
          <p>© {new Date().getFullYear()} FASO RIEL - Tous droits réservés.</p>
        </div>
      </footer>


      {/* MODALE DE CONNEXION (Style Fiverr) */}
      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 lg:p-8 animate-in fade-in duration-300">
          {/* Dark Overlay */}
          <div 
            className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm cursor-pointer"
            onClick={() => setShowLoginModal(false)}
          ></div>

          {/* Modal Container */}
          <div className="relative bg-white w-full max-w-5xl rounded-[32px] shadow-2xl flex flex-col md:flex-row overflow-hidden animate-in zoom-in-95 duration-500 max-h-[90vh] overflow-y-auto scrollbar-hide">
            
            {/* Close Button */}
            <button 
              onClick={() => setShowLoginModal(false)}
              className="absolute top-6 right-6 z-50 w-10 h-10 bg-white/20 hover:bg-white/30 text-white md:bg-slate-100 md:hover:bg-slate-200 md:text-slate-600 rounded-full flex items-center justify-center transition-colors backdrop-blur-md"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Side - Image & Value Prop (Hidden on small screens) */}
            <div className="hidden md:flex md:w-5/12 lg:w-1/2 relative bg-primary-900 p-12 lg:p-16 text-white flex-col justify-center min-h-[600px]">
              <img 
                src="/auth_bg.png" 
                alt="Faso Riel Expert" 
                className="absolute inset-0 w-full h-full object-cover opacity-20 mix-blend-overlay"
                onError={(e) => { e.target.src = 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1000'; }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary-900 via-primary-900/50 to-transparent"></div>
              
              <div className="relative z-10 mt-auto pt-12">
                <h2 className="text-4xl lg:text-5xl font-black leading-tight mb-8">
                  {isLogin ? "Le succès commence ici." : "Rejoignez le réseau des experts."}
                </h2>
                <div className="space-y-6 text-lg font-medium text-primary-100">
                  <div className="flex items-center gap-4">
                    <CheckCircle2 className="w-6 h-6 text-green-400 shrink-0" />
                    <p>Des interventions de haute qualité.</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <CheckCircle2 className="w-6 h-6 text-green-400 shrink-0" />
                    <p>Un suivi en temps réel de vos demandes.</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <CheckCircle2 className="w-6 h-6 text-green-400 shrink-0" />
                    <p>Accès direct à des professionnels qualifiés.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Side - Form */}
            <div className="w-full md:w-7/12 lg:w-1/2 p-8 sm:p-12 lg:p-16 bg-white flex flex-col justify-center">
              <div className="w-full max-w-sm mx-auto">
                <div className="mb-10 text-center md:text-left">
                  <h2 className="text-3xl font-black text-slate-900 mb-3">
                    {isLogin ? "Se connecter" : "Créer un nouveau compte"}
                  </h2>
                  <p className="text-slate-500 font-medium">
                    {isLogin ? "Vous n'avez pas de compte ?" : "Vous avez déjà un compte ?"}
                    <button 
                      onClick={() => setIsLogin(!isLogin)}
                      className="text-primary-600 font-bold ml-2 hover:underline"
                    >
                      {isLogin ? "S'inscrire" : "Se connecter"}
                    </button>
                  </p>
                </div>

                {/* Social Logins */}
                <div className="space-y-3 mb-8">
                  <div className="w-full flex justify-center min-h-[46px]">
                    <div id="google-button-div" className="w-full"></div>
                  </div>
                  <button type="button" className="w-full flex items-center justify-center gap-3 py-3.5 px-4 border-2 border-slate-100 rounded-2xl hover:bg-slate-50 hover:border-slate-200 transition-all font-bold text-slate-700 bg-white">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.04 2.34-.86 3.91-.76 2.05.15 3.45 1.09 4.35 2.65-3.73 2.15-3.05 7.23.63 8.65-.89 2.33-2.05 4.31-3.97 5.63zm-3.7-17.15c.67-1.16 1.14-2.58.98-4.13-1.4.15-2.92.99-3.83 2.08-.75.88-1.32 2.22-1.12 3.65 1.54.12 2.98-.75 3.97-1.6z"/>
                    </svg>
                    Continuer avec Apple
                  </button>
                </div>

                <div className="flex items-center gap-4 mb-8">
                  <div className="flex-1 h-px bg-slate-100"></div>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Ou par e-mail</p>
                  <div className="flex-1 h-px bg-slate-100"></div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {!isLogin && (
                    <>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-widest">Nom</label>
                          <input type="text" value={nom} onChange={e => setNom(e.target.value)} required className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-0 transition-colors bg-slate-50/50 outline-none font-bold" placeholder="Doe" />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-xs font-bold text-slate-700 uppercase tracking-widest">Prénom</label>
                          <input type="text" value={prenom} onChange={e => setPrenom(e.target.value)} required className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-0 transition-colors bg-slate-50/50 outline-none font-bold" placeholder="John" />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 uppercase tracking-widest">Téléphone</label>
                        <input type="tel" value={telephone} onChange={e => setTelephone(e.target.value)} required className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-0 transition-colors bg-slate-50/50 outline-none font-bold" placeholder="+226 00 00 00 00" />
                      </div>
                    </>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-widest">Adresse Email</label>
                    <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="votre@email.com" className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-0 transition-colors bg-slate-50/50 outline-none font-bold" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-widest">Mot de passe</label>
                      {isLogin && (
                        <a href="#" className="text-xs font-bold text-primary-600 hover:text-primary-700 hover:underline">Oublié ?</a>
                      )}
                    </div>
                    <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" className="w-full px-5 py-4 rounded-2xl border-2 border-slate-100 focus:border-primary-500 focus:ring-0 transition-colors bg-slate-50/50 outline-none font-bold" />
                  </div>

                  {error && (
                    <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm flex items-center gap-3 font-medium">
                      <AlertCircle className="w-5 h-5 shrink-0" />
                      <p>{error}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-4 px-4 bg-primary-600 hover:bg-primary-700 text-white font-black rounded-2xl transition-all hover:-translate-y-0.5 hover:shadow-lg shadow-primary-500/30 disabled:opacity-70 disabled:cursor-not-allowed disabled:transform-none mt-2"
                  >
                    {loading ? (
                      <><Loader2 className="w-5 h-5 animate-spin" /> Traitement...</>
                    ) : (
                      <>{isLogin ? "Se connecter" : "Créer mon compte"} <ChevronRight className="w-5 h-5" /></>
                    )}
                  </button>
                </form>

                <p className="mt-8 text-center text-xs text-slate-400 font-medium leading-relaxed">
                  En continuant, vous acceptez nos <a href="#" className="text-primary-600 hover:underline">Conditions d'utilisation</a> et notre <a href="#" className="text-primary-600 hover:underline">Politique de confidentialité</a>.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
