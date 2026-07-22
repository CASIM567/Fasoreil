import 'package:flutter/material.dart';
import '../../api/api_service.dart';
import '../../utils/app_theme.dart';
import '../interventions/create_intervention_screen.dart';

// ============================================================
// services_catalog_screen.dart — Catalogue de services (style Web)
// ============================================================

class ServicesCatalogScreen extends StatefulWidget {
  const ServicesCatalogScreen({super.key});

  @override
  State<ServicesCatalogScreen> createState() => _ServicesCatalogScreenState();
}

class _ServicesCatalogScreenState extends State<ServicesCatalogScreen> {
  final _api = ApiService();
  List<Map<String, dynamic>> _services = [];
  bool _loading = true;
  Map<String, dynamic>? _selectedService;
  // 'catalogue' or 'form'
  String _view = 'catalogue';

  @override
  void initState() {
    super.initState();
    _loadServices();
  }

  Future<void> _loadServices() async {
    setState(() => _loading = true);
    try {
      final res = await _api.getServices();
      final List data = res['services'] ?? [];
      setState(() {
        _services = data.cast<Map<String, dynamic>>();
        _loading = false;
      });
    } catch (_) {
      setState(() {
        _services = [];
        _loading = false;
      });
    }
  }

  void _selectService(Map<String, dynamic> service) {
    setState(() {
      _selectedService = service;
      _view = 'form';
    });
  }

  @override
  Widget build(BuildContext context) {
    if (_view == 'form' && _selectedService != null) {
      return CreateInterventionScreen(
        initialServiceId: _selectedService!['id']?.toString(),
        initialServiceName: _selectedService!['nom']?.toString(),
        onBack: () => setState(() => _view = 'catalogue'),
        onSuccess: () {
          setState(() {
            _view = 'catalogue';
            _selectedService = null;
          });
        },
      );
    }

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      appBar: AppBar(
        title: const Text('Nouvelle demande'),
        automaticallyImplyLeading: false,
      ),
      body: _loading
          ? const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  CircularProgressIndicator(color: AppTheme.primary),
                  SizedBox(height: 16),
                  Text('Chargement du catalogue...',
                      style: TextStyle(
                          color: AppTheme.textMuted,
                          fontSize: 11,
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.2)),
                ],
              ),
            )
          : CustomScrollView(
              slivers: [
                // Header
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Comment pouvons-nous\nvous aider ?',
                          style: TextStyle(
                            color: AppTheme.textPrimary,
                            fontSize: 26,
                            fontWeight: FontWeight.w900,
                            height: 1.2,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Sélectionnez le service qui correspond à votre besoin.',
                          style: TextStyle(
                            color: AppTheme.textSecondary,
                            fontSize: 14,
                          ),
                        ),
                        const SizedBox(height: 20),
                      ],
                    ),
                  ),
                ),

                // Grid de services
                if (_services.isEmpty)
                  const SliverFillRemaining(
                    child: Center(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(Icons.miscellaneous_services_outlined,
                              size: 56, color: AppTheme.textMuted),
                          SizedBox(height: 16),
                          Text('Aucun service disponible',
                              style: TextStyle(
                                  color: AppTheme.textPrimary,
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold)),
                          SizedBox(height: 8),
                          Text('Revenez plus tard ou contactez le support.',
                              style: TextStyle(color: AppTheme.textMuted)),
                        ],
                      ),
                    ),
                  )
                else
                  SliverPadding(
                    padding: const EdgeInsets.symmetric(horizontal: 16),
                    sliver: SliverGrid(
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                        crossAxisCount: 2,
                        crossAxisSpacing: 14,
                        mainAxisSpacing: 14,
                        childAspectRatio: 0.78,
                      ),
                      delegate: SliverChildBuilderDelegate(
                        (context, index) {
                          final s = _services[index];
                          return _ServiceCard(
                            service: s,
                            onTap: () => _selectService(s),
                          );
                        },
                        childCount: _services.length,
                      ),
                    ),
                  ),

                const SliverToBoxAdapter(child: SizedBox(height: 32)),
              ],
            ),
    );
  }
}

// ---- Carte de service avec image ----
class _ServiceCard extends StatefulWidget {
  final Map<String, dynamic> service;
  final VoidCallback onTap;

  const _ServiceCard({required this.service, required this.onTap});

  @override
  State<_ServiceCard> createState() => _ServiceCardState();
}

class _ServiceCardState extends State<_ServiceCard>
    with SingleTickerProviderStateMixin {
  late AnimationController _ctrl;
  late Animation<double> _scale;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 180));
    _scale = Tween<double>(begin: 1.0, end: 1.03).animate(
        CurvedAnimation(parent: _ctrl, curve: Curves.easeOut));
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  IconData _icon(String? name) {
    if (name == null) return Icons.build_outlined;
    final l = name.toLowerCase();
    if (l.contains('élec') || l.contains('elec')) return Icons.electrical_services;
    if (l.contains('plomb') || l.contains('eau')) return Icons.water_drop;
    if (l.contains('clim') || l.contains('froid')) return Icons.ac_unit;
    if (l.contains('peint')) return Icons.format_paint;
    if (l.contains('nettoy')) return Icons.cleaning_services;
    if (l.contains('secur') || l.contains('alarme')) return Icons.security;
    return Icons.construction;
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.service;
    final imageUrl = s['image_url'] as String?;
    final nom = s['nom']?.toString() ?? 'Service';
    final desc = s['description']?.toString() ?? '';

    return ScaleTransition(
      scale: _scale,
      child: GestureDetector(
        onTapDown: (_) => _ctrl.forward(),
        onTapUp: (_) {
          _ctrl.reverse();
          widget.onTap();
        },
        onTapCancel: () => _ctrl.reverse(),
        child: Container(
          decoration: BoxDecoration(
            color: AppTheme.bgCard,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: AppTheme.border),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.08),
                blurRadius: 12,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          clipBehavior: Clip.hardEdge,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Image area (h ~44% of card)
              Expanded(
                flex: 5,
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    // Image or fallback
                    if (imageUrl != null && imageUrl.isNotEmpty)
                      Image.network(
                        imageUrl,
                        fit: BoxFit.cover,
                        errorBuilder: (_, _, _) => _iconFallback(_icon(nom)),
                      )
                    else
                      _iconFallback(_icon(nom)),

                    // Gradient overlay
                    Container(
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.transparent,
                            Colors.black.withValues(alpha: 0.75),
                          ],
                        ),
                      ),
                    ),

                    // Service name at bottom of image
                    Positioned(
                      left: 10,
                      right: 10,
                      bottom: 10,
                      child: Text(
                        nom,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 14,
                          fontWeight: FontWeight.w900,
                          height: 1.2,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  ],
                ),
              ),

              // Description + Découvrir
              Expanded(
                flex: 4,
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          desc.isNotEmpty ? desc : 'Intervention professionnelle',
                          style: TextStyle(
                            color: AppTheme.textSecondary,
                            fontSize: 11.5,
                            height: 1.35,
                          ),
                          maxLines: 3,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      const SizedBox(height: 6),
                      const Divider(height: 1),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          Text(
                            'Découvrir',
                            style: TextStyle(
                              color: AppTheme.primary,
                              fontSize: 10,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1,
                            ),
                          ),
                          const SizedBox(width: 4),
                          Icon(Icons.arrow_forward_rounded,
                              size: 12, color: AppTheme.primary),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _iconFallback(IconData icon) {
    return Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            AppTheme.primary.withValues(alpha: 0.7),
            AppTheme.primary.withValues(alpha: 0.4),
          ],
        ),
      ),
      child: Center(
        child: Icon(icon, size: 48, color: Colors.white.withValues(alpha: 0.6)),
      ),
    );
  }
}
