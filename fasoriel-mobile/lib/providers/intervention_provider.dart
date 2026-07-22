import 'package:flutter/foundation.dart';
import '../api/api_service.dart';
import '../models/models.dart';
import '../utils/constants.dart';

// ============================================================
// intervention_provider.dart — Gestion des interventions
// ============================================================

class InterventionProvider extends ChangeNotifier {
  final ApiService _api = ApiService();

  List<InterventionModel> _interventions = [];
  InterventionModel? _selected;
  bool _loading = false;
  bool _hasMore = true;
  int _page = 1;
  String? _error;
  String? _statutFilter;
  String? _prioriteFilter;

  List<InterventionModel> get allInterventions => List.unmodifiable(_interventions);

  List<InterventionModel> get interventions {
    var items = List<InterventionModel>.from(_interventions);
    if (_statutFilter != null) {
      items = items.where((i) => i.statut == _statutFilter).toList();
    }
    return _sortedInterventions(items);
  }

  InterventionModel? get selected => _selected;
  bool get loading => _loading;
  bool get hasMore => _hasMore;
  String? get error => _error;
  String? get statutFilter => _statutFilter;

  Future<void> loadInterventions({bool refresh = false}) async {
    if (_loading) return;

    final targetPage = refresh ? 1 : _page;
    if (!refresh && !_hasMore) return;

    _loading = true;
    _error = null;
    notifyListeners();

    try {
      final res = await _api.getInterventions(
        page: targetPage,
        statut: _statutFilter,
        priorite: _prioriteFilter,
      );
      final List data = res['data'] ?? res['interventions'] ?? [];
      final newItems = data.map((j) => InterventionModel.fromJson(j)).toList();
      
      if (refresh) {
        _interventions = newItems;
      } else {
        _interventions.addAll(newItems);
      }
      _hasMore = false;
      _page = targetPage + 1;
    } on ApiException catch (e) {
      _error = e.message;
    } catch (_) {
      _error = 'Erreur de connexion';
    }

    _loading = false;
    notifyListeners();
  }

  Future<void> loadIntervention(String id) async {
    _loading = true;
    notifyListeners();
    try {
      final res = await _api.getIntervention(id);
      _selected = InterventionModel.fromJson(res['data'] ?? res['intervention'] ?? res);
    } catch (_) {}
    _loading = false;
    notifyListeners();
  }

  Future<bool> createIntervention(Map<String, dynamic> data) async {
    try {
      await _api.createIntervention(data);
      await loadInterventions(refresh: true);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return false;
    }
  }

  Future<bool> assignTechnicien(String id, String techId) async {
    try {
      await _api.assignTechnicien(id, techId);
      await loadInterventions(refresh: true);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return false;
    }
  }

  Future<bool> cloturerIntervention(String id, String rapport) async {
    try {
      await _api.cloturerIntervention(id, rapport);
      await loadInterventions(refresh: true);
      return true;
    } on ApiException catch (e) {
      _error = e.message;
      notifyListeners();
      return false;
    }
  }

  void setFilter({String? statut, String? priorite}) {
    _statutFilter = statut;
    _prioriteFilter = priorite;
    notifyListeners();
  }

  void clearError() {
    _error = null;
    notifyListeners();
  }

  List<InterventionModel> _sortedInterventions(List<InterventionModel> items) {
    final sorted = List<InterventionModel>.from(items);
    sorted.sort((a, b) {
      final statutCmp = AppConstants.statutInterventionIndex(a.statut)
          .compareTo(AppConstants.statutInterventionIndex(b.statut));
      if (statutCmp != 0) return statutCmp;
      return b.createdAt.compareTo(a.createdAt);
    });
    return sorted;
  }
}
