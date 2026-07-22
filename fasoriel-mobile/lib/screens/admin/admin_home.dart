import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../api/api_service.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../providers/intervention_provider.dart';
import '../../providers/other_providers.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';
import '../interventions/intervention_list_screen.dart';
import '../interventions/intervention_detail_screen.dart';
import '../chat/intervention_chat_screen.dart';
import '../devis/devis_list_screen.dart';
import 'admin_chat_detail_screen.dart';
import 'clients_admin_screen.dart';
import 'services_admin_screen.dart';
import 'settings_admin_screen.dart';
import 'support_chat_admin_screen.dart';
import '../shared/notifications_screen.dart';
import '../shared/profile_screen.dart';

// ============================================================
// admin_home.dart — Espace administrateur complet (aligné Web)
// ============================================================

// Global notifier to control active tab of AdminHome
final ValueNotifier<int> adminHomeTabNotifier = ValueNotifier<int>(0);

class AdminHome extends StatefulWidget {
  const AdminHome({super.key});

  @override
  State<AdminHome> createState() => _AdminHomeState();
}

class _AdminHomeState extends State<AdminHome> {
  int _currentIndex = 0;

  @override
  void initState() {
    super.initState();
    adminHomeTabNotifier.value = 0;
    adminHomeTabNotifier.addListener(_onTabChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<InterventionProvider>().loadInterventions(refresh: true);
      final notifProvider = context.read<NotificationProvider>();
      notifProvider.loadNotifications();
      notifProvider.startAutoRefresh();
    });
  }

  @override
  void dispose() {
    adminHomeTabNotifier.removeListener(_onTabChanged);
    super.dispose();
  }

  void _onTabChanged() {
    if (mounted) {
      setState(() {
        _currentIndex = adminHomeTabNotifier.value;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      _AdminDashboard(
        onNavigateTab: (index) => adminHomeTabNotifier.value = index,
        drawer: const AdminDrawer(currentIndex: 0),
      ),
      const InterventionListScreen(
        drawer: AdminDrawer(currentIndex: 1),
      ),
      const ServicesAdminScreen(
        drawer: AdminDrawer(currentIndex: 2),
      ),
      ClientsAdminScreen(
        drawer: AdminDrawer(currentIndex: 3),
      ),
      const _AdminUsersPage(
        role: 'technicien',
        drawer: AdminDrawer(currentIndex: 4),
      ),
      const DevisListScreen(
        drawer: AdminDrawer(currentIndex: 5),
      ),
      const SupportChatAdminScreen(
        drawer: AdminDrawer(currentIndex: 6),
      ),
      const SettingsAdminScreen(
        drawer: AdminDrawer(currentIndex: 7),
      ),
    ];

    int pageIndexFromBottomIndex(int bottomIndex) {
      switch (bottomIndex) {
        case 0: return 0;
        case 1: return 1;
        case 2: return 5;
        case 3: return 6;
        default: return 0;
      }
    }

    int? bottomIndexFromPageIndex(int pageIndex) {
      switch (pageIndex) {
        case 0: return 0;
        case 1: return 1;
        case 5: return 2;
        case 6: return 3;
        default: return null;
      }
    }

    final bottomIndex = bottomIndexFromPageIndex(_currentIndex);

    return Scaffold(
      body: pages[_currentIndex],
      bottomNavigationBar: bottomIndex == null
          ? null
          : Container(
              decoration: const BoxDecoration(
                border: Border(top: BorderSide(color: AppTheme.border, width: 1)),
              ),
              child: BottomNavigationBar(
                currentIndex: bottomIndex,
                onTap: (i) {
                  final targetPageIndex = pageIndexFromBottomIndex(i);
                  adminHomeTabNotifier.value = targetPageIndex;
                },
                type: BottomNavigationBarType.fixed,
                items: const [
                  BottomNavigationBarItem(
                    icon: Icon(Icons.dashboard_outlined),
                    activeIcon: Icon(Icons.dashboard),
                    label: 'Tableau de bord',
                  ),
                  BottomNavigationBarItem(
                    icon: Icon(Icons.build_circle_outlined),
                    activeIcon: Icon(Icons.build_circle),
                    label: 'Interventions',
                  ),
                  BottomNavigationBarItem(
                    icon: Icon(Icons.request_quote_outlined),
                    activeIcon: Icon(Icons.request_quote),
                    label: 'Devis & Paiements',
                  ),
                  BottomNavigationBarItem(
                    icon: Icon(Icons.chat_bubble_outline),
                    activeIcon: Icon(Icons.chat_bubble),
                    label: 'Messagerie',
                  ),
                ],
              ),
            ),
    );
  }
}

// ── Reusable Admin Sidebar / Drawer ──
class AdminDrawer extends StatelessWidget {
  final int currentIndex;
  const AdminDrawer({super.key, required this.currentIndex});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;

    final pageTitles = [
      'Tableau de bord',
      'Gestion Interventions',
      'Catalogue Services',
      'Clients',
      'Techniciens',
      'Devis & Paiements',
      'Messagerie',
      'Paramètres',
    ];

    final pageIcons = [
      Icons.dashboard_outlined,
      Icons.build_circle_outlined,
      Icons.miscellaneous_services_outlined,
      Icons.people_outlined,
      Icons.engineering_outlined,
      Icons.request_quote_outlined,
      Icons.chat_bubble_outline,
      Icons.settings_outlined,
    ];

    return Drawer(
      backgroundColor: AppTheme.bgCard,
      child: Column(
        children: [
          // Drawer Header with Profile Info
          UserAccountsDrawerHeader(
            decoration: const BoxDecoration(
              gradient: AppTheme.headerGradient,
            ),
            currentAccountPicture: UserAvatar(user: user, size: 64),
            accountName: Text(
              user?.fullName ?? 'Admin',
              style: const TextStyle(
                color: AppTheme.textPrimary,
                fontWeight: FontWeight.bold,
                fontSize: 16,
              ),
            ),
            accountEmail: const Text(
              'Administrateur',
              style: TextStyle(
                color: AppTheme.primary,
                fontWeight: FontWeight.w600,
                fontSize: 12,
              ),
            ),
          ),
          // Navigation Links
          Expanded(
            child: ListView.builder(
              padding: EdgeInsets.zero,
              itemCount: pageTitles.length,
              itemBuilder: (context, index) {
                final isSelected = currentIndex == index;
                return ListTile(
                  leading: Icon(
                    pageIcons[index],
                    color: isSelected ? AppTheme.primary : AppTheme.textMuted,
                  ),
                  title: Text(
                    pageTitles[index],
                    style: TextStyle(
                      color: isSelected ? AppTheme.primary : AppTheme.textPrimary,
                      fontWeight: isSelected ? FontWeight.bold : FontWeight.normal,
                    ),
                  ),
                  selected: isSelected,
                  onTap: () {
                    adminHomeTabNotifier.value = index;
                    Navigator.pop(context); // Close the drawer
                  },
                );
              },
            ),
          ),
          // Logout Section
          const Divider(color: AppTheme.border),
          ListTile(
            leading: const Icon(Icons.logout, color: AppTheme.danger),
            title: const Text(
              'Déconnexion',
              style: TextStyle(color: AppTheme.danger, fontWeight: FontWeight.bold),
            ),
            onTap: () {
              Navigator.pop(context); // Close drawer
              context.read<AuthProvider>().logout();
            },
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}

// ---- Dashboard Admin ----
class _AdminDashboard extends StatefulWidget {
  final void Function(int index) onNavigateTab;
  final Widget? drawer;
  const _AdminDashboard({required this.onNavigateTab, this.drawer});

  @override
  State<_AdminDashboard> createState() => _AdminDashboardState();
}

class _AdminDashboardState extends State<_AdminDashboard> {
  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final interventions = context.watch<InterventionProvider>();
    final notifs = context.watch<NotificationProvider>();

    final total = interventions.interventions.length;
    final enAttente = interventions.interventions
        .where((i) => i.statut == 'nouvelle' || i.statut == 'devis_envoye')
        .length;
    final enCours = interventions.interventions.where((i) => i.statut == 'en_cours').length;
    final terminees = interventions.interventions.where((i) => i.statut == 'terminee').length;

    return Scaffold(
      drawer: widget.drawer,
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            expandedHeight: 160,
            pinned: true,
            backgroundColor: AppTheme.bgCard,
            flexibleSpace: FlexibleSpaceBar(
              background: Container(
                decoration: const BoxDecoration(
                  gradient: AppTheme.headerGradient,
                ),
                padding: const EdgeInsets.fromLTRB(24, 60, 24, 16),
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
                          child: const Icon(Icons.admin_panel_settings, color: Colors.white, size: 26),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text('Administrateur',
                                  style: TextStyle(color: AppTheme.primary, fontSize: 12, fontWeight: FontWeight.w600)),
                              Text(auth.user?.fullName ?? 'Admin',
                                  style: const TextStyle(color: AppTheme.textPrimary, fontSize: 20, fontWeight: FontWeight.w700)),
                            ],
                          ),
                        ),
                        Stack(
                          children: [
                            IconButton(
                              icon: const Icon(Icons.notifications_outlined, color: AppTheme.textPrimary),
                              onPressed: () => Navigator.push(context,
                                  MaterialPageRoute(builder: (_) => const NotificationsScreen())),
                            ),
                            if (notifs.unreadCount > 0)
                              Positioned(
                                right: 8,
                                top: 8,
                                child: Container(
                                  width: 16,
                                  height: 16,
                                  decoration: const BoxDecoration(color: AppTheme.danger, shape: BoxShape.circle),
                                  child: Center(
                                    child: Text(
                                      notifs.unreadCount > 9 ? '9+' : '${notifs.unreadCount}',
                                      style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w700),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                        IconButton(
                          icon: const Icon(Icons.person_outline, color: AppTheme.textPrimary),
                          onPressed: () => Navigator.push(context,
                              MaterialPageRoute(builder: (_) => const ProfileScreen())),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
            title: const Text('Tableau de bord', style: TextStyle(fontSize: 16)),
          ),
          SliverPadding(
            padding: const EdgeInsets.all(16),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                GridView.count(
                  crossAxisCount: 2,
                  crossAxisSpacing: 12,
                  mainAxisSpacing: 12,
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  childAspectRatio: 1.2,
                  children: [
                    StatCard(label: 'Total', value: '$total', icon: Icons.build_circle_outlined, color: AppTheme.primary),
                    StatCard(label: 'En attente', value: '$enAttente', icon: Icons.hourglass_empty, color: AppTheme.warning),
                    StatCard(label: 'En cours', value: '$enCours', icon: Icons.pending_actions, color: AppTheme.info),
                    StatCard(label: 'Terminées', value: '$terminees', icon: Icons.check_circle_outline, color: AppTheme.success),
                  ],
                ),
                const SizedBox(height: 24),
                // Actions rapides
                const SectionHeader(title: 'Actions rapides'),
                const SizedBox(height: 12),
                Row(
                  children: [
                    Expanded(
                      child: _quickAction(
                        icon: Icons.assignment_ind_outlined,
                        label: 'Assigner\ntechnicien',
                        color: AppTheme.info,
                        onTap: () => widget.onNavigateTab(1),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _quickAction(
                        icon: Icons.bar_chart,
                        label: 'Statistiques\nfinances',
                        color: AppTheme.success,
                        onTap: () => widget.onNavigateTab(5), // Mapped to Devis
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: _quickAction(
                        icon: Icons.people_outline,
                        label: 'Gérer\nclients',
                        color: AppTheme.warning,
                        onTap: () => widget.onNavigateTab(3), // Mapped to Clients
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 24),
                SectionHeader(
                  title: 'Interventions récentes',
                  action: 'Voir tout',
                  onAction: () => widget.onNavigateTab(1),
                ),
                const SizedBox(height: 12),
                if (interventions.loading)
                  const Center(child: CircularProgressIndicator(color: AppTheme.primary))
                else if (interventions.interventions.isEmpty)
                  const EmptyState(message: 'Aucune intervention', icon: Icons.build_circle_outlined)
                else
                  ...interventions.interventions.take(5).map((i) => Padding(
                        padding: const EdgeInsets.only(bottom: 10),
                        child: InterventionCard(
                          intervention: i,
                          onTap: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) => InterventionDetailScreen(id: i.id),
                            ),
                          ),
                          onDevis: () => _openDevisSheet(i),
                          onChat: () => Navigator.push(
                            context,
                            MaterialPageRoute(
                              builder: (_) =>
                                  InterventionChatScreen(interventionId: i.id),
                            ),
                          ),
                        ),
                      )),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  Widget _quickAction({
    required IconData icon,
    required String label,
    required Color color,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.1),
          borderRadius: AppTheme.radiusMedium,
          border: Border.all(color: color.withValues(alpha: 0.3)),
        ),
        child: Column(
          children: [
            Icon(icon, color: color, size: 26),
            const SizedBox(height: 8),
            Text(label,
                textAlign: TextAlign.center,
                style: TextStyle(color: color, fontSize: 11, fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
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
            content: Text('Devis envoyé avec succès !'),
            backgroundColor: AppTheme.success,
            behavior: SnackBarBehavior.floating,
          ));
          context
              .read<InterventionProvider>()
              .loadInterventions(refresh: true);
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
}

// ---- Page Utilisateurs Admin (Sépare Clients et Techniciens) ----
class _AdminUsersPage extends StatefulWidget {
  final String role; // 'client' or 'technicien'
  final Widget? drawer;
  const _AdminUsersPage({required this.role, this.drawer});

  @override
  State<_AdminUsersPage> createState() => _AdminUsersPageState();
}

class _AdminUsersPageState extends State<_AdminUsersPage> {
  List<UserModel> _users = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadUsers();
  }

  Future<void> _loadUsers() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService().getUsers(role: widget.role);
      final List data = res['data'] ?? res['users'] ?? [];
      setState(() {
        _users = data.map((j) => UserModel.fromJson(j)).toList();
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _toggleActif(String id) async {
    final user = _users.firstWhere((u) => u.id == id);
    await ApiService().toggleUserActif(id, !user.actif);
    _loadUsers();
  }

  Future<void> _openCreateTechnicienSheet() async {
    final nomCtrl = TextEditingController();
    final prenomCtrl = TextEditingController();
    final emailCtrl = TextEditingController();
    final telCtrl = TextEditingController();
    final specCtrl = TextEditingController();
    final ok = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => Padding(
        padding: EdgeInsets.fromLTRB(
          16,
          16,
          16,
          MediaQuery.of(context).viewInsets.bottom + 16,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'Nouveau technicien',
              style: TextStyle(color: AppTheme.textPrimary, fontSize: 18, fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 12),
            AppTextField(label: 'Nom', controller: nomCtrl),
            const SizedBox(height: 8),
            AppTextField(label: 'Prénom', controller: prenomCtrl),
            const SizedBox(height: 8),
            AppTextField(label: 'Email', controller: emailCtrl, keyboardType: TextInputType.emailAddress),
            const SizedBox(height: 8),
            AppTextField(label: 'Téléphone', controller: telCtrl, keyboardType: TextInputType.phone),
            const SizedBox(height: 8),
            AppTextField(label: 'Spécialité', controller: specCtrl),
            const SizedBox(height: 12),
            PrimaryButton(
              label: 'Créer',
              onPressed: () => Navigator.pop(context, true),
            ),
          ],
        ),
      ),
    );

    if (ok == true) {
      try {
        await ApiService().createTechnicien({
          'nom': nomCtrl.text.trim(),
          'prenom': prenomCtrl.text.trim(),
          'email': emailCtrl.text.trim(),
          'telephone': telCtrl.text.trim(),
          'specialite': specCtrl.text.trim(),
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('Technicien créé et identifiants envoyés'),
            backgroundColor: AppTheme.success,
          ));
        }
        await _loadUsers();
      } on ApiException catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text(e.message),
            backgroundColor: AppTheme.danger,
          ));
        }
      }
    }
  }

  Future<void> _resetTechPassword(String userId) async {
    final passCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppTheme.bgCard,
        title: const Text('Réinitialiser mot de passe', style: TextStyle(color: AppTheme.textPrimary)),
        content: AppTextField(
          label: 'Nouveau mot de passe',
          controller: passCtrl,
          obscureText: true,
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
          ElevatedButton(onPressed: () => Navigator.pop(context, true), child: const Text('Valider')),
        ],
      ),
    );
    if (ok == true && passCtrl.text.trim().length >= 6) {
      try {
        await ApiService().resetTechnicienPassword(userId, passCtrl.text.trim());
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('Mot de passe réinitialisé'),
            backgroundColor: AppTheme.success,
          ));
        }
      } on ApiException catch (e) {
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text(e.message),
            backgroundColor: AppTheme.danger,
          ));
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isTech = widget.role == 'technicien';
    return Scaffold(
      drawer: widget.drawer,
      appBar: AppBar(
        title: Text(isTech ? 'Techniciens' : 'Clients'),
        actions: [
          if (isTech)
            IconButton(
              onPressed: _openCreateTechnicienSheet,
              icon: const Icon(Icons.person_add_alt_1),
              tooltip: 'Ajouter un technicien',
            ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
          : RefreshIndicator(
              color: AppTheme.primary,
              onRefresh: _loadUsers,
              child: _users.isEmpty
                  ? ListView(children: const [
                      EmptyState(message: 'Aucun utilisateur', icon: Icons.people_outline)
                    ])
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _users.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 8),
                      itemBuilder: (ctx, i) {
                        final u = _users[i];
                        return AppCard(
                          child: Row(
                            children: [
                              UserAvatar(user: u, size: 44),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(u.fullName,
                                        style: const TextStyle(
                                            color: AppTheme.textPrimary,
                                            fontWeight: FontWeight.w600,
                                            fontSize: 14)),
                                    Text(u.email,
                                        style: const TextStyle(color: AppTheme.textMuted, fontSize: 12)),
                                    if (u.specialite != null)
                                      Text(u.specialite!,
                                          style: const TextStyle(color: AppTheme.accent, fontSize: 11)),
                                  ],
                                ),
                              ),
                              Switch(
                                value: u.actif,
                                onChanged: (_) => _toggleActif(u.id),
                                activeThumbColor: AppTheme.success,
                                inactiveThumbColor: AppTheme.textMuted,
                              ),
                              IconButton(
                                onPressed: () => Navigator.push(
                                  context,
                                  MaterialPageRoute(
                                    builder: (_) => AdminChatDetailScreen(user: u),
                                  ),
                                ),
                                icon: const Icon(Icons.chat_bubble_outline_rounded,
                                    size: 20, color: AppTheme.primary),
                                tooltip: 'Ouvrir le chat',
                              ),
                              if (isTech)
                                IconButton(
                                  onPressed: () => _resetTechPassword(u.id),
                                  icon: const Icon(Icons.lock_reset, size: 20, color: AppTheme.warning),
                                  tooltip: 'Réinitialiser mot de passe',
                                ),
                            ],
                          ),
                        );
                      },
                    ),
            ),
    );
  }
}
