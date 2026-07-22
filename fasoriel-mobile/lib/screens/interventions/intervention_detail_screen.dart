import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import '../../api/api_service.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../providers/intervention_provider.dart';
import '../../utils/app_theme.dart';
import '../../utils/constants.dart';
import '../../widgets/widgets.dart';
import '../chat/intervention_chat_screen.dart';
import 'package:url_launcher/url_launcher.dart';

// ============================================================
// intervention_detail_screen.dart — Détail d'une intervention
// ============================================================

class InterventionDetailScreen extends StatefulWidget {
  final String id;
  const InterventionDetailScreen({super.key, required this.id});

  @override
  State<InterventionDetailScreen> createState() => _InterventionDetailScreenState();
}

class _InterventionDetailScreenState extends State<InterventionDetailScreen> {
  InterventionModel? _intervention;
  bool _loading = true;
  final _rapportCtrl = TextEditingController();
  String? _adminStatut;
  String? _adminPriorite;
  String? _selectedTechId;
  List<UserModel> _techniciens = [];
  DateTime? _adminDateFinPrevue;
  bool _savingAdmin = false;
  bool _cloturing = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _rapportCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService().getIntervention(widget.id);
      setState(() {
        _intervention = InterventionModel.fromJson(res['data'] ?? res['intervention'] ?? res);
        _adminStatut = _intervention?.statut;
        _adminPriorite = _intervention?.priorite;
        _selectedTechId = _intervention?.technicienId;
        _adminDateFinPrevue = _intervention?.dateFinPrevue;
        _loading = false;
      });
      await _loadTechniciens();
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _loadTechniciens() async {
    final auth = context.read<AuthProvider>();
    if (!auth.isAdmin) return;
    try {
      final res = await ApiService().getUsers(role: 'technicien');
      final List data = res['users'] ?? [];
      if (!mounted) return;
      setState(() {
        _techniciens = data.map((j) => UserModel.fromJson(j)).toList();
      });
    } catch (_) {}
  }

  Future<void> _saveAdminUpdates() async {
    if (_intervention == null) return;
    setState(() => _savingAdmin = true);
    try {
      await ApiService().updateIntervention(_intervention!.id, {
        'statut': _adminStatut,
        'priorite': _adminPriorite,
        'technicien_id': _selectedTechId,
        'date_fin_prevue': _adminDateFinPrevue?.toIso8601String(),
      });
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Intervention mise à jour'),
          backgroundColor: AppTheme.success,
        ));
      }
      await _load();
    } on ApiException catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.message),
          backgroundColor: AppTheme.danger,
        ));
      }
    } finally {
      if (mounted) setState(() => _savingAdmin = false);
    }
  }

  Future<void> _cloturer() async {
    if (_rapportCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Le rapport technique est requis'),
        backgroundColor: AppTheme.danger,
      ));
      return;
    }
    setState(() => _cloturing = true);
    final ok = await context.read<InterventionProvider>()
        .cloturerIntervention(widget.id, _rapportCtrl.text.trim());
    setState(() => _cloturing = false);
    if (ok && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Intervention clôturée avec succès'),
        backgroundColor: AppTheme.success,
      ));
      await _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final isTech = auth.isTechnicien;
    final isAdmin = auth.isAdmin;

    if (_loading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Intervention')),
        body: const Center(child: CircularProgressIndicator(color: AppTheme.primary)),
      );
    }

    if (_intervention == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Intervention')),
        body: const EmptyState(message: 'Intervention introuvable', icon: Icons.error_outline),
      );
    }

    final i = _intervention!;

    return Scaffold(
      appBar: AppBar(
        title: Text(i.titre, overflow: TextOverflow.ellipsis),
        actions: [
          IconButton(
            icon: const Icon(Icons.chat_bubble_outline_rounded),
            tooltip: 'Chat',
            onPressed: () => Navigator.push(context,
                MaterialPageRoute(builder: (_) => InterventionChatScreen(interventionId: i.id))),
          ),
        ],
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // En-tête statut
            AppCard(
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(i.titre,
                            style: const TextStyle(
                                color: AppTheme.textPrimary,
                                fontSize: 17,
                                fontWeight: FontWeight.w700)),
                        const SizedBox(height: 6),
                        Row(children: [
                          StatusBadge(
                              statut: i.statut,
                              labels: AppConstants.statutIntervention,
                              getColor: AppTheme.getStatutColor),
                          const SizedBox(width: 8),
                          StatusBadge(
                              statut: i.priorite,
                              labels: AppConstants.prioriteIntervention,
                              getColor: AppTheme.getPrioriteColor),
                        ]),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 12),

            // Informations
            AppCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Informations',
                      style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w600, fontSize: 15)),
                  const SizedBox(height: 12),
                  if (i.description != null) _infoRow(Icons.notes, 'Description', i.description!),
                  if (i.adresse != null) _infoRow(Icons.location_on_outlined, 'Adresse', i.adresse!),
                  _infoRow(Icons.calendar_today_outlined, 'Créée le',
                      DateFormat('dd MMMM yyyy', 'fr_FR').format(i.createdAt)),
                  if (i.dateIntervention != null)
                    _infoRow(Icons.event, 'Date planifiée',
                        DateFormat('dd MMMM yyyy', 'fr_FR').format(i.dateIntervention!)),
                  if (i.dateFinPrevue != null)
                    _infoRow(Icons.event_available, 'Date fin prévue',
                        DateFormat('dd MMMM yyyy', 'fr_FR').format(i.dateFinPrevue!)),
                  if (i.client != null) _infoRow(Icons.person_outline, 'Client', i.client!.fullName),
                  if (i.technicien != null)
                    _infoRow(Icons.engineering_outlined, 'Technicien', i.technicien!.fullName),
                ],
              ),
            ),
            const SizedBox(height: 12),
            
            // Itinéraire
            if (i.adresse != null && (isTech || isAdmin)) ...[
              AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Lieu de l\'intervention', style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w600, fontSize: 15)),
                    const SizedBox(height: 12),
                    Row(
                      children: [
                        const Icon(Icons.location_on, color: AppTheme.primary, size: 20),
                        const SizedBox(width: 8),
                        Expanded(child: Text(i.adresse!, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 14))),
                      ],
                    ),
                    const SizedBox(height: 16),
                    PrimaryButton(
                      label: 'Obtenir l\'itinéraire',
                      icon: Icons.navigation_outlined,
                      onPressed: () async {
                        // Normally we would use lat/lng if available. Here we fallback to address search
                        final query = Uri.encodeComponent(i.adresse!);
                        final url = Uri.parse('https://www.google.com/maps/search/?api=1&query=$query');
                        if (await canLaunchUrl(url)) {
                          await launchUrl(url, mode: LaunchMode.externalApplication);
                        } else {
                          if (context.mounted) {
                            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                              content: Text('Impossible d\'ouvrir Google Maps'),
                              backgroundColor: AppTheme.danger,
                            ));
                          }
                        }
                      },
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 12),
            ],

            if (isAdmin) ...[
              // ── Panneau Planification (style Web) ──
              if (i.technicienId == null) ...[
                // Aucun technicien : formulaire d'assignation
                Container(
                  decoration: BoxDecoration(
                    gradient: AppTheme.primaryGradient,
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: AppTheme.primaryShadow,
                  ),
                  padding: const EdgeInsets.all(22),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Planification de la mission',
                        style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w900),
                      ),
                      const SizedBox(height: 18),
                      // Expert
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'CHOISIR L\'EXPERT',
                            style: TextStyle(color: Colors.white60, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1),
                          ),
                          const SizedBox(height: 8),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.12),
                              borderRadius: BorderRadius.circular(14),
                              border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                            ),
                            child: DropdownButtonHideUnderline(
                              child: DropdownButton<String?>(
                                value: _selectedTechId,
                                dropdownColor: AppTheme.bgCard,
                                hint: const Text('Expert disponible...', style: TextStyle(color: Colors.white70, fontSize: 13)),
                                style: const TextStyle(color: AppTheme.textPrimary, fontSize: 14, fontWeight: FontWeight.w600),
                                isExpanded: true,
                                iconEnabledColor: Colors.white,
                                items: [
                                  const DropdownMenuItem<String?>(value: null, child: Text('Expert disponible...', style: TextStyle(color: AppTheme.textMuted))),
                                  ..._techniciens.map((t) => DropdownMenuItem<String?>(value: t.id, child: Text(t.fullName))),
                                ],
                                onChanged: (v) => setState(() => _selectedTechId = v),
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 14),
                      // Date fin
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'DATE DE FIN PRÉVUE',
                            style: TextStyle(color: Colors.white60, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1),
                          ),
                          const SizedBox(height: 8),
                          GestureDetector(
                            onTap: () async {
                              final picked = await showDatePicker(
                                context: context,
                                initialDate: _adminDateFinPrevue ?? DateTime.now().add(const Duration(days: 1)),
                                firstDate: DateTime.now(),
                                lastDate: DateTime.now().add(const Duration(days: 365)),
                                builder: (ctx, child) => Theme(
                                  data: Theme.of(ctx).copyWith(
                                    colorScheme: const ColorScheme.dark(
                                      primary: AppTheme.primary,
                                      onPrimary: Colors.white,
                                      surface: AppTheme.bgCard,
                                      onSurface: AppTheme.textPrimary,
                                    ),
                                  ),
                                  child: child!,
                                ),
                              );
                              if (picked != null) setState(() => _adminDateFinPrevue = picked);
                            },
                            child: Container(
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.12),
                                borderRadius: BorderRadius.circular(14),
                                border: Border.all(color: Colors.white.withValues(alpha: 0.2)),
                              ),
                              child: Row(
                                children: [
                                  const Icon(Icons.calendar_today_outlined, color: Colors.white70, size: 16),
                                  const SizedBox(width: 10),
                                  Text(
                                    _adminDateFinPrevue != null
                                        ? DateFormat('dd/MM/yyyy', 'fr_FR').format(_adminDateFinPrevue!)
                                        : 'Non définie',
                                    style: const TextStyle(color: Colors.white, fontSize: 13, fontWeight: FontWeight.w700),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 20),
                      // Bouton Démarrer
                      SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: _savingAdmin ? null : _saveAdminUpdates,
                          style: ElevatedButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: AppTheme.primary,
                            elevation: 0,
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                            padding: const EdgeInsets.symmetric(vertical: 15),
                          ),
                          child: _savingAdmin
                              ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: AppTheme.primary))
                              : const Text('Démarrer la mission', style: TextStyle(fontWeight: FontWeight.w900, fontSize: 13, letterSpacing: 0.3)),
                        ),
                      ),
                    ],
                  ),
                ),
              ] else ...[
                // Technicien assigné : infos + révoquer
                AppCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'EXPERT ASSIGNÉ',
                        style: TextStyle(color: AppTheme.textMuted, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.8),
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          Container(
                            width: 52, height: 52,
                            decoration: BoxDecoration(
                              color: AppTheme.success,
                              borderRadius: BorderRadius.circular(16),
                            ),
                            child: Center(
                              child: Text(
                                (i.technicien?.nom ?? '?')[0].toUpperCase(),
                                style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900),
                              ),
                            ),
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  i.technicien?.fullName ?? '-',
                                  style: const TextStyle(color: AppTheme.textPrimary, fontSize: 16, fontWeight: FontWeight.w800),
                                ),
                                if (i.technicien?.telephone != null)
                                  Text(i.technicien!.telephone!, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: AppTheme.bgSurface,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: AppTheme.border),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.calendar_today_outlined, color: AppTheme.textMuted, size: 16),
                            const SizedBox(width: 8),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text('Date estimée', style: TextStyle(color: AppTheme.textMuted, fontSize: 10, fontWeight: FontWeight.w700)),
                                Text(
                                  i.dateFinPrevue != null
                                      ? DateFormat('dd MMMM yyyy', 'fr_FR').format(i.dateFinPrevue!)
                                      : 'Non définie',
                                  style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13, fontWeight: FontWeight.w700),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      SizedBox(
                        width: double.infinity,
                        child: OutlinedButton.icon(
                          onPressed: _savingAdmin ? null : () async {
                            final ok = await showDialog<bool>(
                              context: context,
                              builder: (_) => AlertDialog(
                                backgroundColor: AppTheme.bgCard,
                                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                                title: const Text('Révoquer la mission ?', style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w700)),
                                content: const Text('Le technicien sera désassigné et la mission repassera en "Nouvelle".', style: TextStyle(color: AppTheme.textSecondary)),
                                actions: [
                                  TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
                                  ElevatedButton(onPressed: () => Navigator.pop(context, true), style: ElevatedButton.styleFrom(backgroundColor: AppTheme.danger), child: const Text('Révoquer', style: TextStyle(color: Colors.white))),
                                ],
                              ),
                            );
                            if (ok == true) {
                              setState(() { _selectedTechId = null; _adminStatut = 'nouvelle'; _adminDateFinPrevue = null; });
                              await _saveAdminUpdates();
                            }
                          },
                          icon: const Icon(Icons.delete_outline, size: 16),
                          label: const Text('Révoquer la mission', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12)),
                          style: OutlinedButton.styleFrom(
                            foregroundColor: AppTheme.danger,
                            side: BorderSide(color: AppTheme.danger.withValues(alpha: 0.5)),
                            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                            padding: const EdgeInsets.symmetric(vertical: 12),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
              const SizedBox(height: 12),
            ],

            // Rapport technique
            if (i.rapportTechnique != null) ...[
              AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Row(children: [
                      Icon(Icons.assignment_turned_in_outlined, color: AppTheme.success, size: 18),
                      SizedBox(width: 8),
                      Text('Rapport technique',
                          style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w600, fontSize: 15)),
                    ]),
                    const SizedBox(height: 10),
                    Text(i.rapportTechnique!,
                        style: const TextStyle(color: AppTheme.textSecondary, fontSize: 14)),
                  ],
                ),
              ),
              const SizedBox(height: 12),
            ],

            // Clôture (technicien sur mission en cours)
            if ((isTech || isAdmin) && (i.statut == 'en_cours' || i.statut == 'assignee')) ...[
              AppCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Clôturer l\'intervention',
                        style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w600, fontSize: 15)),
                    const SizedBox(height: 12),
                    AppTextField(
                      label: 'Rapport technique *',
                      controller: _rapportCtrl,
                      maxLines: 5,
                      prefixIcon: Icons.description_outlined,
                      hint: 'Décrivez les travaux effectués...',
                    ),
                    const SizedBox(height: 12),
                    PrimaryButton(
                      label: 'Clôturer',
                      onPressed: _cloturer,
                      loading: _cloturing,
                      icon: Icons.check_circle_outline,
                      color: AppTheme.success,
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }

  Widget _infoRow(IconData icon, String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 16, color: AppTheme.textMuted),
          const SizedBox(width: 8),
          SizedBox(
            width: 90,
            child: Text(label, style: const TextStyle(color: AppTheme.textMuted, fontSize: 13)),
          ),
          Expanded(
            child: Text(value,
                style: const TextStyle(color: AppTheme.textPrimary, fontSize: 13, fontWeight: FontWeight.w500)),
          ),
        ],
      ),
    );
  }
}
