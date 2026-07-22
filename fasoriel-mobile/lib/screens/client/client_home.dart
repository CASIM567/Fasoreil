import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/intervention_provider.dart';
import '../../providers/other_providers.dart';
import '../../utils/app_theme.dart';
import 'client_app_header.dart';
import 'client_interventions_screen.dart';
import 'services_catalog_screen.dart';
import 'support_chat_screen.dart';
import '../devis/devis_list_screen.dart';

// ============================================================
// client_home.dart — Espace client (aligné fasoriel-web)
// ============================================================

final ValueNotifier<int> clientHomeTabNotifier = ValueNotifier<int>(0);

class ClientHome extends StatefulWidget {
  const ClientHome({super.key});

  @override
  State<ClientHome> createState() => _ClientHomeState();
}

class _ClientHomeState extends State<ClientHome> {
  int _currentIndex = 0;

  final _pages = const [
    ClientInterventionsScreen(),
    ServicesCatalogScreen(),
    DevisListScreen(),
    SupportChatScreen(),
  ];

  @override
  void initState() {
    super.initState();
    clientHomeTabNotifier.value = 0;
    clientHomeTabNotifier.addListener(_onTabChanged);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<InterventionProvider>().loadInterventions(refresh: true);
      final notifProvider = context.read<NotificationProvider>();
      notifProvider.loadNotifications();
      notifProvider.startAutoRefresh();
    });
  }

  @override
  void dispose() {
    clientHomeTabNotifier.removeListener(_onTabChanged);
    super.dispose();
  }

  void _onTabChanged() {
    if (mounted) {
      final index = clientHomeTabNotifier.value;
      setState(() => _currentIndex = index);
      if (index == 0) {
        context.read<InterventionProvider>().loadInterventions(refresh: true);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgDark,
      body: Column(
        children: [
          const ClientAppHeader(),
          Expanded(
            child: IndexedStack(
              index: _currentIndex,
              children: _pages,
            ),
          ),
        ],
      ),
      bottomNavigationBar: Container(
        decoration: BoxDecoration(
          border: Border(top: BorderSide(color: AppTheme.border, width: 1)),
        ),
        child: BottomNavigationBar(
          currentIndex: _currentIndex,
          onTap: (i) {
            setState(() => _currentIndex = i);
            if (i == 0) {
              context.read<InterventionProvider>().loadInterventions(refresh: true);
            }
          },
          type: BottomNavigationBarType.fixed,
          items: [
            const BottomNavigationBarItem(
              icon: Icon(Icons.description_outlined),
              activeIcon: Icon(Icons.description),
              label: 'Historique',
            ),
            const BottomNavigationBarItem(
              icon: Icon(Icons.add_circle_outline),
              activeIcon: Icon(Icons.add_circle),
              label: 'Nouvelle demande',
            ),
            const BottomNavigationBarItem(
              icon: Icon(Icons.account_balance_wallet_outlined),
              activeIcon: Icon(Icons.account_balance_wallet),
              label: 'Mes devis',
            ),
            BottomNavigationBarItem(
              icon: const Icon(Icons.chat_bubble_outline),
              activeIcon: const Icon(Icons.chat_bubble),
              label: 'Messagerie',
            ),
          ],
        ),
      ),
    );
  }
}
