// ============================================================
// models.dart — Tous les modèles de données de l'application
// ============================================================

class UserModel {
  final String id;
  final String email;
  final String nom;
  final String? prenom;
  final String role;
  final String? telephone;
  final String? adresse;
  final String? specialite;
  final String? avatarUrl;
  final bool actif;
  final DateTime? createdAt;

  UserModel({
    required this.id,
    required this.email,
    required this.nom,
    this.prenom,
    required this.role,
    this.telephone,
    this.adresse,
    this.specialite,
    this.avatarUrl,
    this.actif = true,
    this.createdAt,
  });

  String get fullName => prenom != null ? '$prenom $nom' : nom;
  String get initials {
    final parts = fullName.split(' ');
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    return fullName.isNotEmpty ? fullName[0].toUpperCase() : '?';
  }

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['id'] ?? '',
        email: json['email'] ?? '',
        nom: json['nom'] ?? '',
        prenom: json['prenom'],
        role: json['role'] ?? 'client',
        telephone: json['telephone'],
        adresse: json['adresse'],
        specialite: json['specialite'],
        avatarUrl: json['avatar_url'],
        actif: json['actif'] ?? true,
        createdAt: json['created_at'] != null
            ? DateTime.tryParse(json['created_at'])
            : null,
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'email': email,
        'nom': nom,
        'prenom': prenom,
        'role': role,
        'telephone': telephone,
        'adresse': adresse,
        'specialite': specialite,
        'avatar_url': avatarUrl,
        'actif': actif,
      };
}

// ----------------------------------------------------------------

class InterventionModel {
  final String id;
  final String titre;
  final String? description;
  final String? serviceId;
  final String statut;
  final String priorite;
  final String? adresse;
  final String? latitude;
  final String? longitude;
  final String clientId;
  final String? technicienId;
  final String? rapportTechnique;
  final DateTime? dateIntervention;
  final DateTime? dateCloture;
  final DateTime? dateFinPrevue;
  final DateTime createdAt;
  final UserModel? client;
  final UserModel? technicien;

  InterventionModel({
    required this.id,
    required this.titre,
    this.description,
    this.serviceId,
    required this.statut,
    required this.priorite,
    this.adresse,
    this.latitude,
    this.longitude,
    required this.clientId,
    this.technicienId,
    this.rapportTechnique,
    this.dateIntervention,
    this.dateCloture,
    this.dateFinPrevue,
    required this.createdAt,
    this.client,
    this.technicien,
  });

  factory InterventionModel.fromJson(Map<String, dynamic> json) => InterventionModel(
        id: json['id'] ?? '',
        titre: json['titre'] ?? '',
        description: json['description'],
        serviceId: json['service_id'],
        statut: json['statut'] ?? 'nouvelle',
        priorite: json['priorite'] ?? 'normal',
        adresse: json['adresse'],
        latitude: json['latitude']?.toString(),
        longitude: json['longitude']?.toString(),
        clientId: json['client_id'] ?? '',
        technicienId: json['technicien_id'],
        rapportTechnique: json['rapport_technique'],
        dateIntervention: json['date_intervention'] != null
            ? DateTime.tryParse(json['date_intervention'])
            : null,
        dateCloture: json['date_cloture'] != null
            ? DateTime.tryParse(json['date_cloture'])
            : null,
        dateFinPrevue: json['date_fin_prevue'] != null
            ? DateTime.tryParse(json['date_fin_prevue'])
            : null,
        createdAt: DateTime.tryParse(json['created_at'] ?? '') ?? DateTime.now(),
        client: json['client'] != null ? UserModel.fromJson(json['client']) : null,
        technicien: json['technicien'] != null ? UserModel.fromJson(json['technicien']) : null,
      );
}

// ----------------------------------------------------------------

class DevisModel {
  final String id;
  final String interventionId;
  final double montantTotal;
  final String statutPaiement;
  final double montantPaye;
  final String? description;
  final DateTime? dateExpiration;
  final DateTime createdAt;
  final InterventionModel? intervention;
  final List<dynamic> lignes;

  DevisModel({
    required this.id,
    required this.interventionId,
    required this.montantTotal,
    required this.statutPaiement,
    required this.montantPaye,
    this.description,
    this.dateExpiration,
    required this.createdAt,
    this.intervention,
    this.lignes = const [],
  });

  factory DevisModel.fromJson(Map<String, dynamic> json) => DevisModel(
        id: json['id'] ?? '',
        interventionId: json['intervention_id'] ?? '',
        montantTotal: (json['montant_total'] ?? 0).toDouble(),
        statutPaiement: json['statut_paiement'] ?? 'non_paye',
        montantPaye: (json['montant_paye'] ?? 0).toDouble(),
        description: json['description'],
        dateExpiration: json['date_expiration'] != null
            ? DateTime.tryParse(json['date_expiration'])
            : null,
        createdAt: DateTime.tryParse(json['created_at'] ?? '') ?? DateTime.now(),
        intervention: json['intervention'] != null
            ? InterventionModel.fromJson(json['intervention'])
            : null,
        lignes: json['lignes'] ?? [],
      );
}

// ----------------------------------------------------------------

class PaiementModel {
  final String id;
  final String? devisId;
  final String? interventionId;
  final double montant;
  final String statut;
  final String methode;
  final String? reference;
  final String? notes;
  final DateTime createdAt;

  PaiementModel({
    required this.id,
    this.devisId,
    this.interventionId,
    required this.montant,
    required this.statut,
    required this.methode,
    this.reference,
    this.notes,
    required this.createdAt,
  });

  factory PaiementModel.fromJson(Map<String, dynamic> json) => PaiementModel(
        id: json['id'] ?? '',
        devisId: json['devis_id'],
        interventionId: json['intervention_id'],
        montant: (json['montant'] ?? 0).toDouble(),
        statut: json['statut'] ?? 'en_attente',
        methode: json['methode'] ?? 'mobile_money',
        reference: json['reference_transaction'],
        notes: json['notes'],
        createdAt: DateTime.tryParse(json['created_at'] ?? '') ?? DateTime.now(),
      );
}

// ----------------------------------------------------------------

class MessageModel {
  final String id;
  final String expediteurId;
  final String? destinataireId;
  final String? conversationId;
  final String? interventionId;
  final String contenu;
  final bool lu;
  final DateTime createdAt;
  final UserModel? expediteur;

  MessageModel({
    required this.id,
    required this.expediteurId,
    this.destinataireId,
    this.conversationId,
    this.interventionId,
    required this.contenu,
    this.lu = false,
    required this.createdAt,
    this.expediteur,
  });

  factory MessageModel.fromJson(Map<String, dynamic> json) => MessageModel(
        id: json['id'] ?? '',
        expediteurId: json['expediteur_id'] ?? json['sender_id'] ?? '',
        destinataireId: json['destinataire_id'] ?? json['receiver_id'],
        conversationId: json['conversation_id'],
        interventionId: json['intervention_id'],
        contenu: json['contenu'] ?? json['text'] ?? '',
        lu: json['lu'] ?? false,
        createdAt: DateTime.tryParse(json['created_at'] ?? json['date'] ?? '') ?? DateTime.now(),
        expediteur: json['expediteur'] != null
            ? UserModel.fromJson(json['expediteur'])
            : (json['sender_name'] != null
                ? UserModel(
                    id: json['sender_id'] ?? '',
                    email: '',
                    nom: json['sender_name'],
                    role: json['sender_role'] ?? 'client',
                  )
                : null),
      );
}

// ----------------------------------------------------------------

class NotificationModel {
  final String id;
  final String userId;
  final String titre;
  final String message;
  final String type;
  final bool lu;
  final String? lienId;
  final DateTime createdAt;

  NotificationModel({
    required this.id,
    required this.userId,
    required this.titre,
    required this.message,
    required this.type,
    this.lu = false,
    this.lienId,
    required this.createdAt,
  });

  factory NotificationModel.fromJson(Map<String, dynamic> json) => NotificationModel(
        id: json['id'] ?? '',
        userId: json['user_id'] ?? '',
        titre: json['titre'] ?? '',
        message: json['message'] ?? '',
        type: json['type'] ?? 'info',
        lu: json['lu'] ?? false,
        lienId: json['lien_id'],
        createdAt: DateTime.tryParse(json['created_at'] ?? '') ?? DateTime.now(),
      );
}
