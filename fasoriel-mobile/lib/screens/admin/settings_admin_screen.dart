import 'package:flutter/material.dart';
import '../../api/api_service.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';

class SettingsAdminScreen extends StatefulWidget {
  final Widget? drawer;
  const SettingsAdminScreen({super.key, this.drawer});

  @override
  State<SettingsAdminScreen> createState() => _SettingsAdminScreenState();
}

class _SettingsAdminScreenState extends State<SettingsAdminScreen> {
  final _api = ApiService();
  bool _loading = true;
  bool _saving = false;

  final _company = TextEditingController();
  final _emailUser = TextEditingController();
  final _emailPass = TextEditingController();
  final _contactPhone = TextEditingController();
  final _contactEmail = TextEditingController();
  final _contactAddress = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _company.dispose();
    _emailUser.dispose();
    _emailPass.dispose();
    _contactPhone.dispose();
    _contactEmail.dispose();
    _contactAddress.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await _api.getCompanySettings();
      final s = res['settings'] ?? {};
      _company.text = s['company_name'] ?? '';
      _emailUser.text = s['email_user'] ?? '';
      _emailPass.text = s['email_pass'] ?? '';
      _contactPhone.text = s['contact_phone'] ?? '';
      _contactEmail.text = s['contact_email'] ?? '';
      _contactAddress.text = s['contact_address'] ?? '';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _save() async {
    setState(() => _saving = true);
    try {
      await _api.updateCompanySettings({
        'company_name': _company.text.trim(),
        'email_user': _emailUser.text.trim(),
        'email_pass': _emailPass.text.trim(),
        'contact_phone': _contactPhone.text.trim(),
        'contact_email': _contactEmail.text.trim(),
        'contact_address': _contactAddress.text.trim(),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Parametres mis a jour'),
          backgroundColor: AppTheme.success,
        ));
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: widget.drawer,
      appBar: AppBar(
        title: const Text('Parametres'),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                AppTextField(label: 'Nom de l entreprise', controller: _company),
                const SizedBox(height: 10),
                AppTextField(label: 'Email envoi', controller: _emailUser),
                const SizedBox(height: 10),
                AppTextField(label: 'Mot de passe application', controller: _emailPass, obscureText: true),
                const SizedBox(height: 10),
                AppTextField(label: 'Telephone contact', controller: _contactPhone),
                const SizedBox(height: 10),
                AppTextField(label: 'Email contact', controller: _contactEmail),
                const SizedBox(height: 10),
                AppTextField(label: 'Adresse', controller: _contactAddress),
                const SizedBox(height: 18),
                PrimaryButton(label: 'Enregistrer', onPressed: _save, loading: _saving),
              ],
            ),
    );
  }
}
