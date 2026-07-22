import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../../api/api_service.dart';
import '../../models/models.dart';
import '../../providers/auth_provider.dart';
import '../../utils/app_theme.dart';
import '../../widgets/widgets.dart';
import 'admin_chat_detail_screen.dart';
import 'admin_home.dart';

class _ChatThread {
  final UserModel user;
  final String? lastMessage;
  final DateTime? lastTime;
  final int unreadCount;
  final bool isFromMe;

  const _ChatThread({
    required this.user,
    this.lastMessage,
    this.lastTime,
    this.unreadCount = 0,
    this.isFromMe = false,
  });
}

class SupportChatAdminScreen extends StatefulWidget {
  final Widget? drawer;
  const SupportChatAdminScreen({super.key, this.drawer});

  @override
  State<SupportChatAdminScreen> createState() => _SupportChatAdminScreenState();
}

class _SupportChatAdminScreenState extends State<SupportChatAdminScreen> {
  static const _waGreen = Color(0xFF25D366);

  final _api = ApiService();
  final _searchCtrl = TextEditingController();
  bool _loading = true;
  String _filter = 'all';
  List<_ChatThread> _threads = [];
  final Set<String> _readContactIds = {};

  @override
  void initState() {
    super.initState();
    _loadThreads();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadThreads() async {
    setState(() => _loading = true);
    try {
      final adminId = context.read<AuthProvider>().user?.id;
      final cl = await _api.getUsers(role: 'client');
      final tech = await _api.getUsers(role: 'technicien');
      final List clients = cl['users'] ?? [];
      final List techs = tech['users'] ?? [];
      final allUsers = [
        ...clients.map((j) => UserModel.fromJson(j)),
        ...techs.map((j) => UserModel.fromJson(j)),
      ];

      final previews = <String, _ChatThread>{};

      try {
        final recentRes = await _api.getRecentContacts();
        final List recent = recentRes['contacts'] ?? [];
        final recentIds = recent.map((c) => c['id'] as String).toSet();

        for (final id in recentIds) {
          final preview = await _buildPreview(id, adminId);
          if (preview != null) previews[id] = preview;
        }
      } catch (_) {}

      _threads = allUsers.map((user) {
        final preview = previews[user.id];
        final read = _readContactIds.contains(user.id);
        return _ChatThread(
          user: user,
          lastMessage: preview?.lastMessage,
          lastTime: preview?.lastTime,
          unreadCount: read ? 0 : (preview?.unreadCount ?? 0),
          isFromMe: preview?.isFromMe ?? false,
        );
      }).toList();

      _threads.sort((a, b) {
        if (a.lastTime == null && b.lastTime == null) {
          return a.user.fullName.compareTo(b.user.fullName);
        }
        if (a.lastTime == null) return 1;
        if (b.lastTime == null) return -1;
        return b.lastTime!.compareTo(a.lastTime!);
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<_ChatThread?> _buildPreview(String userId, String? adminId) async {
    try {
      final res = await _api.getDiscussion(userId);
      final List data = res['messages'] ?? [];
      if (data.isEmpty) return null;
      final messages = data.map((j) => MessageModel.fromJson(j)).toList();
      final last = messages.last;
      final unread = adminId == null
          ? 0
          : messages.where((m) => m.expediteurId != adminId).length;
      return _ChatThread(
        user: UserModel(id: userId, email: '', nom: '', role: 'client'),
        lastMessage: last.contenu,
        lastTime: last.createdAt,
        unreadCount: unread,
        isFromMe: last.expediteurId == adminId,
      );
    } catch (_) {
      return null;
    }
  }

  int get _totalUnread => _threads.fold(0, (sum, t) => sum + t.unreadCount);

  List<_ChatThread> get _filteredThreads {
    final query = _searchCtrl.text.trim().toLowerCase();
    return _threads.where((t) {
      final name = t.user.fullName.toLowerCase();
      final phone = (t.user.telephone ?? '').toLowerCase();
      final matchesSearch =
          query.isEmpty || name.contains(query) || phone.contains(query) || t.user.email.toLowerCase().contains(query);
      if (!matchesSearch) return false;
      switch (_filter) {
        case 'unread':
          return t.unreadCount > 0;
        case 'client':
          return t.user.role == 'client';
        case 'technicien':
          return t.user.role == 'technicien';
        default:
          return true;
      }
    }).toList();
  }

  String _formatTime(DateTime dt) {
    final now = DateTime.now();
    final today = DateTime(now.year, now.month, now.day);
    final msgDay = DateTime(dt.year, dt.month, dt.day);
    if (msgDay == today) {
      return DateFormat('HH:mm').format(dt);
    }
    if (msgDay == today.subtract(const Duration(days: 1))) {
      return 'Hier';
    }
    if (now.difference(dt).inDays < 7) {
      return DateFormat('EEE', 'fr').format(dt);
    }
    return DateFormat('dd/MM/yy').format(dt);
  }

  Future<void> _openChat(_ChatThread thread) async {
    _readContactIds.add(thread.user.id);
    await Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => AdminChatDetailScreen(user: thread.user)),
    );
    await _loadThreads();
  }

  void _showNewChatSheet() {
    final sorted = List<_ChatThread>.from(_threads)
      ..sort((a, b) => a.user.fullName.compareTo(b.user.fullName));

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (ctx) {
        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.7,
          minChildSize: 0.4,
          maxChildSize: 0.95,
          builder: (_, scrollCtrl) => Column(
            children: [
              const SizedBox(height: 12),
              Container(
                width: 40,
                height: 4,
                decoration: BoxDecoration(
                  color: AppTheme.border,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const Padding(
                padding: EdgeInsets.all(16),
                child: Text(
                  'Nouvelle discussion',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700),
                ),
              ),
              Expanded(
                child: ListView.builder(
                  controller: scrollCtrl,
                  itemCount: sorted.length,
                  itemBuilder: (_, i) {
                    final t = sorted[i];
                    return ListTile(
                      leading: UserAvatar(user: t.user, size: 44),
                      title: Text(t.user.fullName, style: const TextStyle(fontWeight: FontWeight.w600)),
                      subtitle: Text(
                        t.user.role == 'client' ? 'Client' : 'Technicien',
                        style: const TextStyle(fontSize: 12),
                      ),
                      onTap: () {
                        Navigator.pop(ctx);
                        _openChat(t);
                      },
                    );
                  },
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final filtered = _filteredThreads;

    return Scaffold(
      drawer: widget.drawer,
      backgroundColor: Colors.white,
      body: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            _buildTopBar(),
            const Padding(
              padding: EdgeInsets.fromLTRB(16, 4, 16, 0),
              child: Text(
                'Discussions',
                style: TextStyle(
                  fontSize: 32,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                  letterSpacing: -0.5,
                ),
              ),
            ),
            _buildSearchBar(),
            _buildFilterChips(),
            const Divider(height: 1, color: AppTheme.border),
            Expanded(
              child: _loading
                  ? const Center(child: CircularProgressIndicator(color: AppTheme.primary))
                  : filtered.isEmpty
                      ? const Center(
                          child: Text(
                            'Aucune discussion',
                            style: TextStyle(color: AppTheme.textMuted, fontSize: 14),
                          ),
                        )
                      : RefreshIndicator(
                          color: AppTheme.primary,
                          onRefresh: _loadThreads,
                          child: ListView.separated(
                            physics: const AlwaysScrollableScrollPhysics(),
                            itemCount: filtered.length,
                            separatorBuilder: (_, _) => const Divider(
                              height: 1,
                              indent: 80,
                              color: AppTheme.borderLight,
                            ),
                            itemBuilder: (_, i) => _buildThreadTile(filtered[i]),
                          ),
                        ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTopBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(4, 4, 4, 0),
      child: Row(
        children: [
          IconButton(
            icon: const Icon(Icons.arrow_back, color: AppTheme.textPrimary),
            tooltip: 'Quitter la messagerie',
            onPressed: () => adminHomeTabNotifier.value = 0,
          ),
          if (widget.drawer != null)
            IconButton(
              icon: const Icon(Icons.menu, color: AppTheme.textPrimary),
              tooltip: 'Menu admin',
              onPressed: () => Scaffold.of(context).openDrawer(),
            )
          else
            PopupMenuButton<String>(
              icon: const Icon(Icons.more_vert, color: AppTheme.textPrimary),
              onSelected: (value) {
                if (value == 'refresh') _loadThreads();
              },
              itemBuilder: (_) => [
                const PopupMenuItem(value: 'refresh', child: Text('Actualiser')),
              ],
            ),
          const Spacer(),
          IconButton(
            icon: const Icon(Icons.refresh_rounded, color: AppTheme.textPrimary),
            onPressed: _loadThreads,
          ),
          IconButton(
            icon: const Icon(Icons.add_comment_outlined, color: AppTheme.textPrimary),
            onPressed: _showNewChatSheet,
          ),
        ],
      ),
    );
  }

  Widget _buildSearchBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: TextField(
        controller: _searchCtrl,
        onChanged: (_) => setState(() {}),
        style: const TextStyle(fontSize: 15),
        decoration: InputDecoration(
          hintText: 'Rechercher',
          hintStyle: const TextStyle(color: AppTheme.textMuted),
          prefixIcon: const Icon(Icons.search, color: AppTheme.textMuted, size: 22),
          filled: true,
          fillColor: const Color(0xFFF0F2F5),
          contentPadding: const EdgeInsets.symmetric(vertical: 0),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(12),
            borderSide: BorderSide.none,
          ),
        ),
      ),
    );
  }

  Widget _buildFilterChips() {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
      child: Row(
        children: [
          _filterChip('Toutes', 'all'),
          const SizedBox(width: 8),
          _filterChip('Non lues', 'unread', badge: _totalUnread),
          const SizedBox(width: 8),
          _filterChip('Clients', 'client'),
          const SizedBox(width: 8),
          _filterChip('Techniciens', 'technicien'),
        ],
      ),
    );
  }

  Widget _filterChip(String label, String value, {int badge = 0}) {
    final selected = _filter == value;
    final showBadge = value == 'unread' && badge > 0;

    return GestureDetector(
      onTap: () => setState(() => _filter = value),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
        decoration: BoxDecoration(
          color: selected ? const Color(0xFF111827) : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: selected ? const Color(0xFF111827) : AppTheme.border,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              showBadge ? '$label $badge' : label,
              style: TextStyle(
                color: selected ? Colors.white : AppTheme.textSecondary,
                fontSize: 13,
                fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildThreadTile(_ChatThread thread) {
    final hasUnread = thread.unreadCount > 0;
    final preview = thread.lastMessage ??
        (thread.user.role == 'client' ? 'Client · ${thread.user.telephone ?? thread.user.email}' : 'Technicien');

    return InkWell(
      onTap: () => _openChat(thread),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            UserAvatar(user: thread.user, size: 52),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          thread.user.fullName,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: hasUnread ? FontWeight.w700 : FontWeight.w600,
                            color: AppTheme.textPrimary,
                          ),
                        ),
                      ),
                      if (thread.lastTime != null)
                        Text(
                          _formatTime(thread.lastTime!),
                          style: TextStyle(
                            fontSize: 12,
                            color: hasUnread ? _waGreen : AppTheme.textMuted,
                            fontWeight: hasUnread ? FontWeight.w600 : FontWeight.normal,
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      if (thread.isFromMe && thread.lastMessage != null) ...[
                        Icon(
                          Icons.done_all_rounded,
                          size: 16,
                          color: hasUnread ? AppTheme.textMuted : const Color(0xFF53BDEB),
                        ),
                        const SizedBox(width: 4),
                      ],
                      Expanded(
                        child: Text(
                          preview,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 14,
                            color: hasUnread ? AppTheme.textPrimary : AppTheme.textMuted,
                            fontWeight: hasUnread ? FontWeight.w500 : FontWeight.normal,
                          ),
                        ),
                      ),
                      if (hasUnread)
                        Container(
                          margin: const EdgeInsets.only(left: 8),
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                          decoration: const BoxDecoration(
                            color: _waGreen,
                            shape: BoxShape.circle,
                          ),
                          constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
                          child: Center(
                            child: Text(
                              thread.unreadCount > 99 ? '99+' : '${thread.unreadCount}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
