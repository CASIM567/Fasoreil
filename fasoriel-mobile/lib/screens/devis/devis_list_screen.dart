import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:intl/intl.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../api/api_service.dart';
import '../../providers/auth_provider.dart';
import '../../providers/intervention_provider.dart';
import '../../providers/other_providers.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';

// ============================================================
// devis_list_screen.dart — Mes Devis & Factures (style Web)
// ============================================================

class DevisListScreen extends StatefulWidget {
  final Widget? drawer;
  const DevisListScreen({super.key, this.drawer});

  @override
  State<DevisListScreen> createState() => _DevisListScreenState();
}

class _DevisListScreenState extends State<DevisListScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<DevisProvider>().loadDevis();
    });
  }

  // ── Modal de paiement (style Web) ──
  Future<void> _openPaymentModal(dynamic d) async {
    final auth = context.read<AuthProvider>();
    final phoneCtrl =
        TextEditingController(text: auth.user?.telephone ?? '');
    bool processing = false;
    String paymentUrl = '';
    final fmt = NumberFormat.currency(
        locale: 'fr_FR', symbol: 'FCFA', decimalDigits: 0);

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.bgCard,
      shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(32))),
      builder: (ctx) => StatefulBuilder(
        builder: (context, setModal) {
          final rest = d.montantTotal - d.montantPaye;
          return Padding(
            padding: EdgeInsets.fromLTRB(
                24, 32, 24, MediaQuery.of(context).viewInsets.bottom + 32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                // Header
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        paymentUrl.isEmpty
                            ? 'Paiement Sécurisé'
                            : 'Transaction Initiée !',
                        style: const TextStyle(
                            color: AppTheme.textPrimary,
                            fontSize: 20,
                            fontWeight: FontWeight.w900),
                      ),
                    ),
                    GestureDetector(
                      onTap: () => Navigator.pop(ctx),
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: AppTheme.bgSurface,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.close,
                            size: 18, color: AppTheme.textMuted),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),

                if (paymentUrl.isEmpty) ...[
                  // Montant box
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    decoration: BoxDecoration(
                      color: AppTheme.primary.withValues(alpha: 0.06),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                          color: AppTheme.primary.withValues(alpha: 0.15)),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'MONTANT À RÉGLER',
                          style: TextStyle(
                              color: AppTheme.primary,
                              fontSize: 9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.5),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          fmt.format(rest),
                          style: const TextStyle(
                              color: AppTheme.primary,
                              fontSize: 28,
                              fontWeight: FontWeight.w900),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),

                  // Numéro Mobile Money
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Padding(
                        padding: EdgeInsets.only(left: 4, bottom: 8),
                        child: Text(
                          'NUMÉRO MOBILE MONEY',
                          style: TextStyle(
                              color: AppTheme.textMuted,
                              fontSize: 9,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.2),
                        ),
                      ),
                      TextField(
                        controller: phoneCtrl,
                        keyboardType: TextInputType.phone,
                        style: const TextStyle(
                            color: AppTheme.textPrimary,
                            fontWeight: FontWeight.w700),
                        decoration: InputDecoration(
                          hintText: 'Ex: 00 00 00 00',
                          hintStyle:
                              const TextStyle(color: AppTheme.textMuted),
                          filled: true,
                          fillColor: AppTheme.bgSurface,
                          border: OutlineInputBorder(
                            borderRadius: BorderRadius.circular(14),
                            borderSide: BorderSide.none,
                          ),
                          contentPadding: const EdgeInsets.symmetric(
                              horizontal: 16, vertical: 16),
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 24),

                  // Payer button
                  SizedBox(
                    width: double.infinity,
                    height: 54,
                    child: ElevatedButton(
                      onPressed: processing
                          ? null
                          : () async {
                              if (phoneCtrl.text.trim().isEmpty) return;
                              setModal(() => processing = true);
                              try {
                                final res =
                                    await ApiService().initPaiement({
                                  'devis_id': d.id,
                                  'telephone': phoneCtrl.text.trim(),
                                });
                                if (res['success'] == true) {
                                  setModal(() {
                                    paymentUrl =
                                        res['payment_url'] ?? '';
                                    processing = false;
                                  });
                                } else {
                                  throw Exception(
                                      res['message'] ?? 'Erreur');
                                }
                              } catch (e) {
                                setModal(() => processing = false);
                                if (ctx.mounted) {
                                  ScaffoldMessenger.of(ctx)
                                      .showSnackBar(SnackBar(
                                    content: Text('Erreur: $e'),
                                    backgroundColor: AppTheme.danger,
                                    behavior: SnackBarBehavior.floating,
                                  ));
                                }
                              }
                            },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFF0F172A),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14)),
                      ),
                      child: processing
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                  color: Colors.white, strokeWidth: 2))
                          : const Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: [
                                Icon(Icons.credit_card,
                                    color: Colors.white, size: 18),
                                SizedBox(width: 8),
                                Text('Payer maintenant',
                                    style: TextStyle(
                                        color: Colors.white,
                                        fontWeight: FontWeight.w700,
                                        fontSize: 15)),
                              ],
                            ),
                    ),
                  ),
                ] else ...[
                  // Success state
                  Container(
                    width: 80,
                    height: 80,
                    decoration: BoxDecoration(
                      color: AppTheme.success.withValues(alpha: 0.1),
                      shape: BoxShape.circle,
                    ),
                    child: const Icon(Icons.check_circle_rounded,
                        size: 40, color: AppTheme.success),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Transaction Initiée !',
                    style: TextStyle(
                        color: AppTheme.textPrimary,
                        fontSize: 20,
                        fontWeight: FontWeight.w900),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Vous allez être redirigé vers la passerelle CinetPay pour finaliser votre paiement sur votre mobile.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                        color: AppTheme.textSecondary,
                        fontSize: 13,
                        height: 1.4),
                  ),
                  const SizedBox(height: 24),
                  SizedBox(
                    width: double.infinity,
                    height: 52,
                    child: ElevatedButton(
                      onPressed: () async {
                        final url = Uri.parse(paymentUrl);
                        if (await canLaunchUrl(url)) {
                          await launchUrl(url,
                              mode: LaunchMode.externalApplication);
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: AppTheme.primary,
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14)),
                      ),
                      child: const Text('Ouvrir CinetPay',
                          style: TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700)),
                    ),
                  ),
                  const SizedBox(height: 10),
                  SizedBox(
                    width: double.infinity,
                    height: 46,
                    child: OutlinedButton(
                      onPressed: processing
                          ? null
                          : () async {
                              setModal(() => processing = true);
                              try {
                                await ApiService().simulateWebhook({
                                  'devis_id': d.id,
                                  'montant': d.montantTotal,
                                });
                                if (ctx.mounted) {
                                  Navigator.pop(ctx);
                                  ScaffoldMessenger.of(ctx)
                                      .showSnackBar(const SnackBar(
                                    content:
                                        Text('Paiement validé avec succès !'),
                                    backgroundColor: AppTheme.success,
                                    behavior: SnackBarBehavior.floating,
                                  ));
                                  if (ctx.mounted) {
                                    ctx
                                        .read<DevisProvider>()
                                        .loadDevis();
                                  }
                                }
                              } catch (e) {
                                setModal(() => processing = false);
                              }
                            },
                      style: OutlinedButton.styleFrom(
                        side: BorderSide(color: AppTheme.border),
                        shape: RoundedRectangleBorder(
                            borderRadius: BorderRadius.circular(14)),
                      ),
                      child: Text(
                        processing
                            ? 'Traitement...'
                            : '[DEV] Simuler le succès du paiement',
                        style: TextStyle(
                            color: AppTheme.textSecondary,
                            fontSize: 12,
                            fontWeight: FontWeight.w700),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Future<void> _openCreateDevisDialog() async {
    final interventionsProvider = context.read<InterventionProvider>();
    if (interventionsProvider.interventions.isEmpty) {
      await interventionsProvider.loadInterventions(refresh: true);
    }
    if (!mounted) return;
    final allInterventions = interventionsProvider.interventions;
    String? interventionId = allInterventions.isNotEmpty
        ? allInterventions.first.id
        : null;
    final montantCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => StatefulBuilder(
        builder: (ctx, setDialogState) => AlertDialog(
          backgroundColor: AppTheme.bgCard,
          title: const Text('Nouveau devis',
              style: TextStyle(color: AppTheme.textPrimary)),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                DropdownButtonFormField<String>(
                  isExpanded: true,
                  initialValue: interventionId,
                  items: allInterventions
                      .map((i) => DropdownMenuItem(
                          value: i.id,
                          child: Text(
                            i.titre,
                            overflow: TextOverflow.ellipsis,
                          )))
                      .toList(),
                  onChanged: (v) =>
                      setDialogState(() => interventionId = v),
                  decoration:
                      const InputDecoration(labelText: 'Intervention'),
                ),
                const SizedBox(height: 10),
                AppTextField(
                    label: 'Montant total (FCFA)',
                    controller: montantCtrl,
                    keyboardType: TextInputType.number),
                const SizedBox(height: 10),
                AppTextField(
                    label: 'Description',
                    controller: descCtrl,
                    maxLines: 3),
              ],
            ),
          ),
          actions: [
            TextButton(
                onPressed: () => Navigator.pop(context, false),
                child: const Text('Annuler')),
            ElevatedButton(
                onPressed: () => Navigator.pop(context, true),
                child: const Text('Créer')),
          ],
        ),
      ),
    );
    if (ok == true && interventionId != null) {
      final montant = double.tryParse(montantCtrl.text.trim());
      if (montant == null || montant <= 0) return;
      try {
        await ApiService().createDevis({
          'intervention_id': interventionId,
          'montant_total': montant,
          'description': descCtrl.text.trim(),
        });
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('Devis créé'),
            backgroundColor: AppTheme.success,
          ));
          context.read<DevisProvider>().loadDevis();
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

  Future<void> _enregistrerPaiementAdmin(String id, double maxAmount) async {
    final montantCtrl =
        TextEditingController(text: maxAmount.toStringAsFixed(0));
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppTheme.bgCard,
        title: const Text('Enregistrer un paiement',
            style: TextStyle(color: AppTheme.textPrimary)),
        content: AppTextField(
          label: 'Montant versé (FCFA)',
          controller: montantCtrl,
          keyboardType: TextInputType.number,
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(context, false),
              child: const Text('Annuler')),
          ElevatedButton(
              onPressed: () => Navigator.pop(context, true),
              child: const Text('Valider')),
        ],
      ),
    );
    if (ok == true) {
      final value = double.tryParse(montantCtrl.text.trim());
      if (value == null || value <= 0) return;
      try {
        await ApiService().enregistrerPaiementAdmin(id, value);
        if (mounted) {
          ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('Paiement enregistré'),
            backgroundColor: AppTheme.success,
          ));
          context.read<DevisProvider>().loadDevis();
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
    final auth = context.watch<AuthProvider>();
    final isAdmin = auth.isAdmin;
    final provider = context.watch<DevisProvider>();

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      drawer: widget.drawer,
      appBar: AppBar(
        title: Text(isAdmin ? 'Devis & Paiements' : 'Mes Devis & Factures'),
        actions: [
          if (isAdmin)
            IconButton(
              icon: const Icon(Icons.add_circle_outline),
              onPressed: _openCreateDevisDialog,
            ),
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => provider.loadDevis(),
          ),
        ],
      ),
      body: RefreshIndicator(
        color: AppTheme.primary,
        onRefresh: () => provider.loadDevis(),
        child: provider.loading
            ? const Center(
                child: CircularProgressIndicator(color: AppTheme.primary))
            : provider.devis.isEmpty
                ? ListView(children: const [
                    EmptyState(
                      message: 'Aucun devis',
                      subtitle:
                          'Vos factures apparaîtront ici dès qu\'elles sont émises.',
                      icon: Icons.account_balance_wallet_outlined,
                    )
                  ])
                : ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: provider.devis.length,
                    separatorBuilder: (_, _) => const SizedBox(height: 14),
                    itemBuilder: (context, index) {
                      final d = provider.devis[index];
                      final isPaid = d.statutPaiement == 'paye';

                      // Couleur du statut
                      Color statusColor;
                      String statusLabel;
                      switch (d.statutPaiement) {
                        case 'paye':
                          statusColor = AppTheme.success;
                          statusLabel = 'Payé';
                          break;
                        case 'partiel':
                          statusColor = AppTheme.warning;
                          statusLabel = 'Acompte versé';
                          break;
                        default:
                          statusColor = AppTheme.textMuted;
                          statusLabel = 'En attente';
                      }

                      return Container(
                        padding: const EdgeInsets.all(20),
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
                            // ── Icône + statut ──
                            Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  width: 52,
                                  height: 52,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF0F172A),
                                    borderRadius: BorderRadius.circular(14),
                                  ),
                                  child: const Icon(Icons.description_rounded,
                                      size: 24, color: Colors.white),
                                ),
                                const Spacer(),
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 5),
                                  decoration: BoxDecoration(
                                    color:
                                        statusColor.withValues(alpha: 0.1),
                                    borderRadius: BorderRadius.circular(20),
                                  ),
                                  child: Text(
                                    statusLabel,
                                    style: TextStyle(
                                      color: statusColor,
                                      fontSize: 10,
                                      fontWeight: FontWeight.w900,
                                      letterSpacing: 0.5,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 14),

                            // ── Titre intervention ──
                            Text(
                              d.intervention?.titre ??
                                  'Devis #${d.id.substring(0, 6)}',
                              style: const TextStyle(
                                color: AppTheme.textPrimary,
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              'Réf : DEVIS-${d.id.substring(0, 6).toUpperCase()}',
                              style: const TextStyle(
                                color: AppTheme.textMuted,
                                fontSize: 10,
                                fontWeight: FontWeight.w700,
                                letterSpacing: 0.5,
                              ),
                            ),

                            const SizedBox(height: 16),
                            const Divider(color: AppTheme.border, height: 1),
                            const SizedBox(height: 16),

                            // ── Montant ──
                            const Text(
                              'MONTANT TOTAL',
                              style: TextStyle(
                                color: AppTheme.textMuted,
                                fontSize: 9,
                                fontWeight: FontWeight.w900,
                                letterSpacing: 1.5,
                              ),
                            ),
                            const SizedBox(height: 4),
                            RichText(
                              text: TextSpan(
                                children: [
                                  TextSpan(
                                    text: NumberFormat('#,###', 'fr_FR')
                                        .format(d.montantTotal),
                                    style: const TextStyle(
                                      color: AppTheme.textPrimary,
                                      fontSize: 28,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                  const TextSpan(
                                    text: ' FCFA',
                                    style: TextStyle(
                                      color: AppTheme.textMuted,
                                      fontSize: 13,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            // ── Bouton paiement ──
                            if (!isPaid) ...[
                              const SizedBox(height: 16),
                              if (isAdmin)
                                SizedBox(
                                  width: double.infinity,
                                  height: 48,
                                  child: ElevatedButton.icon(
                                    onPressed: () =>
                                        _enregistrerPaiementAdmin(
                                      d.id,
                                      d.montantTotal - d.montantPaye,
                                    ),
                                    icon: const Icon(
                                        Icons.account_balance_wallet,
                                        size: 16),
                                    label: const Text('Enregistrer paiement'),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppTheme.info,
                                      shape: RoundedRectangleBorder(
                                          borderRadius:
                                              BorderRadius.circular(12)),
                                    ),
                                  ),
                                )
                              else
                                SizedBox(
                                  width: double.infinity,
                                  height: 48,
                                  child: ElevatedButton.icon(
                                    onPressed: () =>
                                        _openPaymentModal(d),
                                    icon: const Icon(Icons.credit_card,
                                        size: 16),
                                    label: const Text(
                                        'Régler par Mobile Money'),
                                    style: ElevatedButton.styleFrom(
                                      backgroundColor: AppTheme.primary,
                                      shape: RoundedRectangleBorder(
                                          borderRadius:
                                              BorderRadius.circular(12)),
                                      elevation: 0,
                                    ),
                                  ),
                                ),
                            ] else ...[
                              const SizedBox(height: 12),
                              Container(
                                width: double.infinity,
                                padding: const EdgeInsets.symmetric(
                                    vertical: 12),
                                decoration: BoxDecoration(
                                  color: AppTheme.bgSurface,
                                  borderRadius: BorderRadius.circular(12),
                                ),
                                child: const Row(
                                  mainAxisAlignment:
                                      MainAxisAlignment.center,
                                  children: [
                                    Icon(Icons.check_circle_rounded,
                                        size: 16, color: AppTheme.success),
                                    SizedBox(width: 6),
                                    Text(
                                      'Déjà réglé',
                                      style: TextStyle(
                                        color: AppTheme.success,
                                        fontWeight: FontWeight.w700,
                                        fontSize: 13,
                                      ),
                                    ),
                                  ],
                                ),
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
