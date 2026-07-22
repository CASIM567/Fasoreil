import 'package:flutter/foundation.dart';
import 'dart:async';
import '../api/api_service.dart';
import '../models/models.dart';

// ============================================================
// notification_provider.dart — Notifications + badge
// ============================================================

class NotificationProvider extends ChangeNotifier {
  final ApiService _api = ApiService();
  Timer? _autoRefreshTimer;

  List<NotificationModel> _notifications = [];
  int _unreadCount = 0;
  bool _loading = false;

  List<NotificationModel> get notifications => _notifications;
  int get unreadCount => _unreadCount;
  bool get loading => _loading;

  Future<void> loadNotifications({bool showLoader = true}) async {
    if (showLoader) {
      _loading = true;
      notifyListeners();
    }
    try {
      final res = await _api.getNotifications();
      final List data = res['data'] ?? res['notifications'] ?? [];
      _notifications = data.map((j) => NotificationModel.fromJson(j)).toList();
      _unreadCount = _notifications.where((n) => !n.lu).length;
    } catch (_) {}
    if (showLoader) {
      _loading = false;
      notifyListeners();
    } else {
      notifyListeners();
    }
  }

  void startAutoRefresh() {
    if (_autoRefreshTimer != null) return;
    _autoRefreshTimer = Timer.periodic(const Duration(seconds: 10), (_) {
      loadNotifications(showLoader: false);
    });
  }

  void stopAutoRefresh() {
    _autoRefreshTimer?.cancel();
    _autoRefreshTimer = null;
  }

  Future<void> markRead(String id) async {
    try {
      await _api.markNotificationRead(id);
      final idx = _notifications.indexWhere((n) => n.id == id);
      if (idx != -1 && !_notifications[idx].lu) {
        _unreadCount = (_unreadCount - 1).clamp(0, 9999);
        // Recréer l'objet comme lu
        final n = _notifications[idx];
        _notifications[idx] = NotificationModel(
          id: n.id, userId: n.userId, titre: n.titre,
          message: n.message, type: n.type, lu: true,
          lienId: n.lienId, createdAt: n.createdAt,
        );
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<void> markAllRead() async {
    try {
      await _api.markAllNotificationsRead();
      _notifications = _notifications
          .map((n) => NotificationModel(
                id: n.id, userId: n.userId, titre: n.titre,
                message: n.message, type: n.type, lu: true,
                lienId: n.lienId, createdAt: n.createdAt,
              ))
          .toList();
      _unreadCount = 0;
      notifyListeners();
    } catch (_) {}
  }
}

// ============================================================
// devis_provider.dart — Gestion des devis
// ============================================================

class DevisProvider extends ChangeNotifier {
  final ApiService _api = ApiService();

  List<DevisModel> _devis = [];
  bool _loading = false;
  String? _error;

  List<DevisModel> get devis => _devis;
  bool get loading => _loading;
  String? get error => _error;

  Future<void> loadDevis({String? statut}) async {
    _loading = true;
    _error = null;
    notifyListeners();
    try {
      final res = await _api.getDevis(statut: statut);
      final List data = res['data'] ?? res['devis'] ?? [];
      _devis = data.map((j) => DevisModel.fromJson(j)).toList();
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Erreur de connexion';
    }
    _loading = false;
    notifyListeners();
  }

  Future<bool> clientPayerDevis(String id, double montant) async {
    try {
      await _api.clientPaiement(id, montant);
      await loadDevis();
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return false;
    }
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }
}

// ============================================================
// chat_provider.dart — Gestion des messages
// ============================================================

class ChatProvider extends ChangeNotifier {
  final ApiService _api = ApiService();

  List<UserModel> _contacts = [];
  List<MessageModel> _messages = [];
  bool _loading = false;

  List<UserModel> get contacts => _contacts;
  List<MessageModel> get messages => _messages;
  bool get loading => _loading;

  Future<void> loadContacts() async {
    _loading = true;
    notifyListeners();
    try {
      final res = await _api.getRecentContacts();
      final List data = res['contacts'] ?? res['data'] ?? [];
      _contacts = data.map((j) => UserModel.fromJson(j)).toList();
    } catch (_) {}
    _loading = false;
    notifyListeners();
  }

  Future<void> loadDiscussion(String userId) async {
    _loading = true;
    notifyListeners();
    try {
      final res = await _api.getDiscussion(userId);
      final List data = res['data'] ?? res['messages'] ?? [];
      _messages = data.map((j) => MessageModel.fromJson(j)).toList();
    } catch (_) {}
    _loading = false;
    notifyListeners();
  }

  Future<void> loadInterventionMessages(String interventionId) async {
    _loading = true;
    notifyListeners();
    try {
      final res = await _api.getInterventionMessages(interventionId);
      final intervention = res['intervention'] ?? res['data'] ?? res;
      final List data = intervention['chat_history'] ?? [];
      _messages = data.map((j) => MessageModel.fromJson(j)).toList();
    } catch (_) {}
    _loading = false;
    notifyListeners();
  }

  Future<bool> sendMessage({
    required String contenu,
    String? destinataireId,
    String? interventionId,
  }) async {
    try {
      Map<String, dynamic> res;
      if (interventionId != null) {
        res = await _api.sendInterventionMessage(
          interventionId: interventionId,
          text: contenu,
        );
        final List data = res['chat_history'] ?? [];
        _messages = data.map((j) => MessageModel.fromJson(j)).toList();
        notifyListeners();
        return true;
      }
      if (destinataireId == null) return false;
      res = await _api.sendDirectMessage(receiverId: destinataireId, text: contenu);
      final msg = MessageModel.fromJson(res['data'] ?? res['message'] ?? res);
      _messages.add(msg);
      notifyListeners();
      return true;
    } catch (_) {
      return false;
    }
  }
}
