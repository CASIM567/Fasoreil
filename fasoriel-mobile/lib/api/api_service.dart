import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../utils/constants.dart';

// ============================================================
// api_service.dart — Service centralisé pour tous les appels API
// Toutes les requêtes passent ici avec le token JWT automatiquement
// ============================================================

class ApiException implements Exception {
  final String message;
  final int? statusCode;
  ApiException(this.message, {this.statusCode});

  @override
  String toString() => message;
}

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;
  ApiService._internal();

  final _storage = const FlutterSecureStorage();
  static const _baseUrl = AppConstants.baseUrl;

  // ---- Helpers internes ----

  Future<Map<String, String>> _headers({bool auth = true}) async {
    final headers = <String, String>{
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
    if (auth) {
      final token = await _storage.read(key: AppConstants.tokenKey);
      if (token != null) {
        headers['Authorization'] = 'Bearer $token';
      }
    }
    return headers;
  }

  dynamic _handleResponse(http.Response response) {
    Map<String, dynamic>? body;
    try {
      if (response.body.isNotEmpty) {
        final decoded = jsonDecode(response.body);
        if (decoded is Map<String, dynamic>) body = decoded;
      }
    } catch (_) {}

    if (response.statusCode >= 200 && response.statusCode < 300) {
      return body ?? <String, dynamic>{};
    }

    String message = 'Erreur serveur (${response.statusCode})';
    if (body != null) {
      if (body['message'] is String) {
        message = body['message'] as String;
      } else if (body['errors'] is List && (body['errors'] as List).isNotEmpty) {
        final first = (body['errors'] as List).first;
        if (first is Map && first['msg'] != null) {
          message = first['msg'].toString();
        }
      } else if (body['error'] is String) {
        message = body['error'] as String;
      }
    }
    throw ApiException(message, statusCode: response.statusCode);
  }

  Future<dynamic> get(String path) async {
    try {
      final res = await http
          .get(Uri.parse('$_baseUrl$path'), headers: await _headers())
          .timeout(AppConstants.connectTimeout);
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Impossible de joindre le serveur. Vérifiez votre connexion réseau.');
    }
  }

  Future<dynamic> post(String path, Map<String, dynamic> body, {bool auth = true}) async {
    try {
      final res = await http
          .post(Uri.parse('$_baseUrl$path'),
              headers: await _headers(auth: auth), body: jsonEncode(body))
          .timeout(AppConstants.connectTimeout);
      return _handleResponse(res);
    } on ApiException {
      rethrow;
    } catch (_) {
      throw ApiException('Impossible de joindre le serveur. Vérifiez votre connexion réseau.');
    }
  }

  Future<dynamic> put(String path, Map<String, dynamic> body) async {
    final res = await http
        .put(Uri.parse('$_baseUrl$path'),
            headers: await _headers(), body: jsonEncode(body))
        .timeout(AppConstants.connectTimeout);
    return _handleResponse(res);
  }

  Future<dynamic> patch(String path, Map<String, dynamic> body) async {
    final res = await http
        .patch(Uri.parse('$_baseUrl$path'),
            headers: await _headers(), body: jsonEncode(body))
        .timeout(AppConstants.connectTimeout);
    return _handleResponse(res);
  }

  Future<dynamic> delete(String path) async {
    final res = await http
        .delete(Uri.parse('$_baseUrl$path'), headers: await _headers())
        .timeout(AppConstants.connectTimeout);
    return _handleResponse(res);
  }

  // ---- Gestion du token ----

  Future<void> saveToken(String token) async {
    await _storage.write(key: AppConstants.tokenKey, value: token);
  }

  Future<String?> getToken() async {
    return await _storage.read(key: AppConstants.tokenKey);
  }

  Future<void> clearToken() async {
    await _storage.delete(key: AppConstants.tokenKey);
  }

  // ================================================================
  // AUTH
  // ================================================================

  Future<Map<String, dynamic>> login(String email, String password) async {
    final res = await post('/auth/login', {'email': email, 'password': password}, auth: false);
    await saveToken(res['token']);
    return res;
  }

  Future<Map<String, dynamic>> googleLogin({String? idToken, String? accessToken}) async {
    final body = <String, dynamic>{};
    if (idToken != null) body['idToken'] = idToken;
    if (accessToken != null) body['accessToken'] = accessToken;

    final res = await post(
      '/auth/google',
      body,
      auth: false,
    );
    await saveToken(res['token']);
    return res;
  }

  Future<Map<String, dynamic>> register({
    required String email,
    required String password,
    required String nom,
    String? prenom,
    String? telephone,
    String? adresse,
  }) async {
    final body = <String, dynamic>{
      'email': email,
      'password': password,
      'nom': nom,
    };
    if (prenom != null) body['prenom'] = prenom;
    if (telephone != null) body['telephone'] = telephone;
    if (adresse != null) body['adresse'] = adresse;

    final res = await post('/auth/register', body, auth: false);
    await saveToken(res['token']);
    return res;
  }

  Future<Map<String, dynamic>> getMe() async => await get('/auth/me');

  Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> data) async =>
      await put('/auth/me', data);

  Future<void> changePassword(String currentPassword, String newPassword) async {
    await put('/auth/password', {
      'currentPassword': currentPassword,
      'newPassword': newPassword,
    });
  }

  Future<void> changeEmail(String newEmail, String password) async {
    await put('/auth/email', {'newEmail': newEmail, 'password': password});
  }

  Future<void> logout() async {
    await clearToken();
  }

  // ================================================================
  // INTERVENTIONS
  // ================================================================

  Future<Map<String, dynamic>> getInterventions({
    int page = 1,
    String? statut,
    String? priorite,
  }) async {
    var query = '?page=$page&limit=${AppConstants.itemsPerPage}';
    if (statut != null) query += '&statut=$statut';
    if (priorite != null) query += '&priorite=$priorite';
    return await get('/interventions$query');
  }

  Future<Map<String, dynamic>> getIntervention(String id) async =>
      await get('/interventions/$id');

  Future<Map<String, dynamic>> createIntervention(Map<String, dynamic> data) async =>
      await post('/interventions', data);

  Future<Map<String, dynamic>> updateIntervention(String id, Map<String, dynamic> data) async =>
      await put('/interventions/$id', data);

  Future<Map<String, dynamic>> assignTechnicien(String id, String technicienId) async =>
      await put('/interventions/$id', {'technicien_id': technicienId, 'statut': 'en_cours'});

  Future<Map<String, dynamic>> cloturerIntervention(String id, String rapport) async =>
      await put('/interventions/$id', {'rapport_technicien': rapport, 'statut': 'terminee'});

  // ================================================================
  // DEVIS
  // ================================================================

  Future<Map<String, dynamic>> getDevis({int page = 1, String? statut}) async {
    var query = '?page=$page&limit=${AppConstants.itemsPerPage}';
    if (statut != null) query += '&statut=$statut';
    return await get('/devis$query');
  }

  Future<Map<String, dynamic>> getDevisById(String id) async => await get('/devis/$id');

  Future<Map<String, dynamic>> createDevis(Map<String, dynamic> data) async =>
      await post('/devis', data);

  Future<Map<String, dynamic>> enregistrerPaiementAdmin(String id, double montantPaye) async =>
      await put('/devis/$id/paiement', {'montant_paye': montantPaye});

  Future<Map<String, dynamic>> clientPaiement(String id, double montantPaye) async =>
      await put('/devis/$id/client-paiement', {'montant_paye': montantPaye});

  // ================================================================
  // PAIEMENTS
  // ================================================================

  Future<Map<String, dynamic>> initPaiement(Map<String, dynamic> data) async =>
      await post('/payments/init', data);

  Future<Map<String, dynamic>> simulateWebhook(Map<String, dynamic> data) async =>
      await post('/payments/simulate-webhook', data);

  // ================================================================
  // MESSAGES & CONVERSATIONS
  // ================================================================

  Future<Map<String, dynamic>> getRecentContacts() async => await get('/messages/recent/contacts');

  Future<Map<String, dynamic>> getDiscussion(String userId) async => await get('/messages/$userId');

  Future<Map<String, dynamic>> sendDirectMessage({
    required String receiverId,
    required String text,
  }) async =>
      await post('/messages', {'receiver_id': receiverId, 'text': text});

  Future<Map<String, dynamic>> getInterventionMessages(String interventionId) async =>
      await get('/interventions/$interventionId');

  Future<Map<String, dynamic>> sendInterventionMessage({
    required String interventionId,
    required String text,
  }) async =>
      await post('/interventions/$interventionId/message', {'text': text});

  // ================================================================
  // NOTIFICATIONS
  // ================================================================

  Future<Map<String, dynamic>> getNotifications({int page = 1}) async => await get('/notifications');

  Future<void> markNotificationRead(String id) async => await put('/notifications/$id/lu', {});

  Future<void> markAllNotificationsRead() async => await put('/notifications/marquer-tout-lu', {});

  // ================================================================
  // UTILISATEURS (Admin)
  // ================================================================

  Future<Map<String, dynamic>> getUsers({String? role, int page = 1}) async {
    var query = '?page=$page&limit=${AppConstants.itemsPerPage}';
    if (role != null) query += '&role=$role';
    return await get('/users$query');
  }

  Future<Map<String, dynamic>> getTechniciens() async =>
      await get('/users?role=technicien&limit=100');

  Future<Map<String, dynamic>> toggleUserActif(String id, bool actif) async =>
      await put('/users/$id', {'actif': actif});

  Future<Map<String, dynamic>> createTechnicien(Map<String, dynamic> data) async =>
      await post('/users/technicien', data);

  Future<Map<String, dynamic>> resetTechnicienPassword(String userId, String newPassword) async =>
      await put('/users/$userId/reset-password', {'newPassword': newPassword});

  Future<Map<String, dynamic>> getCompanySettings() async => await get('/users/company/settings');

  Future<Map<String, dynamic>> updateCompanySettings(Map<String, dynamic> data) async =>
      await put('/users/company/settings', data);

  Future<Map<String, dynamic>> getServices() async => await get('/services');

  Future<Map<String, dynamic>> createService(Map<String, dynamic> data) async =>
      await post('/services', data);

  Future<Map<String, dynamic>> updateService(String id, Map<String, dynamic> data) async =>
      await put('/services/$id', data);

  Future<Map<String, dynamic>> deleteService(String id) async => await delete('/services/$id');

  /// Upload une image de service vers Supabase Storage via le backend.
  /// [fileBytes] : bytes du fichier image
  /// [ext] : extension du fichier (jpg, png, webp…)
  /// Retourne { 'url': 'https://...' }
  Future<String> uploadServiceImage({
    required List<int> fileBytes,
    required String ext,
  }) async {
    final token = await _storage.read(key: AppConstants.tokenKey);
    final uri = Uri.parse('$_baseUrl/services/upload-image?ext=$ext');
    final response = await http.post(
      uri,
      headers: {
        'Content-Type': 'application/octet-stream',
        'Authorization': 'Bearer $token',
      },
      body: fileBytes,
    );
    final body = jsonDecode(response.body) as Map<String, dynamic>;
    if (response.statusCode != 200 || body['success'] != true) {
      throw ApiException(body['message'] ?? "Erreur d'upload image");
    }
    return body['url'] as String;
  }
}
