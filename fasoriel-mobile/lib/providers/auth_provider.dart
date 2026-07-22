import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../api/api_service.dart';
import '../models/models.dart';

// ============================================================
// auth_provider.dart — Gestion globale de l'authentification
// ============================================================

enum AuthStatus { initial, loading, authenticated, unauthenticated, error }

class AuthProvider extends ChangeNotifier {
  final ApiService _api = ApiService();
  final GoogleSignIn _googleSignIn = GoogleSignIn(
    scopes: ['email', 'profile'],
    // Le Web Client ID est obligatoire pour obtenir l'idToken côté backend
    serverClientId: '813384823713-5h63t48tkuokfh93914ca3c9sb4f6vph.apps.googleusercontent.com',
  );

  AuthStatus _status = AuthStatus.initial;
  UserModel? _user;
  String? _errorMessage;
  bool _bootstrapping = true;
  bool _isLoggingIn = false;

  AuthStatus get status => _status;
  UserModel? get user => _user;
  String? get errorMessage => _errorMessage;
  bool get isBootstrapping => _bootstrapping;
  bool get isLoggingIn => _isLoggingIn;
  bool get isAuthenticated => _status == AuthStatus.authenticated;
  bool get isClient => _user?.role == 'client';
  bool get isTechnicien => _user?.role == 'technicien';
  bool get isAdmin => _user?.role == 'admin';

  // Initialisation au démarrage : vérifier si le token est encore valide
  Future<void> init() async {
    _status = AuthStatus.loading;
    notifyListeners();

    try {
      final token = await _api.getToken();
      if (token == null) {
        _status = AuthStatus.unauthenticated;
        notifyListeners();
        return;
      }
      final res = await _api.getMe();
      _user = UserModel.fromJson(res['user']);
      // Sauvegarder le user en cache local
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('cached_user', jsonEncode(_user!.toJson()));
      _status = AuthStatus.authenticated;
    } catch (_) {
      // Token invalide ou expiré — nettoyer et déconnecter
      await _api.clearToken();
      _status = AuthStatus.unauthenticated;
    }
    _bootstrapping = false;
    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    _isLoggingIn = true;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.login(email.trim(), password);
      final userJson = res['user'];
      if (userJson == null) {
        throw ApiException('Réponse serveur invalide (utilisateur manquant)');
      }
      _user = UserModel.fromJson(userJson as Map<String, dynamic>);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('cached_user', jsonEncode(_user!.toJson()));
      _status = AuthStatus.authenticated;
      _isLoggingIn = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _status = AuthStatus.unauthenticated;
      _isLoggingIn = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = 'Impossible de joindre le serveur. Vérifiez que le backend tourne sur le port 5000.';
      _status = AuthStatus.unauthenticated;
      _isLoggingIn = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> loginWithGoogle() async {
    _isLoggingIn = true;
    _errorMessage = null;
    notifyListeners();

    try {
      // Déconnecter d'une session Google précédente pour forcer le choix du compte
      await _googleSignIn.signOut();

      // Ouvrir le sélecteur de compte Google natif
      final googleUser = await _googleSignIn.signIn();
      if (googleUser == null) {
        // L'utilisateur a annulé
        _isLoggingIn = false;
        notifyListeners();
        return false;
      }

      // Récupérer les jetons d'authentification Google
      final googleAuth = await googleUser.authentication;
      final idToken = googleAuth.idToken;
      final accessToken = googleAuth.accessToken;

      if (idToken == null && accessToken == null) {
        _errorMessage = 'Impossible d\'obtenir les jetons Google. Vérifiez votre configuration.';
        _isLoggingIn = false;
        notifyListeners();
        return false;
      }

      // Envoyer les jetons au backend Fasoriel
      final res = await _api.googleLogin(idToken: idToken, accessToken: accessToken);
      final userJson = res['user'];
      if (userJson == null) throw ApiException('Réponse serveur invalide');

      _user = UserModel.fromJson(userJson as Map<String, dynamic>);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('cached_user', jsonEncode(_user!.toJson()));
      _status = AuthStatus.authenticated;
      _isLoggingIn = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _status = AuthStatus.unauthenticated;
      _isLoggingIn = false;
      notifyListeners();
      return false;
    } catch (e) {
      _errorMessage = 'Erreur Google Sign-In : ${e.toString()}';
      _status = AuthStatus.unauthenticated;
      _isLoggingIn = false;
      notifyListeners();
      return false;
    }
  }

  Future<bool> register({
    required String email,
    required String password,
    required String nom,
    String? prenom,
    String? telephone,
    String? adresse,
  }) async {
    _status = AuthStatus.loading;
    _errorMessage = null;
    notifyListeners();

    try {
      final res = await _api.register(
        email: email,
        password: password,
        nom: nom,
        prenom: prenom,
        telephone: telephone,
        adresse: adresse,
      );
      _user = UserModel.fromJson(res['user']);
      _status = AuthStatus.authenticated;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      _status = AuthStatus.error;
      notifyListeners();
      return false;
    } catch (_) {
      _errorMessage = 'Impossible de joindre le serveur.';
      _status = AuthStatus.error;
      notifyListeners();
      return false;
    }
  }

  Future<void> refreshProfile() async {
    try {
      final res = await _api.getMe();
      _user = UserModel.fromJson(res['user']);
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('cached_user', jsonEncode(_user!.toJson()));
      notifyListeners();
    } catch (_) {}
  }

  Future<bool> updateProfile({
    String? nom,
    String? prenom,
    String? telephone,
    String? adresse,
    String? avatarUrl,
  }) async {
    try {
      final data = <String, dynamic>{};
      if (nom != null) data['nom'] = nom;
      if (prenom != null) data['prenom'] = prenom;
      if (telephone != null) data['telephone'] = telephone;
      if (adresse != null) data['adresse'] = adresse;
      if (avatarUrl != null) data['avatar_url'] = avatarUrl;

      final res = await _api.updateProfile(data);
      _user = UserModel.fromJson(res['user']);
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      _errorMessage = e.message;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    await _api.logout();
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('cached_user');
    _user = null;
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  void clearError() {
    _errorMessage = null;
    if (_status == AuthStatus.error) _status = AuthStatus.unauthenticated;
    notifyListeners();
  }
}
