import 'dart:typed_data';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../../api/api_service.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';

// ============================================================
// services_admin_screen.dart â€” Catalogue des Services (alignÃ© Web)
// Grille de cartes avec image de couverture, badge actif/inactif,
// points techniques et formulaire d'Ã©dition complet
// ============================================================

class ServicesAdminScreen extends StatefulWidget {
  final Widget? drawer;
  const ServicesAdminScreen({super.key, this.drawer});

  @override
  State<ServicesAdminScreen> createState() => _ServicesAdminScreenState();
}

class _ServicesAdminScreenState extends State<ServicesAdminScreen> {
  final _api = ApiService();
  List<Map<String, dynamic>> _services = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final res = await _api.getServices();
      final List data = res['services'] ?? [];
      setState(() => _services = data.cast<Map<String, dynamic>>());
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _openForm({Map<String, dynamic>? existing}) async {
    final result = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _ServiceFormSheet(
        existing: existing,
        onSave: (payload) async {
          if (existing == null) {
            await _api.createService(payload);
          } else {
            await _api.updateService(existing['id'], payload);
          }
        },
      ),
    );
    if (result == true) await _load();
  }

  Future<void> _deleteService(Map<String, dynamic> s) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppTheme.bgCard,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Text('Supprimer le service', style: TextStyle(color: AppTheme.textPrimary, fontWeight: FontWeight.w700)),
        content: Text(
          'Voulez-vous vraiment supprimer "${s['nom']}" ?',
          style: const TextStyle(color: AppTheme.textSecondary),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
          ElevatedButton(
            onPressed: () => Navigator.pop(context, true),
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.danger),
            child: const Text('Supprimer', style: TextStyle(color: Colors.white)),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await _api.deleteService(s['id']);
      await _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      drawer: widget.drawer,
      appBar: AppBar(
        title: const Text('Catalogue Services'),
        actions: [
          IconButton(onPressed: _load, icon: const Icon(Icons.refresh_rounded)),
          IconButton(
            onPressed: () => _openForm(),
            icon: const Icon(Icons.add_circle_outline_rounded),
            tooltip: 'Ajouter une prestation',
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
          : _services.isEmpty
              ? const EmptyState(
                  message: 'Aucun service',
                  subtitle: 'Appuyez sur + pour crÃ©er une prestation',
                  icon: Icons.miscellaneous_services_outlined,
                )
              : RefreshIndicator(
                  color: AppTheme.primary,
                  onRefresh: _load,
                  child: GridView.builder(
                    padding: const EdgeInsets.all(16),
                    gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: 1,
                      mainAxisSpacing: 16,
                      childAspectRatio: 0.85,
                    ),
                    itemCount: _services.length,
                    itemBuilder: (_, idx) => _ServiceCard(
                      service: _services[idx],
                      onEdit: () => _openForm(existing: _services[idx]),
                      onDelete: () => _deleteService(_services[idx]),
                    ),
                  ),
                ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(),
        backgroundColor: AppTheme.primary,
        icon: const Icon(Icons.add, color: Colors.white),
        label: const Text('Ajouter', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700)),
      ),
    );
  }
}

// â”€â”€ Carte Service (alignÃ©e Web) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
class _ServiceCard extends StatelessWidget {
  final Map<String, dynamic> service;
  final VoidCallback onEdit;
  final VoidCallback onDelete;

  const _ServiceCard({
    required this.service,
    required this.onEdit,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final imageUrl = service['image_url'] as String?;
    final nom = service['nom'] ?? 'Sans nom';
    final description = service['description'] ?? 'Aucune description dÃ©finie pour cette prestation.';
    final actif = service['actif'] ?? true;
    final details = service['details'];
    final detailCount = details is List ? details.length : 0;

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: BorderRadius.circular(24),
        border: Border.all(color: AppTheme.border),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withValues(alpha: 0.06),
            blurRadius: 20,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // â”€â”€ Image de couverture â”€â”€
          Expanded(
            flex: 5,
            child: Stack(
              fit: StackFit.expand,
              children: [
                // Image or placeholder
                imageUrl != null && imageUrl.isNotEmpty
                    ? Image.network(
                        imageUrl,
                        fit: BoxFit.cover,
                        errorBuilder: (ctx, err, st) => _imagePlaceholder(),
                        loadingBuilder: (_, child, progress) {
                          if (progress == null) return child;
                          return Container(
                            color: AppTheme.bgSurface,
                            child: const Center(
                              child: CircularProgressIndicator(color: AppTheme.primary, strokeWidth: 2),
                            ),
                          );
                        },
                      )
                    : _imagePlaceholder(),

                // Gradient overlay for readability
                Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topCenter,
                      end: Alignment.bottomCenter,
                      colors: [
                        Colors.transparent,
                        Colors.black.withValues(alpha: 0.35),
                      ],
                      stops: const [0.5, 1.0],
                    ),
                  ),
                ),

                // Actions top-right
                Positioned(
                  top: 12,
                  right: 12,
                  child: Row(
                    children: [
                      _imageAction(
                        label: 'Modifier',
                        onTap: onEdit,
                        color: AppTheme.primary,
                        textColor: Colors.white,
                      ),
                      const SizedBox(width: 8),
                      _imageAction(
                        label: '',
                        icon: Icons.delete_outline_rounded,
                        onTap: onDelete,
                        color: Colors.white,
                        textColor: AppTheme.danger,
                        iconColor: AppTheme.danger,
                      ),
                    ],
                  ),
                ),

                // Actif badge bottom-left
                Positioned(
                  bottom: 12,
                  left: 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: actif ? AppTheme.success.withValues(alpha: 0.9) : AppTheme.danger.withValues(alpha: 0.9),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Text(
                      actif ? 'Actif' : 'Inactif',
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // â”€â”€ Contenu texte â”€â”€
          Expanded(
            flex: 4,
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    nom,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: AppTheme.textPrimary,
                      fontSize: 17,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Expanded(
                    child: Text(
                      description,
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        color: AppTheme.textSecondary,
                        fontSize: 13,
                        height: 1.4,
                      ),
                    ),
                  ),
                  const SizedBox(height: 10),
                  const Divider(color: AppTheme.border, height: 1),
                  const SizedBox(height: 10),
                  // Points techniques count
                  Row(
                    children: [
                      Container(
                        width: 30,
                        height: 30,
                        decoration: BoxDecoration(
                          color: AppTheme.primary.withValues(alpha: 0.1),
                          shape: BoxShape.circle,
                        ),
                        child: Center(
                          child: Text(
                            '$detailCount',
                            style: const TextStyle(
                              color: AppTheme.primary,
                              fontSize: 12,
                              fontWeight: FontWeight.w900,
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      const Text(
                        'POINTS TECHNIQUES',
                        style: TextStyle(
                          color: AppTheme.textMuted,
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _imagePlaceholder() {
    return Container(
      color: AppTheme.primary.withValues(alpha: 0.05),
      child: Center(
        child: Icon(
          Icons.miscellaneous_services_rounded,
          size: 60,
          color: AppTheme.primary.withValues(alpha: 0.15),
        ),
      ),
    );
  }

  Widget _imageAction({
    required String label,
    IconData? icon,
    required VoidCallback onTap,
    required Color color,
    required Color textColor,
    Color? iconColor,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: label.isEmpty
            ? const EdgeInsets.all(8)
            : const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.92),
          borderRadius: BorderRadius.circular(12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.15),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: label.isEmpty && icon != null
            ? Icon(icon, size: 16, color: iconColor ?? textColor)
            : Text(
                label,
                style: TextStyle(
                  color: textColor,
                  fontSize: 11,
                  fontWeight: FontWeight.w800,
                ),
              ),
      ),
    );
  }
}


// ── Formulaire d'ajout/édition de service ───────────────────
class _ServiceFormSheet extends StatefulWidget {
  final Map<String, dynamic>? existing;
  final Future<void> Function(Map<String, dynamic> payload) onSave;

  const _ServiceFormSheet({this.existing, required this.onSave});

  @override
  State<_ServiceFormSheet> createState() => _ServiceFormSheetState();
}

class _ServiceFormSheetState extends State<_ServiceFormSheet> {
  late final TextEditingController _nom;
  late final TextEditingController _description;
  List<Map<String, dynamic>> _details = [];
  bool _saving = false;

  // Image sélectionnée depuis la galerie
  XFile? _pickedFile;
  Uint8List? _pickedBytes; // bytes pour l'aperçu immédiat
  String? _existingImageUrl; // URL réseau existante

  @override
  void initState() {
    super.initState();
    final e = widget.existing;
    _nom = TextEditingController(text: e?['nom'] ?? '');
    _description = TextEditingController(text: e?['description'] ?? '');
    _existingImageUrl = e?['image_url'] as String?;
    final rawDetails = e?['details'];
    if (rawDetails is List) {
      _details = rawDetails
          .map((d) => <String, dynamic>{
                'titre': d['titre']?.toString() ?? '',
                'description': d['description']?.toString() ?? '',
              })
          .toList();
    }
  }

  @override
  void dispose() {
    _nom.dispose();
    _description.dispose();
    super.dispose();
  }

  Future<void> _pickImage() async {
    try {
      final picker = ImagePicker();
      final xfile = await picker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 85,
        maxWidth: 1200,
      );
      if (xfile != null) {
        final bytes = await xfile.readAsBytes();
        setState(() {
          _pickedFile = xfile;
          _pickedBytes = bytes;
        });
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Erreur galerie : $e'),
            backgroundColor: AppTheme.danger,
          ),
        );
      }
    }
  }

  Future<void> _save() async {
    if (_nom.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Le nom est obligatoire'),
          backgroundColor: AppTheme.danger,
        ),
      );
      return;
    }
    setState(() => _saving = true);
    try {
      String? imageUrl = _existingImageUrl;

      // Upload de la nouvelle image si sélectionnée
      if (_pickedFile != null && _pickedBytes != null) {
        final path = _pickedFile!.path;
        final ext = path.contains('.')
            ? path.split('.').last.toLowerCase()
            : 'jpg';
        imageUrl = await ApiService().uploadServiceImage(
          fileBytes: _pickedBytes!,
          ext: ext,
        );
      }

      await widget.onSave({
        'nom': _nom.text.trim(),
        'description': _description.text.trim(),
        'image_url': imageUrl ?? '',
        'details': _details,
      });
      if (mounted) Navigator.pop(context, true);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text('Erreur : $e'),
            backgroundColor: AppTheme.danger,
          ),
        );
      }
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isEditing = widget.existing != null;

    return Container(
      decoration: BoxDecoration(
        color: AppTheme.bgCard,
        borderRadius: const BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.fromLTRB(
          20, 0, 20, MediaQuery.of(context).viewInsets.bottom + 20),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle
          Center(
            child: Container(
              margin: const EdgeInsets.symmetric(vertical: 12),
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppTheme.border,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),

          // En-tête
          Row(
            children: [
              Text(
                isEditing ? 'Modifier la prestation' : 'Nouvelle prestation',
                style: const TextStyle(
                  color: AppTheme.textPrimary,
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                ),
              ),
              const Spacer(),
              IconButton(
                onPressed: () => Navigator.pop(context, false),
                icon: const Icon(Icons.close, color: AppTheme.textMuted),
              ),
            ],
          ),
          const SizedBox(height: 8),

          // Formulaire scrollable
          Flexible(
            child: SingleChildScrollView(
              physics: const BouncingScrollPhysics(),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Nom
                  AppTextField(
                    label: 'Nom de la prestation *',
                    controller: _nom,
                  ),
                  const SizedBox(height: 12),

                  // Description
                  AppTextField(
                    label: 'Description générale',
                    controller: _description,
                    maxLines: 3,
                  ),
                  const SizedBox(height: 16),

                  // ── Sélecteur image galerie ──────────────────────
                  const Text(
                    'IMAGE DE COUVERTURE',
                    style: TextStyle(
                      color: AppTheme.primary,
                      fontSize: 10,
                      fontWeight: FontWeight.w900,
                      letterSpacing: 1,
                    ),
                  ),
                  const SizedBox(height: 10),

                  // Zone cliquable image
                  GestureDetector(
                    onTap: _saving ? null : _pickImage,
                    child: Container(
                      width: double.infinity,
                      height: 190,
                      decoration: BoxDecoration(
                        color: AppTheme.bgSurface,
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                          color: _pickedBytes != null
                              ? AppTheme.primary
                              : AppTheme.border,
                          width: _pickedBytes != null ? 2 : 1,
                        ),
                      ),
                      clipBehavior: Clip.antiAlias,
                      child: _buildImagePreview(),
                    ),
                  ),
                  const SizedBox(height: 8),

                  // Légende
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Icon(Icons.info_outline_rounded,
                          size: 13, color: AppTheme.textMuted),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          _pickedBytes != null
                              ? 'Nouvelle image sélectionnée — sera uploadée à l\'enregistrement'
                              : 'Appuyez sur la zone ci-dessus pour choisir une image de votre galerie',
                          style: const TextStyle(
                              color: AppTheme.textMuted, fontSize: 11),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 20),

                  // Points clés
                  Row(
                    children: [
                      const Text(
                        'POINTS CLÉS',
                        style: TextStyle(
                          color: AppTheme.textMuted,
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 1,
                        ),
                      ),
                      const Spacer(),
                      TextButton.icon(
                        onPressed: () => setState(
                            () => _details.add({'titre': '', 'description': ''})),
                        icon: const Icon(Icons.add, size: 14),
                        label: const Text('Ajouter',
                            style: TextStyle(
                                fontSize: 12, fontWeight: FontWeight.w700)),
                        style: TextButton.styleFrom(
                            foregroundColor: AppTheme.primary),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),

                  if (_details.isEmpty)
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(20),
                      decoration: BoxDecoration(
                        color: AppTheme.bgSurface,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(color: AppTheme.border),
                      ),
                      child: const Text(
                        'Aucun point technique. Appuyez sur "Ajouter".',
                        textAlign: TextAlign.center,
                        style:
                            TextStyle(color: AppTheme.textMuted, fontSize: 12),
                      ),
                    )
                  else
                    ...List.generate(_details.length, (idx) {
                      final d = _details[idx];
                      final titreCtrl = TextEditingController(
                          text: d['titre']?.toString() ?? '');
                      final descCtrl = TextEditingController(
                          text: d['description']?.toString() ?? '');
                      titreCtrl.addListener(() => d['titre'] = titreCtrl.text);
                      descCtrl.addListener(
                          () => d['description'] = descCtrl.text);

                      return Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: AppTheme.bgSurface,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: AppTheme.border),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  'Point ${idx + 1}',
                                  style: const TextStyle(
                                    color: AppTheme.primary,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                                const Spacer(),
                                GestureDetector(
                                  onTap: () => setState(
                                      () => _details.removeAt(idx)),
                                  child: const Icon(Icons.close_rounded,
                                      size: 18, color: AppTheme.danger),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            TextField(
                              controller: titreCtrl,
                              decoration: const InputDecoration(
                                hintText: 'Titre du point',
                                isDense: true,
                                border: InputBorder.none,
                              ),
                              style: const TextStyle(
                                color: AppTheme.textPrimary,
                                fontWeight: FontWeight.w700,
                                fontSize: 14,
                              ),
                            ),
                            const Divider(color: AppTheme.border, height: 12),
                            TextField(
                              controller: descCtrl,
                              decoration: const InputDecoration(
                                hintText: 'Description...',
                                isDense: true,
                                border: InputBorder.none,
                              ),
                              style: const TextStyle(
                                  color: AppTheme.textSecondary, fontSize: 13),
                              maxLines: 2,
                            ),
                          ],
                        ),
                      );
                    }),

                  const SizedBox(height: 24),

                  // Bouton Enregistrer
                  PrimaryButton(
                    label: isEditing
                        ? 'Enregistrer les modifications'
                        : 'Créer la prestation',
                    loading: _saving,
                    onPressed: _save,
                  ),
                  const SizedBox(height: 8),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildImagePreview() {
    // 1. Nouvelle image depuis la galerie
    if (_pickedBytes != null) {
      return Stack(
        fit: StackFit.expand,
        children: [
          Image.memory(_pickedBytes!, fit: BoxFit.cover),
          Positioned(
            bottom: 10,
            right: 10,
            child: _changeImageBadge(),
          ),
        ],
      );
    }

    // 2. Image existante (URL réseau)
    if (_existingImageUrl != null && _existingImageUrl!.isNotEmpty) {
      return Stack(
        fit: StackFit.expand,
        children: [
          Image.network(
            _existingImageUrl!,
            fit: BoxFit.cover,
            errorBuilder: (context, error, stackTrace) => _emptyZone(),
          ),
          Positioned(
            bottom: 10,
            right: 10,
            child: _changeImageBadge(),
          ),
        ],
      );
    }

    // 3. Aucune image
    return _emptyZone();
  }

  Widget _changeImageBadge() {
    return GestureDetector(
      onTap: _pickImage,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
        decoration: BoxDecoration(
          color: Colors.black54,
          borderRadius: BorderRadius.circular(20),
        ),
        child: const Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.edit_rounded, color: Colors.white, size: 14),
            SizedBox(width: 4),
            Text('Changer',
                style: TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w700)),
          ],
        ),
      ),
    );
  }

  Widget _emptyZone() {
    return Column(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Container(
          width: 60,
          height: 60,
          decoration: BoxDecoration(
            color: AppTheme.primary.withValues(alpha: 0.1),
            shape: BoxShape.circle,
          ),
          child: const Icon(Icons.add_photo_alternate_outlined,
              color: AppTheme.primary, size: 30),
        ),
        const SizedBox(height: 12),
        const Text(
          'Appuyez pour choisir\nune image de votre galerie',
          textAlign: TextAlign.center,
          style: TextStyle(
              color: AppTheme.textMuted,
              fontSize: 12,
              fontWeight: FontWeight.w600),
        ),
      ],
    );
  }
}
