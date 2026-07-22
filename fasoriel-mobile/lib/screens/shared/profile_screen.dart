import 'package:flutter/material.dart';
import 'dart:convert';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../../providers/auth_provider.dart';
import '../../api/api_service.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';

// ============================================================
// profile_screen.dart — Profil utilisateur + paramètres
// ============================================================

class ProfileScreen extends StatefulWidget {
  const ProfileScreen({super.key});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _editMode = false;
  bool _uploadingAvatar = false;
  final _nomCtrl = TextEditingController();
  final _prenomCtrl = TextEditingController();
  final _telCtrl = TextEditingController();
  final _adresseCtrl = TextEditingController();
  bool _saving = false;

  // Changer mot de passe
  final _currentPassCtrl = TextEditingController();
  final _newPassCtrl = TextEditingController();
  final _passFormKey = GlobalKey<FormState>();
  bool _changingPass = false;

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().user;
    if (user != null) {
      _nomCtrl.text = user.nom;
      _prenomCtrl.text = user.prenom ?? '';
      _telCtrl.text = user.telephone ?? '';
      _adresseCtrl.text = user.adresse ?? '';
    }
  }

  @override
  void dispose() {
    for (final c in [_nomCtrl, _prenomCtrl, _telCtrl, _adresseCtrl, _currentPassCtrl, _newPassCtrl]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _saveProfile() async {
    setState(() => _saving = true);
    final ok = await context.read<AuthProvider>().updateProfile(
      nom: _nomCtrl.text.trim(),
      prenom: _prenomCtrl.text.trim().isNotEmpty ? _prenomCtrl.text.trim() : null,
      telephone: _telCtrl.text.trim().isNotEmpty ? _telCtrl.text.trim() : null,
      adresse: _adresseCtrl.text.trim().isNotEmpty ? _adresseCtrl.text.trim() : null,
    );
    setState(() { _saving = false; _editMode = false; });
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
        content: Text(ok ? 'Profil mis à jour' : 'Erreur de mise à jour'),
        backgroundColor: ok ? AppTheme.success : AppTheme.danger,
        behavior: SnackBarBehavior.floating,
      ));
    }
  }

  Future<void> _pickAndUploadAvatar() async {
    try {
      final picker = ImagePicker();
      final file = await picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 70,
        maxWidth: 256,
        maxHeight: 256,
      );
      if (file == null) return;

      setState(() => _uploadingAvatar = true);
      final bytes = await file.readAsBytes();
      final dataUrl = 'data:image/jpeg;base64,${base64Encode(bytes)}';
      if (!mounted) return;
      final auth = context.read<AuthProvider>();
      final ok = await auth.updateProfile(avatarUrl: dataUrl);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(ok ? 'Photo de profil mise a jour' : 'Erreur upload photo'),
          backgroundColor: ok ? AppTheme.success : AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Erreur lors du traitement de la photo'),
          backgroundColor: AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
      }
    } finally {
      if (mounted) setState(() => _uploadingAvatar = false);
    }
  }

  Future<void> _changePassword() async {
    if (!_passFormKey.currentState!.validate()) return;
    setState(() => _changingPass = true);
    try {
      await ApiService().changePassword(_currentPassCtrl.text, _newPassCtrl.text);
      _currentPassCtrl.clear();
      _newPassCtrl.clear();
      setState(() => _changingPass = false);
      if (mounted) {
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Mot de passe modifié avec succès'),
          backgroundColor: AppTheme.success,
          behavior: SnackBarBehavior.floating,
        ));
      }
    } on ApiException catch (e) {
      setState(() => _changingPass = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.message),
          backgroundColor: AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
      }
    } catch (_) {
      setState(() => _changingPass = false);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Erreur lors du changement de mot de passe'),
          backgroundColor: AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
      }
    }
  }

  void _showChangePasswordSheet() {
    showModalBottomSheet(
      context: context,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      isScrollControlled: true,
      builder: (_) => Padding(
        padding: EdgeInsets.only(
          left: 24, right: 24, top: 24,
          bottom: MediaQuery.of(context).viewInsets.bottom + 24,
        ),
        child: Form(
          key: _passFormKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Changer le mot de passe',
                  style: TextStyle(color: AppTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w600)),
              const SizedBox(height: 20),
              AppTextField(
                label: 'Mot de passe actuel',
                controller: _currentPassCtrl,
                prefixIcon: Icons.lock_outline,
                obscureText: true,
                validator: (v) => (v == null || v.isEmpty) ? 'Requis' : null,
              ),
              const SizedBox(height: 14),
              AppTextField(
                label: 'Nouveau mot de passe',
                controller: _newPassCtrl,
                prefixIcon: Icons.lock_reset,
                obscureText: true,
                validator: (v) {
                  if (v == null || v.isEmpty) return 'Requis';
                  if (v.length < 6) return 'Minimum 6 caractères';
                  return null;
                },
              ),
              const SizedBox(height: 20),
              PrimaryButton(
                label: 'Modifier le mot de passe',
                onPressed: _changePassword,
                loading: _changingPass,
              ),
            ],
          ),
        ),
      ),
    );
  }

  void _confirmLogout() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppTheme.bgCard,
        shape: const RoundedRectangleBorder(borderRadius: AppTheme.radiusLarge),
        title: const Text('Se déconnecter ?', style: TextStyle(color: AppTheme.textPrimary)),
        content: const Text('Vous serez redirigé vers l\'écran de connexion.',
            style: TextStyle(color: AppTheme.textSecondary)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Annuler', style: TextStyle(color: AppTheme.textMuted)),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              context.read<AuthProvider>().logout();
            },
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.danger),
            child: const Text('Déconnecter'),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Mon profil'),
        actions: [
          if (!_editMode)
            TextButton(
              onPressed: () => setState(() => _editMode = true),
              child: const Text('Modifier', style: TextStyle(color: AppTheme.primary)),
            )
          else
            TextButton(
              onPressed: () => setState(() => _editMode = false),
              child: const Text('Annuler', style: TextStyle(color: AppTheme.textMuted)),
            ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          children: [
            // Avatar
            Center(
              child: Stack(
                children: [
                  UserAvatar(user: user, size: 90),
                  Positioned(
                    bottom: 0,
                    right: 0,
                    child: InkWell(
                      onTap: _uploadingAvatar ? null : _pickAndUploadAvatar,
                      child: Container(
                        width: 30,
                        height: 30,
                        decoration: BoxDecoration(
                          color: AppTheme.primary,
                          shape: BoxShape.circle,
                          border: Border.all(color: AppTheme.border, width: 2),
                        ),
                        child: _uploadingAvatar
                            ? const Padding(
                                padding: EdgeInsets.all(7),
                                child: CircularProgressIndicator(
                                  strokeWidth: 2,
                                  color: Colors.white,
                                ),
                              )
                            : const Icon(Icons.camera_alt, color: Colors.white, size: 14),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Text(user?.fullName ?? '',
                style: const TextStyle(color: AppTheme.textPrimary, fontSize: 20, fontWeight: FontWeight.w700)),
            const SizedBox(height: 4),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
              decoration: BoxDecoration(
                color: AppTheme.primary.withValues(alpha: 0.15),
                borderRadius: AppTheme.radiusSmall,
              ),
              child: Text(
                user?.role == 'admin' ? 'Administrateur'
                    : user?.role == 'technicien' ? 'Technicien'
                    : 'Client',
                style: const TextStyle(color: AppTheme.primary, fontWeight: FontWeight.w600, fontSize: 12),
              ),
            ),
            const SizedBox(height: 28),

            // Formulaire
            if (_editMode) ...[
              AppTextField(label: 'Nom *', controller: _nomCtrl, prefixIcon: Icons.person_outline),
              const SizedBox(height: 14),
              AppTextField(label: 'Prénom', controller: _prenomCtrl, prefixIcon: Icons.person_outline),
              const SizedBox(height: 14),
              AppTextField(label: 'Téléphone', controller: _telCtrl, prefixIcon: Icons.phone_outlined, keyboardType: TextInputType.phone),
              const SizedBox(height: 14),
              AppTextField(label: 'Adresse', controller: _adresseCtrl, prefixIcon: Icons.location_on_outlined, maxLines: 2),
              const SizedBox(height: 20),
              PrimaryButton(label: 'Enregistrer', onPressed: _saveProfile, loading: _saving, icon: Icons.save_outlined),
              const SizedBox(height: 24),
            ] else ...[
              // Infos en lecture
              AppCard(
                child: Column(
                  children: [
                    _infoTile(Icons.email_outlined, 'Email', user?.email ?? ''),
                    const Divider(color: AppTheme.border, height: 1),
                    _infoTile(Icons.phone_outlined, 'Téléphone', user?.telephone ?? 'Non renseigné'),
                    const Divider(color: AppTheme.border, height: 1),
                    _infoTile(Icons.location_on_outlined, 'Adresse', user?.adresse ?? 'Non renseignée'),
                    if (user?.specialite != null) ...[
                      const Divider(color: AppTheme.border, height: 1),
                      _infoTile(Icons.work_outline, 'Spécialité', user!.specialite!),
                    ],
                  ],
                ),
              ),
              const SizedBox(height: 16),
            ],

            // Options
            AppCard(
              child: Column(
                children: [
                  _optionTile(Icons.lock_reset_outlined, 'Changer le mot de passe', onTap: _showChangePasswordSheet),
                  const Divider(color: AppTheme.border, height: 1),
                  _optionTile(Icons.logout, 'Se déconnecter',
                      color: AppTheme.danger, onTap: _confirmLogout),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _infoTile(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 12),
      child: Row(
        children: [
          Icon(icon, size: 18, color: AppTheme.textMuted),
          const SizedBox(width: 12),
          SizedBox(
            width: 90,
            child: Text(label, style: const TextStyle(color: AppTheme.textMuted, fontSize: 13)),
          ),
          Expanded(
            child: Text(value,
                style: const TextStyle(color: AppTheme.textPrimary, fontSize: 14, fontWeight: FontWeight.w500),
                overflow: TextOverflow.ellipsis),
          ),
        ],
      ),
    );
  }

  Widget _optionTile(IconData icon, String label, {Color? color, required VoidCallback onTap}) {
    return InkWell(
      onTap: onTap,
      borderRadius: AppTheme.radiusMedium,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 4),
        child: Row(
          children: [
            Icon(icon, size: 20, color: color ?? AppTheme.textSecondary),
            const SizedBox(width: 12),
            Expanded(
              child: Text(label,
                  style: TextStyle(
                      color: color ?? AppTheme.textPrimary,
                      fontSize: 14,
                      fontWeight: FontWeight.w500)),
            ),
            Icon(Icons.chevron_right, size: 18, color: color ?? AppTheme.textMuted),
          ],
        ),
      ),
    );
  }
}
