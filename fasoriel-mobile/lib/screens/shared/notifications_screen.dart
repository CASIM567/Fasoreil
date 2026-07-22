import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:timeago/timeago.dart' as timeago;
import '../../providers/other_providers.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';

// ============================================================
// notifications_screen.dart — Centre de notifications
// ============================================================

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<NotificationProvider>().loadNotifications();
    });
  }

  IconData _iconForType(String type) {
    switch (type) {
      case 'intervention': return Icons.build_circle_outlined;
      case 'devis': return Icons.description_outlined;
      case 'paiement': return Icons.payment_outlined;
      case 'message': return Icons.chat_bubble_outline;
      default: return Icons.notifications_outlined;
    }
  }

  Color _colorForType(String type) {
    switch (type) {
      case 'intervention': return AppTheme.primary;
      case 'devis': return AppTheme.warning;
      case 'paiement': return AppTheme.success;
      case 'message': return AppTheme.info;
      default: return AppTheme.textMuted;
    }
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<NotificationProvider>();
    final notifs = provider.notifications;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        actions: [
          if (provider.unreadCount > 0)
            TextButton(
              onPressed: () => provider.markAllRead(),
              child: const Text('Tout lire', style: TextStyle(color: AppTheme.primary, fontSize: 13)),
            ),
        ],
      ),
      body: provider.loading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
          : RefreshIndicator(
              color: AppTheme.primary,
              onRefresh: () => provider.loadNotifications(),
              child: notifs.isEmpty
                  ? ListView(children: const [
                      EmptyState(
                        message: 'Aucune notification',
                        subtitle: 'Vous serez notifié des activités importantes ici',
                        icon: Icons.notifications_none_outlined,
                      )
                    ])
                  : ListView.separated(
                      padding: const EdgeInsets.symmetric(vertical: 8),
                      itemCount: notifs.length,
                      separatorBuilder: (_, _) =>
                          Divider(color: AppTheme.border, height: 1),
                      itemBuilder: (context, index) {
                        final n = notifs[index];
                        final color = _colorForType(n.type);
                        return InkWell(
                          onTap: () => provider.markRead(n.id),
                          child: Container(
                            color: n.lu ? Colors.transparent : AppTheme.primary.withValues(alpha: 0.05),
                            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                            child: Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  width: 42,
                                  height: 42,
                                  decoration: BoxDecoration(
                                    color: color.withValues(alpha: 0.15),
                                    borderRadius: AppTheme.radiusMedium,
                                  ),
                                  child: Icon(_iconForType(n.type), color: color, size: 20),
                                ),
                                const SizedBox(width: 12),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Row(
                                        children: [
                                          Expanded(
                                            child: Text(n.titre,
                                                style: TextStyle(
                                                    color: AppTheme.textPrimary,
                                                    fontWeight: n.lu ? FontWeight.normal : FontWeight.w600,
                                                    fontSize: 14)),
                                          ),
                                          if (!n.lu)
                                            Container(
                                              width: 8,
                                              height: 8,
                                              decoration: const BoxDecoration(
                                                color: AppTheme.primary,
                                                shape: BoxShape.circle,
                                              ),
                                            ),
                                        ],
                                      ),
                                      const SizedBox(height: 3),
                                      Text(n.message,
                                          style: const TextStyle(
                                              color: AppTheme.textSecondary, fontSize: 13),
                                          maxLines: 2,
                                          overflow: TextOverflow.ellipsis),
                                      const SizedBox(height: 4),
                                      Text(
                                        timeago.format(n.createdAt, locale: 'fr'),
                                        style: const TextStyle(
                                            color: AppTheme.textMuted, fontSize: 11),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
            ),
    );
  }
}
