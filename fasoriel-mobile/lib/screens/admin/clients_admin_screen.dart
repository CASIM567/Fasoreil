import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../../api/api_service.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';
import 'admin_home.dart';

// ============================================================
// clients_admin_screen.dart — Gestion des clients (style Web)
// Interface : liste clients gauche + chat + panneau info client
// ============================================================

class ClientsAdminScreen extends StatefulWidget {
  final Widget? drawer;
  const ClientsAdminScreen({super.key, this.drawer});

  @override
  State<ClientsAdminScreen> createState() => _ClientsAdminScreenState();
}

class _ClientsAdminScreenState extends State<ClientsAdminScreen> {
  final _api = ApiService();
  final _searchCtrl = TextEditingController();
  String _searchQuery = '';

  List<_ClientData> _clients = [];
  bool _loading = true;

  _ClientData? _selected;
  List<Map<String, dynamic>> _messages = [];
  bool _loadingChat = false;
  bool _showInfo = false;
  final _msgCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();

  @override
  void initState() {
    super.initState();
    _loadClients();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _msgCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadClients() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        _api.getUsers(role: 'client'),
        _api.getInterventions(),
      ]);
      final uRes = results[0];
      final iRes = results[1];
      final List clients = uRes['users'] ?? uRes['data'] ?? [];
      final List ints = iRes['data'] ?? iRes['interventions'] ?? [];

      setState(() {
        _clients = clients.map((j) {
          final u = UserModel.fromJson(j);
          final userInts = ints.where((i) => i['client_id'] == u.id).toList();
          return _ClientData(
            user: u,
            intCount: userInts.length,
            lastInt: userInts.isNotEmpty ? userInts.first : null,
          );
        }).toList();
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _openChat(_ClientData client) async {
    setState(() {
      _selected = client;
      _loadingChat = true;
      _showInfo = false;
    });
    try {
      final res = await _api.getDiscussion(client.user.id);
      final List msgs = res['messages'] ?? [];
      setState(() {
        _messages = msgs.cast<Map<String, dynamic>>();
        _loadingChat = false;
      });
      WidgetsBinding.instance.addPostFrameCallback((_) => _scrollToBottom());
    } catch (_) {
      setState(() => _loadingChat = false);
    }
  }

  Future<void> _sendMessage() async {
    final text = _msgCtrl.text.trim();
    if (text.isEmpty || _selected == null) return;
    _msgCtrl.clear();
    try {
      await _api.sendDirectMessage(receiverId: _selected!.user.id, text: text);
      await _openChat(_selected!);
    } catch (_) {}
  }

  void _scrollToBottom() {
    if (_scrollCtrl.hasClients) {
      _scrollCtrl.animateTo(
        _scrollCtrl.position.maxScrollExtent,
        duration: const Duration(milliseconds: 300),
        curve: Curves.easeOut,
      );
    }
  }

  List<_ClientData> get _filtered => _clients.where((c) {
        final q = _searchQuery.toLowerCase();
        return c.user.fullName.toLowerCase().contains(q) ||
            (c.user.telephone ?? '').contains(q);
      }).toList();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: widget.drawer,
      body: Column(
        children: [
          // App bar
          Container(
            decoration: const BoxDecoration(gradient: AppTheme.headerGradient),
            child: SafeArea(
              child: Padding(
                padding:
                    const EdgeInsets.symmetric(horizontal: 8, vertical: 8),
                child: Row(
                  children: [
                    Builder(
                      builder: (ctx) => IconButton(
                        icon: const Icon(Icons.menu, color: AppTheme.textPrimary),
                        onPressed: () => Scaffold.of(ctx).openDrawer(),
                      ),
                    ),
                    if (_selected != null) ...[
                      IconButton(
                        icon: const Icon(Icons.arrow_back, color: AppTheme.textPrimary),
                        onPressed: () => setState(() {
                          _selected = null;
                          _showInfo = false;
                        }),
                      ),
                    ],
                    Expanded(
                      child: Text(
                        _selected != null
                            ? _selected!.user.fullName
                            : 'Gestion Clients',
                        style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontSize: 18,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                    if (_selected != null)
                      IconButton(
                        icon: Icon(
                          Icons.info_outline,
                          color: _showInfo
                              ? AppTheme.primary
                              : AppTheme.textPrimary,
                        ),
                        onPressed: () =>
                            setState(() => _showInfo = !_showInfo),
                      ),
                  ],
                ),
              ),
            ),
          ),

          // Body
          Expanded(
            child: _loading
                ? const Center(
                    child: CircularProgressIndicator(color: AppTheme.primary))
                : _selected == null
                    ? _buildClientList()
                    : _showInfo
                        ? _buildInfoPanel()
                        : _buildChat(),
          ),
        ],
      ),
    );
  }

  // ─── Liste clients ───────────────────────────────────────
  Widget _buildClientList() {
    return Column(
      children: [
        // Barre de recherche
        Padding(
          padding: const EdgeInsets.all(12),
          child: TextField(
            controller: _searchCtrl,
            onChanged: (v) => setState(() => _searchQuery = v),
            style: const TextStyle(color: AppTheme.textPrimary),
            decoration: InputDecoration(
              hintText: 'Rechercher un client...',
              hintStyle: const TextStyle(color: AppTheme.textMuted),
              prefixIcon:
                  const Icon(Icons.search, color: AppTheme.textMuted, size: 20),
              filled: true,
              fillColor: AppTheme.bgSurface,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(16),
                borderSide: BorderSide.none,
              ),
              contentPadding: const EdgeInsets.symmetric(vertical: 10),
            ),
          ),
        ),

        // Compteur
        Padding(
          padding: const EdgeInsets.only(left: 16, bottom: 8),
          child: Row(
            children: [
              Text(
                '${_filtered.length} client${_filtered.length > 1 ? 's' : ''}',
                style: const TextStyle(
                    color: AppTheme.textMuted,
                    fontSize: 11,
                    fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),

        // Liste
        Expanded(
          child: _filtered.isEmpty
              ? const EmptyState(
                  message: 'Aucun client trouvé',
                  icon: Icons.people_outline)
              : RefreshIndicator(
                  color: AppTheme.primary,
                  onRefresh: _loadClients,
                  child: ListView.builder(
                    itemCount: _filtered.length,
                    itemBuilder: (_, i) => _buildClientTile(_filtered[i]),
                  ),
                ),
        ),
      ],
    );
  }

  Widget _buildClientTile(_ClientData c) {
    final isSelected = _selected?.user.id == c.user.id;
    return InkWell(
      onTap: () => _openChat(c),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        decoration: BoxDecoration(
          color: isSelected
              ? AppTheme.primary.withValues(alpha: 0.08)
              : Colors.transparent,
          border: Border(
            left: BorderSide(
              color: isSelected ? AppTheme.primary : Colors.transparent,
              width: 3,
            ),
            bottom: BorderSide(color: AppTheme.border, width: 0.5),
          ),
        ),
        child: Row(
          children: [
            // Avatar
            Stack(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    color: AppTheme.bgSurface,
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Center(
                    child: Text(
                      '${c.user.prenom != null && c.user.prenom!.isNotEmpty ? c.user.prenom![0] : ''}${c.user.nom.isNotEmpty ? c.user.nom[0] : ''}'
                          .toUpperCase(),
                      style: const TextStyle(
                          color: AppTheme.textPrimary,
                          fontWeight: FontWeight.w900,
                          fontSize: 14),
                    ),
                  ),
                ),
                Positioned(
                  right: 0,
                  bottom: 0,
                  child: Container(
                    width: 12,
                    height: 12,
                    decoration: BoxDecoration(
                      color: const Color(0xFF25D366),
                      shape: BoxShape.circle,
                      border: Border.all(color: AppTheme.bgCard, width: 2),
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(width: 12),

            // Infos
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          c.user.fullName,
                          style: const TextStyle(
                              color: AppTheme.textPrimary,
                              fontWeight: FontWeight.w700,
                              fontSize: 14),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                      if (c.intCount > 0)
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 6, vertical: 2),
                          decoration: BoxDecoration(
                            color: AppTheme.primary.withValues(alpha: 0.15),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            '${c.intCount}',
                            style: const TextStyle(
                                color: AppTheme.primary,
                                fontSize: 10,
                                fontWeight: FontWeight.w900),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Row(
                    children: [
                      const Icon(Icons.phone_outlined,
                          size: 11, color: AppTheme.textMuted),
                      const SizedBox(width: 4),
                      Text(
                        c.user.telephone ?? 'Aucun téléphone',
                        style: const TextStyle(
                            color: AppTheme.textMuted, fontSize: 11),
                      ),
                    ],
                  ),
                ],
              ),
            ),
            const Icon(Icons.chevron_right,
                color: AppTheme.textMuted, size: 18),
          ],
        ),
      ),
    );
  }

  // ─── Chat ────────────────────────────────────────────────
  Widget _buildChat() {
    final myId = context.read<AuthProvider>().user?.id;
    return Column(
      children: [
        // Messages
        Expanded(
          child: Container(
            color: const Color(0xFF1A1A2E),
            child: _loadingChat
                ? const Center(
                    child:
                        CircularProgressIndicator(color: AppTheme.primary))
                : _messages.isEmpty
                    ? Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.chat_bubble_outline,
                                color: AppTheme.textMuted.withValues(alpha: 0.3),
                                size: 64),
                            const SizedBox(height: 12),
                            const Text(
                              'Aucun message.\nDémarrez la discussion.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                  color: AppTheme.textMuted, fontSize: 13),
                            ),
                          ],
                        ),
                      )
                    : ListView.builder(
                        controller: _scrollCtrl,
                        padding: const EdgeInsets.all(16),
                        itemCount: _messages.length,
                        itemBuilder: (_, i) {
                          final m = _messages[i];
                          final isMe = m['sender_id'] == myId ||
                              m['sender_role'] == 'admin';
                          return _buildBubble(m, isMe);
                        },
                      ),
          ),
        ),

        // Input
        Container(
          padding: const EdgeInsets.fromLTRB(12, 8, 8, 12),
          decoration: BoxDecoration(
            color: AppTheme.bgCard,
            border: Border(top: BorderSide(color: AppTheme.border)),
          ),
          child: SafeArea(
            top: false,
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _msgCtrl,
                    style: const TextStyle(color: AppTheme.textPrimary),
                    minLines: 1,
                    maxLines: 4,
                    decoration: InputDecoration(
                      hintText: 'Écrivez votre message...',
                      hintStyle: const TextStyle(color: AppTheme.textMuted),
                      filled: true,
                      fillColor: AppTheme.bgSurface,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(24),
                        borderSide: BorderSide.none,
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                          horizontal: 18, vertical: 10),
                    ),
                    onSubmitted: (_) => _sendMessage(),
                  ),
                ),
                const SizedBox(width: 8),
                GestureDetector(
                  onTap: _sendMessage,
                  child: Container(
                    width: 48,
                    height: 48,
                    decoration: BoxDecoration(
                      gradient: AppTheme.primaryGradient,
                      shape: BoxShape.circle,
                      boxShadow: AppTheme.primaryShadow,
                    ),
                    child: const Icon(Icons.send_rounded,
                        color: Colors.white, size: 20),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildBubble(Map<String, dynamic> m, bool isMe) {
    final time = m['created_at'] != null
        ? DateFormat('HH:mm').format(DateTime.parse(m['created_at']).toLocal())
        : '';
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: const EdgeInsets.only(bottom: 8),
        constraints:
            BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.75),
        padding:
            const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          color: isMe ? AppTheme.primary : AppTheme.bgCard,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(18),
            topRight: const Radius.circular(18),
            bottomLeft: Radius.circular(isMe ? 18 : 4),
            bottomRight: Radius.circular(isMe ? 4 : 18),
          ),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.15),
              blurRadius: 4,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.end,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              m['text'] ?? '',
              style: TextStyle(
                  color: isMe ? Colors.white : AppTheme.textPrimary,
                  fontSize: 14),
            ),
            const SizedBox(height: 4),
            Text(
              time,
              style: TextStyle(
                  color: isMe
                      ? Colors.white.withValues(alpha: 0.6)
                      : AppTheme.textMuted,
                  fontSize: 9,
                  fontWeight: FontWeight.w700),
            ),
          ],
        ),
      ),
    );
  }

  // ─── Panneau info client ─────────────────────────────────
  Widget _buildInfoPanel() {
    final c = _selected!;
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          const SizedBox(height: 16),
          // Avatar grand format
          Container(
            width: 80,
            height: 80,
            decoration: BoxDecoration(
              gradient: AppTheme.primaryGradient,
              borderRadius: BorderRadius.circular(28),
              boxShadow: AppTheme.primaryShadow,
            ),
            child: Center(
              child: Text(
                '${c.user.prenom != null && c.user.prenom!.isNotEmpty ? c.user.prenom![0] : ''}${c.user.nom.isNotEmpty ? c.user.nom[0] : ''}'
                    .toUpperCase(),
                style: const TextStyle(
                    color: Colors.white,
                    fontSize: 28,
                    fontWeight: FontWeight.w900),
              ),
            ),
          ),
          const SizedBox(height: 14),
          Text(
            c.user.fullName,
            style: const TextStyle(
                color: AppTheme.textPrimary,
                fontSize: 20,
                fontWeight: FontWeight.w800),
          ),
          const SizedBox(height: 4),
          const Text(
            'CLIENT FASORIEL',
            style: TextStyle(
                color: AppTheme.primary,
                fontSize: 10,
                fontWeight: FontWeight.w900,
                letterSpacing: 1.5),
          ),
          const SizedBox(height: 24),

          // Coordonnées
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('COORDONNÉES',
                    style: TextStyle(
                        color: AppTheme.textMuted,
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8)),
                const SizedBox(height: 12),
                _infoRow(Icons.phone_outlined, c.user.telephone ?? '-'),
                if (c.user.email.isNotEmpty)
                  _infoRow(Icons.email_outlined, c.user.email),
                if (c.user.adresse != null)
                  _infoRow(Icons.location_on_outlined, c.user.adresse!),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Activité
          AppCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text("RÉSUMÉ D'ACTIVITÉ",
                    style: TextStyle(
                        color: AppTheme.textMuted,
                        fontSize: 10,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8)),
                const SizedBox(height: 14),
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: AppTheme.primary.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Column(
                          children: [
                            Text(
                              '${c.intCount}',
                              style: const TextStyle(
                                  color: AppTheme.primary,
                                  fontSize: 28,
                                  fontWeight: FontWeight.w900),
                            ),
                            const Text('Missions',
                                style: TextStyle(
                                    color: AppTheme.primary,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Container(
                        padding: const EdgeInsets.all(16),
                        decoration: BoxDecoration(
                          color: AppTheme.warning.withValues(alpha: 0.1),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: Column(
                          children: [
                            Text(
                              c.lastInt != null ? '1' : '0',
                              style: const TextStyle(
                                  color: AppTheme.warning,
                                  fontSize: 28,
                                  fontWeight: FontWeight.w900),
                            ),
                            const Text('En cours',
                                style: TextStyle(
                                    color: AppTheme.warning,
                                    fontSize: 10,
                                    fontWeight: FontWeight.w700)),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),

          // Actions
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: () {
                setState(() => _showInfo = false);
                // Navigate to interventions tab filtered for this client
                adminHomeTabNotifier.value = 1;
              },
              icon: const Icon(Icons.list_alt_outlined, size: 18),
              label: const Text('Voir ses interventions',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.bgSurface,
                foregroundColor: AppTheme.textPrimary,
                elevation: 0,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14)),
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
            ),
          ),
          const SizedBox(height: 8),
          SizedBox(
            width: double.infinity,
            child: ElevatedButton.icon(
              onPressed: () => setState(() => _showInfo = false),
              icon: const Icon(Icons.chat_bubble_outline, size: 18),
              label: const Text('Ouvrir le chat',
                  style: TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
              style: ElevatedButton.styleFrom(
                backgroundColor: AppTheme.primary,
                foregroundColor: Colors.white,
                elevation: 0,
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(14)),
                padding: const EdgeInsets.symmetric(vertical: 14),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _infoRow(IconData icon, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Icon(icon, size: 16, color: AppTheme.textMuted),
          const SizedBox(width: 10),
          Expanded(
            child: Text(value,
                style: const TextStyle(
                    color: AppTheme.textPrimary,
                    fontSize: 13,
                    fontWeight: FontWeight.w600)),
          ),
        ],
      ),
    );
  }
}

// ─── Data model ───────────────────────────────────────────────
class _ClientData {
  final UserModel user;
  final int intCount;
  final Map<String, dynamic>? lastInt;
  const _ClientData(
      {required this.user, required this.intCount, this.lastInt});
}
