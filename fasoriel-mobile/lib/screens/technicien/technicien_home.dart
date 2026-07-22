import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../api/api_service.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../providers/intervention_provider.dart';
import '../../providers/other_providers.dart';
import '../../utils/app_theme.dart';
import '../../utils/constants.dart';
import '../../widgets/widgets.dart';
import '../chat/direct_chat_screen.dart';
import '../shared/notifications_screen.dart';
import '../shared/profile_screen.dart';

// ============================================================
// technicien_home.dart — Espace Technicien complet (aligné Web)
// 3 onglets : Mes Missions | Historique | Chat Admin
// ============================================================

class TechnicienHome extends StatefulWidget {
  const TechnicienHome({super.key});

  @override
  State<TechnicienHome> createState() => _TechnicienHomeState();
}

class _TechnicienHomeState extends State<TechnicienHome> {
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = context.read<InterventionProvider>();
      provider.setFilter(statut: null);
      provider.loadInterventions(refresh: true);
      final notifProvider = context.read<NotificationProvider>();
      notifProvider.loadNotifications();
      notifProvider.startAutoRefresh();
    });
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      const _MesMissionsPage(),
      const _HistoriqueMissionsPage(),
      const DirectChatScreen(),
    ];

    return Scaffold(
      body: IndexedStack(index: _currentIndex, children: pages),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          color: AppTheme.bgCard,
          border: Border(top: BorderSide(color: AppTheme.border, width: 1)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.06),
              blurRadius: 20,
              offset: const Offset(0, -4),
            ),
          ],
        ),
        child: BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (i) => setState(() => _currentIndex = i),
          type: BottomNavigationBarType.fixed,
          backgroundColor: Colors.transparent,
          elevation: 0,
          items: [
            const BottomNavigationBarItem(
              icon: Icon(Icons.engineering_outlined),
              activeIcon: Icon(Icons.engineering),
              label: 'Mes missions',
            ),
            const BottomNavigationBarItem(
              icon: Icon(Icons.history_outlined),
              activeIcon: Icon(Icons.history),
              label: 'Historique',
            ),
            BottomNavigationBarItem(
              icon: const Icon(Icons.chat_bubble_outline),
              activeIcon: const Icon(Icons.chat_bubble),
              label: 'Chat Admin',
            ),
          ],
        ),
      ),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// PAGE 1 — MES MISSIONS (missions actives assignées à moi)
// ──────────────────────────────────────────────────────────────
class _MesMissionsPage extends StatefulWidget {
  const _MesMissionsPage();

  @override
  State<_MesMissionsPage> createState() => _MesMissionsPageState();
}

class _MesMissionsPageState extends State<_MesMissionsPage> {
  final _searchCtrl = TextEditingController();
  String _searchQuery = '';

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<InterventionProvider>();
    final auth = context.watch<AuthProvider>();
    final notifs = context.watch<NotificationProvider>();
    final myId = auth.user?.id;

    // Filtrer : uniquement mes missions, pas terminées ni annulées
    final missions = provider.interventions.where((i) {
      if (i.technicienId != myId) return false;
      if (i.statut == 'terminee' || i.statut == 'annulee') return false;
      if (_searchQuery.isNotEmpty) {
        final q = _searchQuery.toLowerCase();
        return i.titre.toLowerCase().contains(q) ||
            (i.adresse?.toLowerCase().contains(q) ?? false);
      }
      return true;
    }).toList();

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      body: CustomScrollView(
        slivers: [
          // ── Header (comme web) ──
          SliverAppBar(
            expandedHeight: 150,
            pinned: true,
            automaticallyImplyLeading: false,
            backgroundColor: AppTheme.bgCard,
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: const BoxDecoration(gradient: AppTheme.headerGradient),
                padding: const EdgeInsets.fromLTRB(20, 56, 20, 16),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.end,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            gradient: AppTheme.primaryGradient,
                            borderRadius: AppTheme.radiusMedium,
                            boxShadow: AppTheme.primaryShadow,
                          ),
                          child: const Icon(Icons.engineering, color: Colors.white, size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Technicien', style: TextStyle(color: AppTheme.primary, fontSize: 11, fontWeight: FontWeight.w700)),
                              Text(
                                auth.user?.fullName ?? 'Mon espace',
                                style: const TextStyle(color: AppTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w800),
                              ),
                            ],
                          ),
                        ),
                        Stack(children: [
                          IconButton(
                            icon: const Icon(Icons.notifications_outlined, color: AppTheme.textPrimary),
                            onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
                          ),
                          if (notifs.unreadCount > 0)
                            Positioned(
                              right: 8, top: 8,
                              child: Container(
                                width: 14, height: 14,
                                decoration: const BoxDecoration(color: AppTheme.danger, shape: BoxShape.circle),
                                child: Center(child: Text('${notifs.unreadCount}', style: const TextStyle(color: Colors.white, fontSize: 8, fontWeight: FontWeight.w900))),
                              ),
                            ),
                        ]),
                        IconButton(
                          icon: const Icon(Icons.person_outline, color: AppTheme.textPrimary),
                          onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ProfileScreen())),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            title: const Text('Missions Actuelles', style: TextStyle(fontSize: 16)),
          ),

          SliverToBoxAdapter(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // ── Subtitle + Search ──
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 20, 20, 4),
                  child: Text(
                    'Gérez vos interventions en cours sur le terrain.',
                    style: TextStyle(color: AppTheme.textSecondary, fontSize: 13),
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 10, 16, 16),
                  child: AppTextField(
                    label: 'Rechercher une mission...',
                    controller: _searchCtrl,
                    prefixIcon: Icons.search_rounded,
                    onChanged: (v) => setState(() => _searchQuery = v),
                  ),
                ),
              ],
            ),
          ),

          // ── Liste des missions ──
          if (provider.loading && missions.isEmpty)
            const SliverFillRemaining(
              child: Center(child: CircularProgressIndicator(color: AppTheme.primary)),
            )
          else if (missions.isEmpty)
            SliverFillRemaining(
              child: EmptyState(
                message: 'Aucune mission pour le moment',
                subtitle: 'Reposez-vous ou vérifiez vos messages.',
                icon: Icons.engineering_outlined,
              ),
            )
          else
          SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, idx) => Padding(
                    padding: const EdgeInsets.only(bottom: 16),
                    child: _MissionCard(
                      mission: missions[idx],
                      onDetails: () => _showDetailsModal(missions[idx]),
                      onCloturer: () => _showCloturerModal(missions[idx]),
                    ),
                  ),
                  childCount: missions.length,
                ),
              ),
            ),
        ],
      ),
    );
  }

  // ── Modal Détails & Itinéraire ──
  void _showDetailsModal(InterventionModel m) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _DetailsItineraireSheet(
        mission: m,
        onCloturer: () {
          Navigator.pop(context);
          _showCloturerModal(m);
        },
      ),
    );
  }

  // ── Modal Clôturer ──
  void _showCloturerModal(InterventionModel m) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _CloturerSheet(
        mission: m,
        onSuccess: () {
          context.read<InterventionProvider>().loadInterventions(refresh: true);
          ScaffoldMessenger.of(context).showSnackBar(
            const SnackBar(
              content: Text('Rapport envoyé et mission terminée !'),
              backgroundColor: AppTheme.success,
              behavior: SnackBarBehavior.floating,
            ),
          );
        },
      ),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// PAGE 2 — HISTORIQUE DES MISSIONS (terminées)
// ──────────────────────────────────────────────────────────────
class _HistoriqueMissionsPage extends StatelessWidget {
  const _HistoriqueMissionsPage();

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<InterventionProvider>();
    final auth = context.watch<AuthProvider>();
    final myId = auth.user?.id;

    final done = provider.interventions
        .where((i) => i.technicienId == myId && i.statut == 'terminee')
        .toList();

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      appBar: AppBar(
        title: const Text('Historique des Missions'),
        automaticallyImplyLeading: false,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => context.read<InterventionProvider>().loadInterventions(refresh: true),
          ),
        ],
      ),
      body: provider.loading && done.isEmpty
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
          : done.isEmpty
              ? const EmptyState(
                  message: 'Aucune archive',
                  subtitle: 'Vos missions terminées apparaîtront ici.',
                  icon: Icons.history_outlined,
                )
              : RefreshIndicator(
                  color: AppTheme.primary,
                  onRefresh: () => context.read<InterventionProvider>().loadInterventions(refresh: true),
                  child: ListView.separated(
            padding: const EdgeInsets.all(16),
                    itemCount: done.length,
                    separatorBuilder: (_, i) => const SizedBox(height: 14),
                    itemBuilder: (ctx, idx) => _HistoriqueCard(
                      mission: done[idx],
                      onDetails: () => _showArchiveModal(ctx, done[idx]),
                    ),
                  ),
                ),
    );
  }

  void _showArchiveModal(BuildContext context, InterventionModel m) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ArchiveDetailSheet(mission: m),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// WIDGETS — Carte de mission active
// ──────────────────────────────────────────────────────────────
class _MissionCard extends StatelessWidget {
  final InterventionModel mission;
  final VoidCallback onDetails;
  final VoidCallback onCloturer;

  const _MissionCard({
    required this.mission,
    required this.onDetails,
    required this.onCloturer,
  });

  Color get _statutColor {
    switch (mission.statut) {
      case 'nouvelle': return const Color(0xFFEA580C);
      case 'devis_envoye': return const Color(0xFF2563EB);
      case 'en_cours': return const Color(0xFF7C3AED);
      default: return AppTheme.textMuted;
    }
  }

  String get _statutLabel => AppConstants.statutIntervention[mission.statut] ?? mission.statut;

  @override
  Widget build(BuildContext context) {
    final bool hasEcheance = mission.dateFinPrevue != null;
    final dfmt = DateFormat('dd/MM/yyyy', 'fr_FR');

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: AppTheme.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.05),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // ── ID + Statut ──
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: AppTheme.primary.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: AppTheme.primary.withValues(alpha: 0.2)),
                  ),
                  child: Text(
                    '#${mission.id.substring(0, 8)}',
                    style: const TextStyle(
                      color: AppTheme.primary,
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.5,
                    ),
                  ),
                ),
                const Spacer(),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                  decoration: BoxDecoration(
                    color: _statutColor.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: _statutColor.withValues(alpha: 0.25)),
                  ),
                  child: Text(
                    _statutLabel,
                    style: TextStyle(
                      color: _statutColor,
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 0.3,
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 14),

            // ── Titre ──
            Text(
              mission.titre,
              style: const TextStyle(
                color: AppTheme.textPrimary,
                fontSize: 18,
                fontWeight: FontWeight.w900,
              ),
            ),

            const SizedBox(height: 12),

            // ── Méta ──
            if (mission.adresse != null)
              _metaRow(
                icon: Icons.location_on_outlined,
                text: mission.adresse!,
                iconColor: AppTheme.textMuted,
              ),
            const SizedBox(height: 6),
            _metaRow(
              icon: Icons.calendar_today_outlined,
              text: dfmt.format(mission.createdAt),
              iconColor: AppTheme.textMuted,
            ),
            if (hasEcheance) ...[
              const SizedBox(height: 6),
              _metaRow(
                icon: Icons.access_time_rounded,
                text: 'Échéance : ${dfmt.format(mission.dateFinPrevue!)}',
                iconColor: AppTheme.danger,
                textColor: AppTheme.danger,
                bold: true,
              ),
            ],

            const SizedBox(height: 16),
            const Divider(color: AppTheme.border, height: 1),
            const SizedBox(height: 14),

            // ── Actions ──
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: onDetails,
                    style: OutlinedButton.styleFrom(
                      foregroundColor: AppTheme.primary,
                      side: BorderSide(color: AppTheme.primary.withValues(alpha: 0.4)),
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                    ),
                    child: const Text(
                      'Détails & Itinéraire',
                      style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: ElevatedButton(
                    onPressed: onCloturer,
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppTheme.textPrimary,
                      foregroundColor: Colors.white,
                      elevation: 0,
                      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                      padding: const EdgeInsets.symmetric(vertical: 13),
                    ),
                    child: const Text(
                      'Clôturer',
                      style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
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

  Widget _metaRow({
    required IconData icon,
    required String text,
    Color? iconColor,
    Color? textColor,
    bool bold = false,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 16, color: iconColor ?? AppTheme.textMuted),
        const SizedBox(width: 6),
        Expanded(
          child: Text(
            text,
            style: TextStyle(
              color: textColor ?? AppTheme.textSecondary,
              fontSize: 13,
              fontWeight: bold ? FontWeight.w800 : FontWeight.w500,
            ),
          ),
        ),
      ],
    );
  }
}

// ──────────────────────────────────────────────────────────────
// WIDGETS — Carte historique
// ──────────────────────────────────────────────────────────────
class _HistoriqueCard extends StatelessWidget {
  final InterventionModel mission;
  final VoidCallback onDetails;

  const _HistoriqueCard({required this.mission, required this.onDetails});

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: AppTheme.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.04),
            blurRadius: 12,
            offset: const Offset(0, 3),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(18),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: AppTheme.success.withValues(alpha: 0.1),
                    borderRadius: BorderRadius.circular(14),
                  ),
                  child: const Icon(Icons.check_circle_outline_rounded, color: AppTheme.success, size: 22),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        mission.titre,
                        style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      Text(
                        'Complétée le ${DateFormat('dd/MM/yyyy', 'fr_FR').format(mission.dateCloture ?? mission.createdAt)}',
                        style: const TextStyle(color: AppTheme.textMuted, fontSize: 11, fontWeight: FontWeight.w700),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            if (mission.rapportTechnique != null && mission.rapportTechnique!.isNotEmpty) ...[
              const SizedBox(height: 14),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: AppTheme.bgSurface,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: AppTheme.border),
                ),
                child: Text(
                  mission.rapportTechnique!,
                  maxLines: 3,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13, height: 1.4),
                ),
              ),
            ],
            const SizedBox(height: 14),
            SizedBox(
              width: double.infinity,
              child: OutlinedButton(
                onPressed: onDetails,
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppTheme.textMuted,
                  side: const BorderSide(color: AppTheme.border),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                  padding: const EdgeInsets.symmetric(vertical: 10),
                ),
                child: const Text(
                  'Consulter Détails',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 12),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// BOTTOM SHEET — Détails & Itinéraire
// ──────────────────────────────────────────────────────────────
class _DetailsItineraireSheet extends StatelessWidget {
  final InterventionModel mission;
  final VoidCallback onCloturer;

  const _DetailsItineraireSheet({required this.mission, required this.onCloturer});

  Future<void> _openMaps() async {
    final lat = mission.latitude;
    final lng = mission.longitude;
    final addr = Uri.encodeComponent(mission.adresse ?? '');
    Uri uri;
    if (lat != null && lng != null) {
      uri = Uri.parse('https://www.google.com/maps/dir/?api=1&destination=$lat,$lng');
    } else {
      uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$addr');
    }
    if (await canLaunchUrl(uri)) {
      await launchUrl(uri, mode: LaunchMode.externalApplication);
    }
  }

  @override
  Widget build(BuildContext context) {
    final client = mission.client;
    final dfmt = DateFormat('dd/MM/yyyy', 'fr_FR');

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.of(context).viewInsets.bottom + 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Handle
          Center(
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 12),
              width: 40, height: 4,
              decoration: BoxDecoration(color: AppTheme.border, borderRadius: BorderRadius.circular(2)),
            ),
          ),

          // Badge "Mots du client"
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: AppTheme.primary.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Text(
              'Mots du client',
              style: TextStyle(color: AppTheme.primary, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.5),
            ),
          ),
          const SizedBox(height: 10),

          Text(
            mission.titre,
            style: const TextStyle(color: AppTheme.textPrimary, fontSize: 20, fontWeight: FontWeight.w900),
          ),
          const SizedBox(height: 10),

          if (mission.description != null && mission.description!.isNotEmpty)
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppTheme.bgSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppTheme.border),
              ),
              child: Text(
                mission.description!,
                style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13, height: 1.5),
              ),
            ),

          const SizedBox(height: 18),

          // ── Infos Client ──
          if (client != null) ...[
            const _SectionLabel(label: 'INFORMATIONS CLIENT'),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppTheme.bgSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppTheme.border),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                  Text(client.fullName,
                      style: const TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 15)),
                  if (client.telephone != null) ...[
                    const SizedBox(height: 4),
                    Text(client.telephone!, style: const TextStyle(color: AppTheme.textMuted, fontSize: 13)),
                  ],
                  if (client.email.isNotEmpty) ...[
                    const SizedBox(height: 2),
                    Text(client.email, style: const TextStyle(color: AppTheme.textMuted, fontSize: 13)),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],

          // ── Lieu ──
          if (mission.adresse != null) ...[
            const _SectionLabel(label: "LIEU DE L'INTERVENTION"),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppTheme.bgSurface,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: AppTheme.border),
              ),
              child: Row(
                children: [
                  const Icon(Icons.location_on_outlined, color: AppTheme.primary, size: 18),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(mission.adresse!, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13)),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],

          // ── Date ──
          if (mission.dateFinPrevue != null) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              decoration: BoxDecoration(
                color: AppTheme.danger.withValues(alpha: 0.06),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.danger.withValues(alpha: 0.2)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.access_time_rounded, color: AppTheme.danger, size: 16),
                  const SizedBox(width: 8),
                  Text(
                    'Échéance : ${dfmt.format(mission.dateFinPrevue!)}',
                    style: const TextStyle(color: AppTheme.danger, fontSize: 13, fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 14),
          ],

          const Divider(color: AppTheme.border),
          const SizedBox(height: 12),

          // ── Boutons ──
          Row(
            children: [
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _openMaps,
                  icon: const Icon(Icons.navigation_rounded, size: 18),
                  label: const Text('Itinéraire', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.primary,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: ElevatedButton(
                  onPressed: onCloturer,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.textPrimary,
                    foregroundColor: Colors.white,
                    elevation: 0,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  child: const Text('Rédiger le rapport', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// BOTTOM SHEET — Clôturer (rapport technique)
// ──────────────────────────────────────────────────────────────
class _CloturerSheet extends StatefulWidget {
  final InterventionModel mission;
  final VoidCallback onSuccess;

  const _CloturerSheet({required this.mission, required this.onSuccess});

  @override
  State<_CloturerSheet> createState() => _CloturerSheetState();
}

class _CloturerSheetState extends State<_CloturerSheet> {
  final _rapportCtrl = TextEditingController();
  bool _submitting = false;

  @override
  void dispose() {
    _rapportCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final rapport = _rapportCtrl.text.trim();
    if (rapport.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Veuillez rédiger un rapport'), backgroundColor: AppTheme.warning),
      );
      return;
    }
    setState(() => _submitting = true);
    try {
      await ApiService().cloturerIntervention(widget.mission.id, rapport);
      if (mounted) {
        Navigator.pop(context);
        widget.onSuccess();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Erreur : $e'), backgroundColor: AppTheme.danger),
        );
      }
    } finally {
      if (mounted) setState(() => _submitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.of(context).viewInsets.bottom + 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Handle
          Center(
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 12),
              width: 40, height: 4,
              decoration: BoxDecoration(color: AppTheme.border, borderRadius: BorderRadius.circular(2)),
            ),
          ),
          const Text(
            'Rapport de fin de mission',
            style: TextStyle(color: AppTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w900),
          ),
          const SizedBox(height: 4),
          Text(
            widget.mission.titre,
            style: const TextStyle(color: AppTheme.textMuted, fontSize: 13),
          ),
          const SizedBox(height: 20),

          const Text(
            'DÉTAILS TECHNIQUES DU TRAVAIL EFFECTUÉ *',
            style: TextStyle(
              color: AppTheme.textMuted,
              fontSize: 10,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.8,
            ),
          ),
          const SizedBox(height: 10),

          TextField(
            controller: _rapportCtrl,
            maxLines: 6,
            style: const TextStyle(color: AppTheme.textPrimary, fontSize: 14),
            decoration: InputDecoration(
              hintText: 'Décrivez précisément les interventions réalisées...',
              hintStyle: const TextStyle(color: AppTheme.textMuted, fontSize: 13),
              filled: true,
              fillColor: AppTheme.bgSurface,
              contentPadding: const EdgeInsets.all(16),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: const BorderSide(color: AppTheme.border),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: const BorderSide(color: AppTheme.border),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: const BorderSide(color: AppTheme.primary, width: 1.5),
              ),
            ),
          ),
          const SizedBox(height: 20),

          PrimaryButton(
            label: 'Valider la fin de mission',
            loading: _submitting,
            onPressed: _submit,
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// BOTTOM SHEET — Détail archive (historique)
// ──────────────────────────────────────────────────────────────
class _ArchiveDetailSheet extends StatelessWidget {
  final InterventionModel mission;
  const _ArchiveDetailSheet({required this.mission});

  @override
  Widget build(BuildContext context) {
    final client = mission.client;


    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.fromLTRB(20, 0, 20, MediaQuery.of(context).viewInsets.bottom + 24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Handle
          Center(
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 12),
              width: 40, height: 4,
              decoration: BoxDecoration(color: AppTheme.border, borderRadius: BorderRadius.circular(2)),
            ),
          ),

          // Badge
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: AppTheme.success.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: const Text(
              'Mission Archivée & Terminée',
              style: TextStyle(color: AppTheme.success, fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 0.5),
            ),
          ),
          const SizedBox(height: 10),

          Text(
            mission.titre,
            style: const TextStyle(color: AppTheme.textPrimary, fontSize: 20, fontWeight: FontWeight.w900),
          ),
          const SizedBox(height: 16),

          // Description
          if (mission.description != null && mission.description!.isNotEmpty) ...[
            const _SectionLabel(label: 'DESCRIPTION DU BESOIN CLIENT'),
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppTheme.bgSurface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.border),
              ),
              child: Text(mission.description!, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13, height: 1.4)),
            ),
            const SizedBox(height: 14),
          ],

          // Rapport technique
          if (mission.rapportTechnique != null && mission.rapportTechnique!.isNotEmpty) ...[
            const _SectionLabel(label: 'VOTRE RAPPORT TECHNIQUE', color: AppTheme.success),
            const SizedBox(height: 8),
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: AppTheme.success.withValues(alpha: 0.05),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.success.withValues(alpha: 0.2)),
              ),
              child: Text(mission.rapportTechnique!, style: const TextStyle(color: AppTheme.success, fontSize: 13, fontWeight: FontWeight.w600, height: 1.4)),
            ),
            const SizedBox(height: 14),
          ],

          // Client info
          if (client != null) ...[
            const _SectionLabel(label: 'INFORMATIONS CLIENT'),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: AppTheme.bgSurface, borderRadius: BorderRadius.circular(12), border: Border.all(color: AppTheme.border)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(client.fullName, style: const TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w700, fontSize: 14)),
                if (client.telephone != null) Text(client.telephone!, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                Text(client.email, style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
              ]),
            ),
            const SizedBox(height: 14),
          ],

          // Lieu
          if (mission.adresse != null) ...[
            const _SectionLabel(label: "LIEU DE L'INTERVENTION"),
            const SizedBox(height: 8),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(color: AppTheme.bgSurface, borderRadius: BorderRadius.circular(12), border: Border.all(color: AppTheme.border)),
              child: Row(children: [
                const Icon(Icons.location_on_outlined, color: AppTheme.primary, size: 16),
                const SizedBox(width: 8),
                Expanded(child: Text(mission.adresse!, style: const TextStyle(color: AppTheme.textSecondary, fontSize: 13))),
              ]),
            ),
            const SizedBox(height: 14),
          ],

          const Divider(color: AppTheme.border),
          const SizedBox(height: 12),

          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              onPressed: () => Navigator.pop(context),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.textPrimary,
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
              child: const Text('Fermer les détails', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
            ),
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

// ──────────────────────────────────────────────────────────────
// Widget utilitaire — label de section
// ──────────────────────────────────────────────────────────────
class _SectionLabel extends StatelessWidget {
  final String label;
  final Color color;
  const _SectionLabel({required this.label, this.color = AppTheme.textMuted});

  @override
  Widget build(BuildContext context) {
    return Text(
      label,
      style: TextStyle(
        color: color,
        fontSize: 10,
        fontWeight: FontWeight.w900,
        letterSpacing: 0.8,
      ),
    );
  }
}
