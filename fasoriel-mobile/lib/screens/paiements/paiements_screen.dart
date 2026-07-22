import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../api/api_service.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../utils/app_theme.dart';
import '../../utils/constants.dart';
import '../../widgets/widgets.dart';

// ============================================================
// paiements_screen.dart — Historique et création de paiements
// ============================================================

class PaiementsScreen extends StatefulWidget {
  const PaiementsScreen({super.key});

  @override
  State<PaiementsScreen> createState() => _PaiementsScreenState();
}

class _PaiementsScreenState extends State<PaiementsScreen> {
  List<DevisModel> _devis = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await ApiService().getDevis();
      final List data = res['data'] ?? res['devis'] ?? [];
      setState(() {
        _devis = data.map((j) => DevisModel.fromJson(j)).toList();
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _openPaymentModal(DevisModel devis) async {
    final userPhone = context.read<AuthProvider>().user?.telephone ?? '';
    final phoneCtrl = TextEditingController(text: userPhone);
    bool processing = false;
    String paymentUrl = '';

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(32))),
      builder: (ctx) => StatefulBuilder(
        builder: (context, setModalState) {
          final fmt = NumberFormat.currency(locale: 'fr_FR', symbol: 'FCFA', decimalDigits: 0);
          final rest = devis.montantTotal - devis.montantPaye;
          
          return Padding(
            padding: EdgeInsets.fromLTRB(24, 32, 24, MediaQuery.of(context).viewInsets.bottom + 32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: paymentUrl.isEmpty 
                        ? AppTheme.primary.withValues(alpha: 0.1) 
                        : AppTheme.success.withValues(alpha: 0.1), 
                    shape: BoxShape.circle
                  ),
                  child: Icon(
                    paymentUrl.isEmpty 
                        ? Icons.account_balance_wallet_outlined 
                        : Icons.check_circle_outline_rounded, 
                    color: paymentUrl.isEmpty ? AppTheme.primary : AppTheme.success, 
                    size: 32
                  ),
                ),
                const SizedBox(height: 16),
                Text(
                  paymentUrl.isEmpty ? 'Paiement Mobile Money' : 'Transaction Initiée !', 
                  style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: AppTheme.textPrimary)
                ),
                const SizedBox(height: 8),
                if (paymentUrl.isEmpty) ...[
                  Text(
                    'Montant à régler : ${fmt.format(rest)}', 
                    style: const TextStyle(fontSize: 16, color: AppTheme.textSecondary)
                  ),
                  const SizedBox(height: 24),
                  AppTextField(
                    label: 'Numéro Mobile Money',
                    hint: 'Ex: 0102030405',
                    controller: phoneCtrl,
                    keyboardType: TextInputType.phone,
                    prefixIcon: Icons.phone_android,
                  ),
                  const SizedBox(height: 24),
                  PrimaryButton(
                    label: 'Payer maintenant',
                    loading: processing,
                    onPressed: () async {
                      if (phoneCtrl.text.trim().isEmpty) return;
                      setModalState(() => processing = true);
                      try {
                        final res = await ApiService().initPaiement({
                          'devis_id': devis.id,
                          'telephone': phoneCtrl.text.trim(),
                        });
                        if (res['success'] == true) {
                          setModalState(() {
                            paymentUrl = res['payment_url'] ?? '';
                            processing = false;
                          });
                        } else {
                          throw Exception(res['message'] ?? 'Erreur inconnue');
                        }
                      } catch (e) {
                        setModalState(() => processing = false);
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                            content: Text('Erreur: ${e.toString()}'),
                            backgroundColor: AppTheme.danger,
                            behavior: SnackBarBehavior.floating,
                          ));
                        }
                      }
                    },
                  ),
                ] else ...[
                  const Text(
                    'Vous allez être redirigé vers la passerelle CinetPay pour finaliser votre paiement sur votre mobile.',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 14.5, color: AppTheme.textSecondary, height: 1.3),
                  ),
                  const SizedBox(height: 24),
                  PrimaryButton(
                    label: 'Ouvrir CinetPay',
                    onPressed: () async {
                      final url = Uri.parse(paymentUrl);
                      if (await canLaunchUrl(url)) {
                        await launchUrl(url, mode: LaunchMode.externalApplication);
                      }
                    },
                  ),
                  const SizedBox(height: 12),
                  PrimaryButton(
                    label: '[DEV] Simuler le succès du paiement',
                    color: AppTheme.textSecondary,
                    loading: processing,
                    onPressed: () async {
                      setModalState(() => processing = true);
                      try {
                        await ApiService().simulateWebhook({
                          'devis_id': devis.id,
                          'montant': devis.montantTotal,
                        });
                        if (context.mounted) {
                          Navigator.pop(context);
                          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                            content: Text('Paiement simulé avec succès !'),
                            backgroundColor: AppTheme.success,
                            behavior: SnackBarBehavior.floating,
                          ));
                          _load();
                        }
                      } catch (e) {
                        setModalState(() => processing = false);
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(SnackBar(
                            content: Text('Erreur: ${e.toString()}'),
                            backgroundColor: AppTheme.danger,
                            behavior: SnackBarBehavior.floating,
                          ));
                        }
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
  }

  @override
  Widget build(BuildContext context) {
    final fmt = NumberFormat.currency(locale: 'fr_FR', symbol: 'FCFA', decimalDigits: 0);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Paiements'),
        automaticallyImplyLeading: false,
        actions: [
          IconButton(icon: const Icon(Icons.refresh_rounded), onPressed: _load),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
          : RefreshIndicator(
              color: AppTheme.primary,
              onRefresh: _load,
              child: _devis.isEmpty
                  ? ListView(children: const [
                      EmptyState(
                        message: 'Aucun paiement',
                        subtitle: 'Vos paiements effectués apparaîtront ici',
                        icon: Icons.payment_outlined,
                      )
                    ])
                  : ListView.separated(
                      padding: const EdgeInsets.all(16),
                      itemCount: _devis.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemBuilder: (ctx, i) {
                        final d = _devis[i];
                        final isPaye = d.statutPaiement == 'paye';
                        return AppCard(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                width: 48,
                                height: 48,
                                decoration: BoxDecoration(
                                  color: isPaye
                                      ? AppTheme.success.withValues(alpha: 0.15)
                                      : AppTheme.warning.withValues(alpha: 0.15),
                                  borderRadius: AppTheme.radiusMedium,
                                ),
                                child: Icon(
                                  isPaye ? Icons.check_circle_outline : Icons.hourglass_empty,
                                  color: isPaye ? AppTheme.success : AppTheme.warning,
                                  size: 24,
                                ),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      d.intervention?.titre ?? 'Devis #${d.id.substring(0, 8)}',
                                      style: const TextStyle(
                                          color: AppTheme.textPrimary,
                                          fontWeight: FontWeight.w600,
                                          fontSize: 14),
                                    ),
                                    const SizedBox(height: 3),
                                    Text(
                                      DateFormat('dd/MM/yyyy HH:mm').format(d.createdAt),
                                      style: const TextStyle(color: AppTheme.textMuted, fontSize: 12),
                                    ),
                                    if (d.montantPaye > 0) ...[
                                      const SizedBox(height: 2),
                                      Text('Verse: ${fmt.format(d.montantPaye)}',
                                          style: const TextStyle(color: AppTheme.textMuted, fontSize: 11)),
                                    ],
                                  ],
                                ),
                              ),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  Text(
                                    fmt.format(d.montantTotal),
                                    style: const TextStyle(
                                        color: AppTheme.textPrimary,
                                        fontWeight: FontWeight.w700,
                                        fontSize: 15),
                                  ),
                                  const SizedBox(height: 4),
                                  StatusBadge(
                                    statut: d.statutPaiement,
                                    labels: AppConstants.statutPaiement,
                                    getColor: (s) => s == 'paye'
                                        ? AppTheme.success
                                        : s == 'partiel'
                                            ? AppTheme.info
                                            : s == 'annule'
                                                ? AppTheme.danger
                                                : AppTheme.warning,
                                  ),
                                ],
                              ),
                            ],
                          ),
                          if (!isPaye && d.statutPaiement != 'annule') ...[
                            const SizedBox(height: 16),
                            const Divider(color: AppTheme.border, height: 1),
                            const SizedBox(height: 12),
                            PrimaryButton(
                              label: 'Régler par Mobile Money',
                              icon: Icons.payments_outlined,
                              onPressed: () => _openPaymentModal(d),
                            ),
                          ],
                        ],
                      ),
                    );
                      },
                    ),
            ),
    );
  }
}
