export const users = [
  { id: 1, role: 'admin', name: 'Ouedraogo Noufou', email: 'admin@fasoriel.com', password: 'admin123', phone: '+226 57 74 49 99' },
  { id: 2, role: 'technicien', name: 'Kaboré Seydou', email: 'tech1@fasoriel.com', password: 'tech123', phone: '+226 70 11 22 33', specialite: 'Caméras & CCTV' },
  { id: 3, role: 'technicien', name: 'Sawadogo Issouf', email: 'tech2@fasoriel.com', password: 'tech123', phone: '+226 76 44 55 66', specialite: 'Réseaux Wi-Fi' },
  { id: 4, role: 'client', name: 'Traoré Aminata', email: 'client1@fasoriel.com', password: 'client123', phone: '+226 65 33 44 55', adresse: 'Ouagadougou, Pissy' },
  { id: 5, role: 'client', name: 'Compaoré Michel', email: 'client2@fasoriel.com', password: 'client123', phone: '+226 78 22 11 00', adresse: 'Saaba, Burkina Faso' },
];

export const services = [
  { id: 1, nom: 'Installation caméras de surveillance', prix_base: 75000, duree: '1-2 jours', icone: '📷' },
  { id: 2, nom: 'Installation réseau Wi-Fi', prix_base: 50000, duree: '1 jour', icone: '📡' },
  { id: 3, nom: 'Maintenance informatique', prix_base: 25000, duree: '2-4 heures', icone: '🖥️' },
  { id: 4, nom: 'Câblage réseau structuré', prix_base: 60000, duree: '1-3 jours', icone: '🔌' },
  { id: 5, nom: 'Assistance et dépannage', prix_base: 15000, duree: '1-3 heures', icone: '🔧' },
];

export const interventions = [
  {
    id: 'INT-001', clientId: 4, technicienId: 2, serviceId: 1,
    titre: 'Installation 4 caméras - Boutique Pissy',
    description: 'Installer 4 caméras de surveillance intérieur/extérieur avec enregistreur DVR',
    statut: 'terminee', priorite: 'haute',
    dateCreation: '2025-06-01', dateIntervention: '2025-06-05',
    montantDevis: 120000, montantPaye: 120000, paiementStatut: 'paye',
    adresse: 'Ouagadougou, Pissy', notes: 'Client satisfait, installation réussie'
  },
  {
    id: 'INT-002', clientId: 5, technicienId: 3, serviceId: 2,
    titre: 'Réseau Wi-Fi - Bureau Saaba',
    description: 'Déployer un réseau Wi-Fi couvrant 3 bureaux et une salle de réunion',
    statut: 'en_cours', priorite: 'normale',
    dateCreation: '2025-06-10', dateIntervention: '2025-06-15',
    montantDevis: 85000, montantPaye: 42500, paiementStatut: 'partiel',
    adresse: 'Saaba, Burkina Faso', notes: 'Acompte reçu, intervention planifiée'
  },
  {
    id: 'INT-003', clientId: 4, technicienId: null, serviceId: 3,
    titre: 'Maintenance PC - Domicile',
    description: 'Nettoyage et optimisation de 2 ordinateurs, mise à jour logiciels',
    statut: 'devis_envoye', priorite: 'basse',
    dateCreation: '2025-06-12', dateIntervention: null,
    montantDevis: 35000, montantPaye: 0, paiementStatut: 'non_paye',
    adresse: 'Ouagadougou, Pissy', notes: 'En attente de validation du devis'
  },
  {
    id: 'INT-004', clientId: 5, technicienId: null, serviceId: 1,
    titre: 'Caméras - Entrepôt',
    description: 'Sécurisation d\'un entrepôt avec 8 caméras HD et système d\'alarme',
    statut: 'nouvelle', priorite: 'haute',
    dateCreation: '2025-06-14', dateIntervention: null,
    montantDevis: null, montantPaye: 0, paiementStatut: 'non_paye',
    adresse: 'Saaba, Zone industrielle', notes: ''
  },
];
