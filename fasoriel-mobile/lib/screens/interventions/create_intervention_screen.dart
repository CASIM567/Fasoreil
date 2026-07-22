import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:geolocator/geolocator.dart';
import 'package:geocoding/geocoding.dart';
import '../../providers/intervention_provider.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';
import '../client/client_home.dart';

// ============================================================
// create_intervention_screen.dart — Formulaire de création (style Web)
// ============================================================

class CreateInterventionScreen extends StatefulWidget {
  final String? initialServiceId;
  final String? initialServiceName;
  final VoidCallback? onBack;
  final VoidCallback? onSuccess;

  const CreateInterventionScreen({
    super.key,
    this.initialServiceId,
    this.initialServiceName,
    this.onBack,
    this.onSuccess,
  });

  @override
  State<CreateInterventionScreen> createState() =>
      _CreateInterventionScreenState();
}

class _CreateInterventionScreenState extends State<CreateInterventionScreen> {
  final _formKey = GlobalKey<FormState>();
  final _descCtrl = TextEditingController();
  final _adresseCtrl = TextEditingController();
  bool _submitting = false;
  bool _gpsLoading = false;
  bool _submitted = false;
  double? _lat;
  double? _lng;

  @override
  void dispose() {
    _descCtrl.dispose();
    _adresseCtrl.dispose();
    super.dispose();
  }

  Future<void> _getCurrentLocation() async {
    setState(() => _gpsLoading = true);
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) throw 'Services de localisation désactivés.';

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          throw 'Permission de localisation refusée.';
        }
      }
      if (permission == LocationPermission.deniedForever) {
        throw 'Permission refusée définitivement.';
      }

      Position position = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.medium,
      ).timeout(const Duration(seconds: 10), onTimeout: () {
        throw 'Le service GPS met trop de temps à répondre.';
      });
      String address = '';
      try {
        List<Placemark> placemarks = await placemarkFromCoordinates(
            position.latitude, position.longitude).timeout(const Duration(seconds: 5));
        if (placemarks.isNotEmpty) {
          Placemark place = placemarks[0];
          address = [
            place.street,
            place.subLocality,
            place.locality,
            place.country
          ].where((e) => e != null && e.isNotEmpty).join(', ');
        }
      } catch (geocodingError) {
        // Fallback si le service de géocodage Google Play Services est indisponible ou s'il expire
        address = 'Position GPS : ${position.latitude.toStringAsFixed(6)}, ${position.longitude.toStringAsFixed(6)}';
      }

      if (address.isEmpty) {
        address = 'Position GPS : ${position.latitude.toStringAsFixed(6)}, ${position.longitude.toStringAsFixed(6)}';
      }

      _adresseCtrl.text = address;
      setState(() {
        _lat = position.latitude;
        _lng = position.longitude;
      });

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Position GPS détectée !'),
          backgroundColor: AppTheme.success,
          behavior: SnackBarBehavior.floating,
        ));
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text(e.toString()),
          backgroundColor: AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
      }
    } finally {
      if (mounted) setState(() => _gpsLoading = false);
    }
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _submitting = true);

    final ok = await context.read<InterventionProvider>().createIntervention({
      'titre': widget.initialServiceName ?? 'Intervention',
      'description': _descCtrl.text.trim(),
      'adresse': _adresseCtrl.text.trim(),
      'localisation': _adresseCtrl.text.trim(),
      'service_id': widget.initialServiceId,
      if (_lat != null) 'latitude': _lat,
      if (_lng != null) 'longitude': _lng,
    });

    setState(() => _submitting = false);

    if (mounted) {
      if (ok) {
        setState(() => _submitted = true);
      } else {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content:
              Text(context.read<InterventionProvider>().error ?? 'Erreur'),
          backgroundColor: AppTheme.danger,
          behavior: SnackBarBehavior.floating,
        ));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_submitted) {
      return _SuccessView(
        serviceName: widget.initialServiceName,
        onSuccess: widget.onSuccess,
      );
    }

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      appBar: AppBar(
        backgroundColor: AppTheme.bgCard,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: widget.onBack ?? () => Navigator.pop(context),
        ),
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              widget.initialServiceName ?? 'Nouvelle demande',
              style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 17),
            ),
            const Text(
              'Finalisez votre demande d\'intervention.',
              style: TextStyle(fontSize: 11, color: AppTheme.textMuted),
            ),
          ],
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // ── Description ──
              _label(Icons.info_outline, 'Description de la panne / Besoin *'),
              const SizedBox(height: 8),
              TextFormField(
                controller: _descCtrl,
                maxLines: 6,
                validator: (v) => (v == null || v.trim().isEmpty)
                    ? 'Description requise'
                    : null,
                style: const TextStyle(
                    color: AppTheme.textPrimary,
                    fontSize: 14,
                    fontWeight: FontWeight.w600),
                decoration: InputDecoration(
                  hintText:
                      'Ex: Mon climatiseur fuit depuis ce matin et ne fait plus de froid...',
                  hintStyle: TextStyle(
                      color: AppTheme.textMuted,
                      fontWeight: FontWeight.normal,
                      fontSize: 13),
                  filled: true,
                  fillColor: AppTheme.bgCard,
                  border: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide: BorderSide.none,
                  ),
                  focusedBorder: OutlineInputBorder(
                    borderRadius: BorderRadius.circular(16),
                    borderSide:
                        const BorderSide(color: AppTheme.primary, width: 2),
                  ),
                  contentPadding: const EdgeInsets.all(16),
                ),
              ),
              const SizedBox(height: 20),

              // ── Adresse ──
              _label(Icons.location_on_outlined, 'Lieu de l\'intervention *'),
              const SizedBox(height: 8),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _adresseCtrl,
                      validator: (v) => (v == null || v.trim().isEmpty)
                          ? 'Adresse requise'
                          : null,
                      style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontSize: 14,
                          fontWeight: FontWeight.w600),
                      decoration: InputDecoration(
                        hintText:
                            'Ex: Secteur 15, Rue 12.30, Ouagadougou',
                        hintStyle: TextStyle(
                            color: AppTheme.textMuted,
                            fontWeight: FontWeight.normal,
                            fontSize: 13),
                        filled: true,
                        fillColor: AppTheme.bgCard,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(16),
                          borderSide: BorderSide.none,
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(16),
                          borderSide: const BorderSide(
                              color: AppTheme.primary, width: 2),
                        ),
                        contentPadding: const EdgeInsets.symmetric(
                            horizontal: 16, vertical: 18),
                      ),
                    ),
                  ),
                  const SizedBox(width: 10),
                  GestureDetector(
                    onTap: _gpsLoading ? null : _getCurrentLocation,
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      width: 56,
                      height: 56,
                      decoration: BoxDecoration(
                        color: _lat != null
                            ? AppTheme.success.withValues(alpha: 0.1)
                            : AppTheme.bgCard,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: _lat != null
                              ? AppTheme.success.withValues(alpha: 0.4)
                              : AppTheme.border,
                        ),
                      ),
                      child: _gpsLoading
                          ? const Center(
                              child: SizedBox(
                                width: 20,
                                height: 20,
                                child: CircularProgressIndicator(
                                    strokeWidth: 2,
                                    color: AppTheme.primary),
                              ),
                            )
                          : Icon(
                              _lat != null
                                  ? Icons.my_location
                                  : Icons.navigation_outlined,
                              color: _lat != null
                                  ? AppTheme.success
                                  : AppTheme.textMuted,
                              size: 22,
                            ),
                    ),
                  ),
                ],
              ),
              if (_lat != null) ...[
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(Icons.check_circle_outline,
                        size: 12, color: AppTheme.success),
                    const SizedBox(width: 4),
                    const Text(
                      'Position GPS enregistrée',
                      style: TextStyle(
                          color: AppTheme.success,
                          fontSize: 11,
                          fontWeight: FontWeight.w700),
                    ),
                  ],
                ),
              ],
              const SizedBox(height: 32),

              // ── Submit ──
              PrimaryButton(
                label: 'Envoyer ma demande d\'expert',
                loading: _submitting,
                icon: Icons.send_outlined,
                onPressed: _submit,
              ),
              const SizedBox(height: 24),

              // ── Info Card: Pourquoi Fasoriel ──
              Container(
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: const Color(0xFF0F172A),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Pourquoi Fasoriel ?',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 14),
                    ...[
                      'Experts certifiés',
                      'Intervention rapide (< 4h)',
                      'Tarifs transparents',
                      'Suivi en temps réel',
                    ].map((t) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: Row(
                            children: [
                              const Icon(Icons.check_circle_rounded,
                                  size: 16,
                                  color: Color(0xFF3B82F6)),
                              const SizedBox(width: 10),
                              Text(t,
                                  style: const TextStyle(
                                      color: Color(0xFFCBD5E1),
                                      fontSize: 13,
                                      fontWeight: FontWeight.w600)),
                            ],
                          ),
                        )),
                  ],
                ),
              ),
              const SizedBox(height: 14),

              // ── Info Card: Disponibilité ──
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppTheme.bgCard,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                      color: AppTheme.warning.withValues(alpha: 0.3)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.access_time_rounded,
                        color: AppTheme.warning, size: 20),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'DISPONIBILITÉ',
                            style: TextStyle(
                              color: AppTheme.warning,
                              fontSize: 10,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 1.2,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Nos techniciens sont disponibles de 08h00 à 18h00 du Lundi au Samedi pour vos interventions à domicile ou en entreprise.',
                            style: TextStyle(
                              color: AppTheme.textSecondary,
                              fontSize: 12.5,
                              height: 1.4,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }

  Widget _label(IconData icon, String text) {
    return Row(
      children: [
        Icon(icon, size: 13, color: AppTheme.textMuted),
        const SizedBox(width: 6),
        Text(
          text,
          style: const TextStyle(
            color: AppTheme.textMuted,
            fontSize: 10,
            fontWeight: FontWeight.w900,
            letterSpacing: 1.2,
          ),
        ),
      ],
    );
  }
}

// ---- Écran de succès ----
class _SuccessView extends StatelessWidget {
  final String? serviceName;
  final VoidCallback? onSuccess;
  const _SuccessView({this.serviceName, this.onSuccess});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 96,
                height: 96,
                decoration: BoxDecoration(
                  color: AppTheme.success.withValues(alpha: 0.1),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.check_circle_rounded,
                    size: 48, color: AppTheme.success),
              ),
              const SizedBox(height: 32),
              const Text(
                "C'est en route !",
                style: TextStyle(
                  color: AppTheme.textPrimary,
                  fontSize: 30,
                  fontWeight: FontWeight.w900,
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Votre demande${serviceName != null ? ' ($serviceName)' : ''} a bien été enregistrée. Un expert Fasoriel prendra contact avec vous très rapidement.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: AppTheme.textSecondary,
                  fontSize: 15,
                  height: 1.5,
                ),
              ),
              const SizedBox(height: 40),
              PrimaryButton(
                label: 'Suivre ma demande',
                icon: Icons.arrow_forward_rounded,
                onPressed: () {
                  if (onSuccess != null) {
                    onSuccess!();
                  } else {
                    Navigator.of(context).popUntil((route) => route.isFirst);
                  }
                  clientHomeTabNotifier.value = 0;
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
