// ============================================================
// constants.dart — Configuration globale de l'application
// ============================================================

class AppConstants {
  // URL de l'API backend Express. Adapter selon l'environnement.
  // Pour émulateur Android : 10.0.2.2 pointe vers localhost de la machine hôte
  // Pour iOS Simulator : localhost fonctionne directement
  // Pour appareil physique : utiliser l'IP locale de la machine (ex: 192.168.1.xx)
  static const String baseUrl = 'http://192.168.11.113:5000/api';

  // Clés de stockage sécurisé
  static const String tokenKey = 'fasoriel_token';
  static const String userKey = 'fasoriel_user';

  // Rôles utilisateurs
  static const String roleClient = 'client';
  static const String roleTechnicien = 'technicien';
  static const String roleAdmin = 'admin';

  // Statuts d'intervention
  static const Map<String, String> statutIntervention = {
    'nouvelle': 'Nouvelle',
    'devis_envoye': 'Devis envoyé',
    'en_attente': 'En attente',
    'assignee': 'Assignée',
    'en_cours': 'En cours',
    'terminee': 'Terminée',
    'annulee': 'Annulée',
  };

  /// Ordre d'affichage des statuts (du plus urgent au plus avancé)
  static const List<String> statutInterventionOrder = [
    'nouvelle',
    'devis_envoye',
    'en_attente',
    'assignee',
    'en_cours',
    'terminee',
    'annulee',
  ];

  static int statutInterventionIndex(String statut) {
    final index = statutInterventionOrder.indexOf(statut);
    return index >= 0 ? index : statutInterventionOrder.length;
  }

  // Statuts de devis
  static const Map<String, String> statutDevis = {
    'non_paye': 'À régler',
    'partiel': 'Partiel',
    'paye': 'Réglé',
  };

  // Statuts de paiement
  static const Map<String, String> statutPaiement = {
    'non_paye': 'À régler',
    'partiel': 'Partiel',
    'paye': 'Payé',
    'rembourse': 'Remboursé',
    'annule': 'Annulé',
  };

  // Méthodes de paiement
  static const Map<String, String> methodePaiement = {
    'mobile_money': 'Mobile Money',
    'virement': 'Virement bancaire',
    'especes': 'Espèces',
    'carte': 'Carte bancaire',
  };

  // Priorités
  static const Map<String, String> prioriteIntervention = {
    'normal': 'Normal',
    'urgent': 'Urgent',
    'critique': 'Critique',
  };

  // Pagination
  static const int itemsPerPage = 20;

  // Délais
  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration receiveTimeout = Duration(seconds: 30);
}
