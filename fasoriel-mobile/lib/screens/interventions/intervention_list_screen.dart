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
import 'intervention_detail_screen.dart';

// ============================================================
// intervention_list_screen.dart — Liste des interventions (style Web)
// ============================================================

class InterventionListScreen extends StatefulWidget {
  final bool isTechView;
  final Widget? drawer;

  const InterventionListScreen({
    super.key,
    this.isTechView = false,
    this.drawer,
  });

  @override
  State<InterventionListScreen> createState() => _InterventionListScreenState();
}

class _InterventionListScreenState extends State<InterventionListScreen> {
  final _scrollCtrl = ScrollController();
  String? _selectedStatut;
  final _searchCtrl = TextEditingController();
  String _searchQuery = '';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = context.read<InterventionProvider>();
      provider.setFilter(statut: null);
      provider.loadInterventions(refresh: true);
    });
    _scrollCtrl.addListener(_onScroll);
  }

  void _onScroll() {
    if (_scrollCtrl.position.pixels >= _scrollCtrl.position.maxScrollExtent - 200) {
      context.read<InterventionProvider>().loadInterventions();
    }
  }

  @override
  void dispose() {
    _scrollCtrl.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _openQuickAssignSheet(InterventionModel item) async {
    List<UserModel> techniciens = [];
    bool loadingTechs = true;
    String? selectedTechId = item.technicienId;
    DateTime? selectedDate = item.dateFinPrevue;
    bool saving = false;

    try {
      final res = await ApiService().getUsers(role: 'technicien');
      final List data = res['users'] ?? [];
      techniciens = data.map((j) => UserModel.fromJson(j)).toList();
      loadingTechs = false;
    } catch (_) {
      loadingTechs = false;
    }

    if (!mounted) return;

    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (context, setModalState) {
          final dateStr = selectedDate != null
              ? DateFormat('dd MMMM yyyy', 'fr_FR').format(selectedDate!)
              : 'Non définie';

          return Padding(
            padding: EdgeInsets.fromLTRB(
              20, 20, 20,
              MediaQuery.of(context).viewInsets.bottom + 20,
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Assignation rapide',
                    style: TextStyle(
                        color: AppTheme.textPrimary,
                        fontSize: 18,
                        fontWeight: FontWeight.bold)),
                const SizedBox(height: 6),
                const Text('Assignez un technicien et définissez la date de fin prévue.',
                    style: TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                const SizedBox(height: 20),
                if (loadingTechs)
                  const Center(child: Padding(
                    padding: EdgeInsets.all(20),
                    child: CircularProgressIndicator(color: AppTheme.primary),
                  ))
                else ...[
                  DropdownButtonFormField<String?>(
                    dropdownColor: AppTheme.bgCard,
                    initialValue: selectedTechId,
                    items: [
                      const DropdownMenuItem<String?>(
                        value: null,
                        child: Text('Aucun technicien',
                            style: TextStyle(color: AppTheme.textPrimary)),
                      ),
                      ...techniciens.map((t) => DropdownMenuItem<String?>(
                        value: t.id,
                        child: Text(t.fullName,
                            style: const TextStyle(color: AppTheme.textPrimary)),
                      )),
                    ],
                    onChanged: (v) => setModalState(() => selectedTechId = v),
                    decoration: const InputDecoration(labelText: 'Technicien'),
                  ),
                  const SizedBox(height: 16),
                  InkWell(
                    onTap: () async {
                      final picked = await showDatePicker(
                        context: context,
                        initialDate: selectedDate ?? DateTime.now().add(const Duration(days: 1)),
                        firstDate: DateTime.now(),
                        lastDate: DateTime.now().add(const Duration(days: 365)),
                      );
                      if (picked != null) setModalState(() => selectedDate = picked);
                    },
                    borderRadius: AppTheme.radiusMedium,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                      decoration: BoxDecoration(
                        color: AppTheme.bgSurface,
                        borderRadius: AppTheme.radiusMedium,
                        border: Border.all(color: AppTheme.border),
                      ),
                      child: Row(
                        children: [
                          const Icon(Icons.calendar_today, color: AppTheme.primary, size: 20),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                const Text('Date de fin prévue',
                                    style: TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                                const SizedBox(height: 2),
                                Text(dateStr,
                                    style: const TextStyle(
                                        color: AppTheme.textPrimary,
                                        fontSize: 14,
                                        fontWeight: FontWeight.w600)),
                              ],
                            ),
                          ),
                          const Icon(Icons.chevron_right, color: AppTheme.textMuted),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  PrimaryButton(
                    label: 'Assigner la mission',
                    loading: saving,
                    onPressed: () async {
                      setModalState(() => saving = true);
                      final navigator = Navigator.of(ctx);
                      try {
                        await ApiService().updateIntervention(item.id, {
                          'technicien_id': selectedTechId,
                          'statut': selectedTechId != null ? 'en_cours' : 'nouvelle',
                          'date_fin_prevue': selectedDate?.toIso8601String(),
                        });
                        navigator.pop(true);
                      } catch (_) {
                        setModalState(() => saving = false);
                      }
                    },
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );

    if (result == true && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Intervention mise à jour avec succès'),
        backgroundColor: AppTheme.success,
        behavior: SnackBarBehavior.floating,
      ));
      context.read<InterventionProvider>().loadInterventions(refresh: true);
    }
  }

  Future<void> _openDevisSheet(InterventionModel item) async {
    final montantCtrl = TextEditingController();
    final descCtrl = TextEditingController();

    final ok = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (_, setModal) => Padding(
          padding: EdgeInsets.fromLTRB(
              20, 24, 20, MediaQuery.of(ctx).viewInsets.bottom + 24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 42,
                    height: 42,
                    decoration: BoxDecoration(
                      color: AppTheme.success.withValues(alpha: 0.12),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: const Icon(Icons.description_outlined,
                        color: AppTheme.success, size: 22),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Envoyer un devis',
                          style: TextStyle(
                              color: AppTheme.textPrimary,
                              fontSize: 17,
                              fontWeight: FontWeight.w700),
                        ),
                        Text(
                          item.titre,
                          style: const TextStyle(
                              color: AppTheme.textSecondary, fontSize: 12),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              AppTextField(
                label: 'Montant total (FCFA)',
                controller: montantCtrl,
                keyboardType: TextInputType.number,
                prefixIcon: Icons.attach_money,
              ),
              const SizedBox(height: 12),
              AppTextField(
                label: 'Description (optionnel)',
                controller: descCtrl,
                maxLines: 3,
              ),
              const SizedBox(height: 20),
              PrimaryButton(
                label: 'Envoyer le devis',
                icon: Icons.send_rounded,
                onPressed: () => Navigator.pop(ctx, true),
              ),
              const SizedBox(height: 8),
            ],
          ),
        ),
      ),
    );

    if (ok == true && mounted) {
      final montant = double.tryParse(montantCtrl.text.trim());
      if (montant == null || montant <= 0) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Veuillez saisir un montant valide'),
          backgroundColor: AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
        return;
      }
      try {
        await ApiService().createDevis({
          'intervention_id': item.id,
          'montant_total': montant,
          'description': descCtrl.text.trim(),
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('Devis envoyé avec succès'),
            backgroundColor: AppTheme.success,
            behavior: SnackBarBehavior.floating,
          ));
          context.read<InterventionProvider>().loadInterventions(refresh: true);
        }
      } on ApiException catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text(e.message),
            backgroundColor: AppTheme.danger,
            behavior: SnackBarBehavior.floating,
          ));
        }
      }
    }
  }

  Color _statutColor(String statut) {
    switch (statut) {
      case 'nouvelle': return const Color(0xFFEA580C);
      case 'devis_envoye': return const Color(0xFF2563EB);
      case 'en_attente':
      case 'assignee':
      case 'en_cours': return const Color(0xFF7C3AED);
      case 'terminee': return AppTheme.success;
      case 'annulee': return AppTheme.danger;
      default: return AppTheme.textMuted;
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<InterventionProvider>();
    final auth = context.watch<AuthProvider>();
    final isAdmin = auth.isAdmin;

    final items = provider.interventions.where((i) {
      if (_selectedStatut != null) {
        if (_selectedStatut == 'en_cours') {
          if (i.statut != 'en_cours' && i.statut != 'en_attente' && i.statut != 'assignee') {
            return false;
          }
        } else if (i.statut != _selectedStatut) {
          return false;
        }
      }
      if (_searchQuery.isEmpty) return true;
      final q = _searchQuery.toLowerCase();
      return i.titre.toLowerCase().contains(q) ||
          (i.adresse?.toLowerCase().contains(q) ?? false);
    }).toList();

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      drawer: widget.drawer,
      appBar: AppBar(
        title: Text(widget.isTechView ? 'Mes missions' : 'Mes Interventions'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => provider.loadInterventions(refresh: true),
          ),
        ],
      ),
      body: Column(
        children: [
          // ── Header stats card (comme le web) ──
          Container(
            margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: AppTheme.bgCard,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppTheme.border),
            ),
            child: Row(
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: AppTheme.primary.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(Icons.access_time_rounded,
                      size: 18, color: AppTheme.primary),
                ),
                const SizedBox(width: 12),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('ACTIVES',
                        style: TextStyle(
                            color: AppTheme.textMuted,
                            fontSize: 9,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 1.2)),
                    Text(
                      '${items.where((i) => i.statut != 'terminee' && i.statut != 'annulee').length}',
                      style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontSize: 18,
                          fontWeight: FontWeight.w900),
                    ),
                  ],
                ),
                const Spacer(),
                Text(
                  'Suivez l\'état de vos demandes',
                  style: TextStyle(color: AppTheme.textMuted, fontSize: 11),
                ),
              ],
            ),
          ),

          // ── Filtres ──
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            physics: const BouncingScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(16, 10, 16, 8),
            child: Row(
              children: [
                _filterChip('Tous', null),
                _filterChip('Nouvelle', 'nouvelle'),
                _filterChip('Devis envoyé', 'devis_envoye'),
                _filterChip('En cours', 'en_cours'),
                _filterChip('Terminée', 'terminee'),
                _filterChip('Annulée', 'annulee'),
              ],
            ),
          ),

          // ── Search (tech only) ──
          if (widget.isTechView)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
              child: AppTextField(
                label: 'Rechercher une mission...',
                controller: _searchCtrl,
                prefixIcon: Icons.search,
                onChanged: (v) => setState(() => _searchQuery = v),
              ),
            ),

          // ── Liste ──
          Expanded(
            child: RefreshIndicator(
              color: AppTheme.primary,
              onRefresh: () => provider.loadInterventions(refresh: true),
              child: provider.error != null && items.isEmpty
                  ? ListView(
                      children: [
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 40, horizontal: 20),
                          child: Center(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Container(
                                  padding: const EdgeInsets.all(20),
                                  decoration: BoxDecoration(
                                    color: AppTheme.danger.withValues(alpha: 0.1),
                                    shape: BoxShape.circle,
                                  ),
                                  child: const Icon(Icons.error_outline, size: 48, color: AppTheme.danger),
                                ),
                                const SizedBox(height: 20),
                                Text(
                                  provider.error!,
                                  textAlign: TextAlign.center,
                                  style: const TextStyle(
                                      color: AppTheme.textPrimary,
                                      fontSize: 16,
                                      fontWeight: FontWeight.w600),
                                ),
                                const SizedBox(height: 20),
                                PrimaryButton(
                                  label: 'Réessayer',
                                  icon: Icons.refresh_rounded,
                                  onPressed: () => provider.loadInterventions(refresh: true),
                                  width: 180,
                                ),
                              ],
                            ),
                          ),
                        ),
                      ],
                    )
                  : items.isEmpty && !provider.loading
                      ? ListView(children: [
                          EmptyState(
                            message: widget.isTechView
                                ? 'Aucune mission assignée'
                                : 'Aucune intervention',
                            subtitle: widget.isTechView
                                ? 'Vous serez notifié lors d\'une assignation'
                                : 'Appuyez sur + pour créer une demande',
                            icon: Icons.build_circle_outlined,
                          ),
                        ])
                      : ListView.separated(
                      controller: _scrollCtrl,
                      padding: const EdgeInsets.all(16),
                      itemCount: items.length + (provider.hasMore ? 1 : 0),
                      separatorBuilder: (_, _) => const SizedBox(height: 12),
                      itemBuilder: (context, index) {
                        if (index == items.length) {
                          return const Center(
                              child: Padding(
                            padding: EdgeInsets.all(16),
                            child: CircularProgressIndicator(
                                color: AppTheme.primary),
                          ));
                        }
                        final item = items[index];
                        return _WebStyleInterventionCard(
                          item: item,
                          statutColor: _statutColor(item.statut),
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) =>
                                  InterventionDetailScreen(id: item.id),
                            ),
                          ),
                          onChat: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => InterventionChatScreen(
                                  interventionId: item.id),
                            ),
                          ),
                          onAssign: isAdmin && !widget.isTechView
                              ? () => _openQuickAssignSheet(item)
                              : null,
                          onDevis: isAdmin && !widget.isTechView
                              ? () => _openDevisSheet(item)
                              : null,
                        );
                      },
                    ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _filterChip(String label, String? value) {
    final selected = _selectedStatut == value;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: InkWell(
        onTap: () {
          setState(() => _selectedStatut = value);
        },
        borderRadius: BorderRadius.circular(20),
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(
            color: selected ? AppTheme.primary : AppTheme.bgCard,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
                color: selected ? AppTheme.primary : AppTheme.border),
          ),
          child: Text(
            label,
            style: TextStyle(
              color: selected ? Colors.white : AppTheme.textSecondary,
              fontSize: 12,
              fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
            ),
          ),
        ),
      ),
    );
  }
}

// ── Carte d'intervention style Web ──
class _WebStyleInterventionCard extends StatelessWidget {
  final InterventionModel item;
  final Color statutColor;
  final VoidCallback onTap;
  final VoidCallback onChat;
  final VoidCallback? onAssign;
  final VoidCallback? onDevis;

  const _WebStyleInterventionCard({
    required this.item,
    required this.statutColor,
    required this.onTap,
    required this.onChat,
    this.onAssign,
    this.onDevis,
  });

  String get _statutLabel => AppConstants.statutIntervention[item.statut] ?? item.statut;

  bool get _devisEnvoye {
    final s = item.statut;
    return s == 'devis_envoye' || s == 'en_cours' || s == 'terminee' || s == 'annulee';
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(
          color: AppTheme.bgCard,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: AppTheme.border),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.05),
              blurRadius: 10,
              offset: const Offset(0, 3),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // ── Ligne 1: Icône + titre + statut ──
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 46,
                  height: 46,
                  decoration: BoxDecoration(
                    color: statutColor.withValues(alpha: 0.12),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: Icon(Icons.build_rounded,
                      size: 22, color: statutColor),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.titre,
                        style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        DateFormat('dd/MM/yyyy', 'fr_FR').format(item.createdAt),
                        style: TextStyle(
                          color: AppTheme.textMuted,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                // Statut pill
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: statutColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                        color: statutColor.withValues(alpha: 0.3)),
                  ),
                  child: Text(
                    _statutLabel,
                    style: TextStyle(
                      color: statutColor,
                      fontSize: 10,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 0.3,
                    ),
                  ),
                ),
              ],
            ),

            // ── Description ──
            if (item.description != null && item.description!.isNotEmpty) ...[
              const SizedBox(height: 10),
              Text(
                item.description!,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                  color: AppTheme.textSecondary,
                  fontSize: 13,
                  height: 1.4,
                ),
              ),
            ],

            const SizedBox(height: 12),
            const Divider(color: AppTheme.border, height: 1),
            const SizedBox(height: 10),

            // ── Adresse + Tech ──
            Wrap(
              spacing: 16,
              runSpacing: 6,
              children: [
                if (item.adresse != null)
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      const Icon(Icons.location_on_outlined,
                          size: 13, color: AppTheme.textMuted),
                      const SizedBox(width: 4),
                      ConstrainedBox(
                        constraints: BoxConstraints(
                            maxWidth: MediaQuery.of(context).size.width * 0.45),
                        child: Text(
                          item.adresse!,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: const TextStyle(
                              color: AppTheme.textMuted,
                              fontSize: 11,
                              fontWeight: FontWeight.w700),
                        ),
                      ),
                    ],
                  ),
                if (item.technicien != null)
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 18,
                        height: 18,
                        decoration: BoxDecoration(
                          color: AppTheme.primary.withValues(alpha: 0.2),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.person, size: 11, color: AppTheme.primary),
                      ),
                      const SizedBox(width: 5),
                      Text(
                        'Expert : ${item.technicien!.prenom ?? item.technicien!.nom}',
                        style: const TextStyle(
                            color: AppTheme.primary,
                            fontSize: 11,
                            fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
              ],
            ),

            const SizedBox(height: 12),

            // ── Actions ──
            Row(
              children: [
                if (onAssign != null)
                  TextButton.icon(
                    onPressed: onAssign,
                    icon: const Icon(Icons.assignment_ind_outlined,
                        size: 15, color: AppTheme.info),
                    label: Text(
                      item.technicienId != null ? 'Réassigner' : 'Assigner',
                      style: const TextStyle(
                          color: AppTheme.info,
                          fontSize: 12,
                          fontWeight: FontWeight.w700),
                    ),
                  ),
                const Spacer(),
                TextButton.icon(
                  onPressed: onTap,
                  icon: const Icon(Icons.info_outline, size: 15),
                  label: const Text('Détails',
                      style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700)),
                  style: TextButton.styleFrom(foregroundColor: AppTheme.primary),
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: _devisEnvoye ? onChat : onDevis,
                  child: Container(
                    padding:
                        const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: _devisEnvoye ? AppTheme.primary : AppTheme.success,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Icon(
                          _devisEnvoye
                              ? Icons.chat_bubble_outline_rounded
                              : Icons.description_outlined,
                          size: 14,
                          color: Colors.white,
                        ),
                        const SizedBox(width: 5),
                        Text(
                          _devisEnvoye ? 'Chat' : 'Devis',
                          style: const TextStyle(
                              color: Colors.white,
                              fontSize: 12,
                              fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
