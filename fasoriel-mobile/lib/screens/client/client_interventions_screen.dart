import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../../models/models.dart';
import '../../providers/intervention_provider.dart';
import '../../utils/app_theme.dart';
import 'client_intervention_detail_screen.dart';

class ClientStatutStyle {
  final String label;
  final Color fg;
  final Color bg;
  final Color border;

  const ClientStatutStyle(this.label, this.fg, this.bg, this.border);
}

class ClientInterventionsScreen extends StatefulWidget {
  const ClientInterventionsScreen({super.key});

  static ClientStatutStyle statutStyle(String statut) {
    switch (statut) {
      case 'devis_envoye':
        return ClientStatutStyle(
          'Devis envoyé',
          const Color(0xFF2563EB),
          const Color(0xFFEFF6FF),
          const Color(0xFFBFDBFE),
        );
      case 'en_cours':
      case 'assignee':
        return ClientStatutStyle(
          'En cours',
          const Color(0xFF7C3AED),
          const Color(0xFFF5F3FF),
          const Color(0xFFDDD6FE),
        );
      case 'terminee':
        return ClientStatutStyle(
          'Terminée',
          const Color(0xFF16A34A),
          const Color(0xFFF0FDF4),
          const Color(0xFFBBF7D0),
        );
      case 'annulee':
        return ClientStatutStyle(
          'Annulée',
          const Color(0xFFDC2626),
          const Color(0xFFFEF2F2),
          const Color(0xFFFECACA),
        );
      default:
        return ClientStatutStyle(
          'Demande reçue',
          const Color(0xFFEA580C),
          const Color(0xFFFFF7ED),
          const Color(0xFFFED7AA),
        );
    }
  }

  @override
  State<ClientInterventionsScreen> createState() => _ClientInterventionsScreenState();
}

class _ClientInterventionsScreenState extends State<ClientInterventionsScreen> {
  final _dateFmt = DateFormat('dd/MM/yyyy');

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final provider = context.read<InterventionProvider>();
      provider.setFilter(statut: null);
      provider.loadInterventions(refresh: true);
    });
  }

  int _activeCount(List<InterventionModel> items) =>
      items.where((i) => i.statut != 'terminee' && i.statut != 'annulee').length;

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<InterventionProvider>();
    final items = provider.interventions;

    return RefreshIndicator(
      color: AppTheme.primary,
      onRefresh: () => provider.loadInterventions(refresh: true),
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(20, 20, 20, 8),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Historique',
                    style: TextStyle(
                      fontSize: 28,
                      fontWeight: FontWeight.w900,
                      color: AppTheme.textPrimary,
                      letterSpacing: -0.5,
                    ),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Suivez l\'état de vos demandes en temps réel.',
                    style: TextStyle(color: AppTheme.textSecondary, fontSize: 14),
                  ),
                  const SizedBox(height: 16),
                  Container(
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.bgCard,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(color: AppTheme.border),
                      boxShadow: AppTheme.cardShadow,
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 40,
                          height: 40,
                          decoration: BoxDecoration(
                            color: const Color(0xFFEFF6FF),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.schedule, color: AppTheme.primary, size: 22),
                        ),
                        const SizedBox(width: 12),
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'ACTIVES',
                              style: TextStyle(
                                fontSize: 10,
                                fontWeight: FontWeight.w800,
                                color: AppTheme.textMuted,
                                letterSpacing: 1.2,
                              ),
                            ),
                            Text(
                              '${_activeCount(items)}',
                              style: const TextStyle(
                                fontSize: 18,
                                fontWeight: FontWeight.w900,
                                color: AppTheme.textPrimary,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                ],
              ),
            ),
          ),
          if (provider.loading && items.isEmpty)
            const SliverFillRemaining(
              child: Center(child: CircularProgressIndicator(color: AppTheme.primary)),
            )
          else if (provider.error != null && items.isEmpty)
            SliverFillRemaining(
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(32),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 72,
                        height: 72,
                        decoration: BoxDecoration(
                          color: AppTheme.danger.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.error_outline, size: 36, color: AppTheme.danger),
                      ),
                      const SizedBox(height: 16),
                      Text(
                        provider.error!,
                        textAlign: TextAlign.center,
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 16),
                      ElevatedButton.icon(
                        onPressed: () => provider.loadInterventions(refresh: true),
                        icon: const Icon(Icons.refresh_rounded, size: 16, color: Colors.white),
                        label: const Text('Réessayer', style: TextStyle(color: Colors.white)),
                        style: ElevatedButton.styleFrom(
                          backgroundColor: AppTheme.primary,
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            )
          else if (items.isEmpty)
            SliverFillRemaining(
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(32),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        width: 72,
                        height: 72,
                        decoration: BoxDecoration(
                          color: AppTheme.bgSurface,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.info_outline, size: 36, color: AppTheme.textMuted),
                      ),
                      const SizedBox(height: 16),
                      const Text(
                        'Aucune intervention',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      const SizedBox(height: 6),
                      const Text(
                        'Dès que vous en créerez une, elle apparaîtra ici.',
                        textAlign: TextAlign.center,
                        style: TextStyle(color: AppTheme.textSecondary),
                      ),
                    ],
                  ),
                ),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final inv = items[index];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 14),
                      child: _InterventionCard(
                        intervention: inv,
                        dateFmt: _dateFmt,
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => ClientInterventionDetailScreen(intervention: inv),
                          ),
                        ),
                      ),
                    );
                  },
                  childCount: items.length,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _InterventionCard extends StatelessWidget {
  final InterventionModel intervention;
  final DateFormat dateFmt;
  final VoidCallback onTap;

  const _InterventionCard({
    required this.intervention,
    required this.dateFmt,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final style = ClientInterventionsScreen.statutStyle(intervention.statut);

    return Material(
      color: AppTheme.bgCard,
      borderRadius: BorderRadius.circular(20),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(20),
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppTheme.border),
            boxShadow: AppTheme.cardShadow,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      color: style.bg,
                      borderRadius: BorderRadius.circular(14),
                    ),
                    child: Icon(Icons.build_circle_outlined, color: style.fg, size: 26),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          intervention.titre,
                          style: const TextStyle(
                            fontSize: 17,
                            fontWeight: FontWeight.w800,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          dateFmt.format(intervention.createdAt).toUpperCase(),
                          style: TextStyle(
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            color: AppTheme.textMuted,
                            letterSpacing: 0.8,
                          ),
                        ),
                      ],
                    ),
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      color: style.bg,
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(color: style.border),
                    ),
                    child: Text(
                      style.label.toUpperCase(),
                      style: TextStyle(
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                        color: style.fg,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ],
              ),
              if (intervention.description != null && intervention.description!.isNotEmpty) ...[
                const SizedBox(height: 14),
                Text(
                  intervention.description!,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(
                    color: AppTheme.textSecondary,
                    fontSize: 14,
                    height: 1.4,
                  ),
                ),
              ],
              const SizedBox(height: 14),
              const Divider(height: 1, color: AppTheme.borderLight),
              const SizedBox(height: 12),
              if (intervention.adresse != null && intervention.adresse!.isNotEmpty)
                Row(
                  children: [
                    const Icon(Icons.location_on_outlined, size: 16, color: AppTheme.textMuted),
                    const SizedBox(width: 6),
                    Expanded(
                      child: Text(
                        intervention.adresse!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(
                          fontSize: 11,
                          fontWeight: FontWeight.w600,
                          color: AppTheme.textMuted,
                        ),
                      ),
                    ),
                  ],
                ),
              if (intervention.technicien != null) ...[
                const SizedBox(height: 8),
                Row(
                  children: [
                    CircleAvatar(
                      radius: 12,
                      backgroundColor: const Color(0xFFDBEAFE),
                      child: Text(
                        intervention.technicien!.initials,
                        style: const TextStyle(fontSize: 9, fontWeight: FontWeight.w700),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Text(
                      'Expert : ${intervention.technicien!.prenom ?? intervention.technicien!.nom}',
                      style: const TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: AppTheme.primary,
                      ),
                    ),
                    const Spacer(),
                    const Icon(Icons.chevron_right, color: AppTheme.textMuted),
                  ],
                ),
              ] else
                const Align(
                  alignment: Alignment.centerRight,
                  child: Icon(Icons.chevron_right, color: AppTheme.textMuted),
                ),
            ],
          ),
        ),
      ),
    );
  }
}


