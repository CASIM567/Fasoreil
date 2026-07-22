import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../providers/auth_provider.dart';
import '../../providers/other_providers.dart';
import '../../utils/app_theme.dart';
import '../../models/models.dart';

// ============================================================
// support_chat_screen.dart — Chat client ↔ Support (style Web SupportChat)
// Auto-connecte au premier admin disponible.
// ============================================================

class SupportChatScreen extends StatefulWidget {
  const SupportChatScreen({super.key});

  @override
  State<SupportChatScreen> createState() => _SupportChatScreenState();
}

class _SupportChatScreenState extends State<SupportChatScreen> {
  final _ctrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  String? _adminId;
  bool _loading = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _initChat());
  }

  @override
  void dispose() {
    _ctrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _initChat() async {
    setState(() => _loading = true);
    final chat = context.read<ChatProvider>();

    // Charger les contacts pour trouver l'admin
    await chat.loadContacts();

    // Chercher l'admin dans les contacts
    UserModel? admin;
    try {
      admin = chat.contacts.firstWhere((c) => c.role == 'admin');
    } catch (_) {
      admin = null;
    }

    if (admin != null && mounted) {
      setState(() => _adminId = admin!.id);
      await chat.loadDiscussion(admin.id);
    }

    if (mounted) setState(() => _loading = false);
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _send() async {
    final text = _ctrl.text.trim();
    if (text.isEmpty || _adminId == null) return;
    setState(() => _sending = true);
    _ctrl.clear();
    await context.read<ChatProvider>().sendMessage(
          contenu: text,
          destinataireId: _adminId,
        );
    setState(() => _sending = false);
    _scrollToBottom();
  }

  @override
  Widget build(BuildContext context) {
    final chat = context.watch<ChatProvider>();
    final me = context.watch<AuthProvider>().user?.id;

    return Scaffold(
      backgroundColor: AppTheme.bgSurface,
      body: SafeArea(
        child: Column(
          children: [
            // ── Header (style Web) ──
            Container(
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 14),
              color: AppTheme.bgSurface,
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Messagerie Support',
                          style: TextStyle(
                            color: AppTheme.textPrimary,
                            fontSize: 22,
                            fontWeight: FontWeight.w900,
                            height: 1.1,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          'Ligne directe avec l\'assistance Fasoriel',
                          style: TextStyle(
                            color: AppTheme.textMuted,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.8,
                          ),
                        ),
                      ],
                    ),
                  ),
                  // "Support en ligne" pill
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 7),
                    decoration: BoxDecoration(
                      color: AppTheme.success.withValues(alpha: 0.1),
                      borderRadius: BorderRadius.circular(20),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 7,
                          height: 7,
                          decoration: const BoxDecoration(
                            color: AppTheme.success,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: 6),
                        const Text(
                          'Support en ligne',
                          style: TextStyle(
                            color: AppTheme.success,
                            fontSize: 10,
                            fontWeight: FontWeight.w900,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            // ── Chat Area ──
            Expanded(
              child: Container(
                margin: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFFE5DDD5),
                  borderRadius: BorderRadius.circular(28),
                  image: const DecorationImage(
                    image: NetworkImage(
                        'https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png'),
                    opacity: 0.07,
                    repeat: ImageRepeat.repeat,
                  ),
                ),
                clipBehavior: Clip.hardEdge,
                child: _loading
                    ? Center(
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            const CircularProgressIndicator(
                                color: AppTheme.primary),
                            const SizedBox(height: 12),
                            Text(
                              'Connexion au service client...',
                              style: TextStyle(
                                color: AppTheme.textMuted,
                                fontSize: 11,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      )
                    : Column(
                        children: [
                          // Messages
                          Expanded(
                            child: ListView.builder(
                              controller: _scrollCtrl,
                              padding: const EdgeInsets.fromLTRB(14, 16, 14, 8),
                              itemCount: chat.messages.length +
                                  1, // +1 pour le header date
                              itemBuilder: (_, index) {
                                if (index == 0) {
                                  // Header "Aujourd'hui"
                                  return Center(
                                    child: Container(
                                      margin:
                                          const EdgeInsets.only(bottom: 16),
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 14, vertical: 5),
                                      decoration: BoxDecoration(
                                        color: Colors.white
                                            .withValues(alpha: 0.6),
                                        borderRadius:
                                            BorderRadius.circular(10),
                                      ),
                                      child: const Text(
                                        "Aujourd'hui",
                                        style: TextStyle(
                                          color: AppTheme.textMuted,
                                          fontSize: 11,
                                          fontWeight: FontWeight.w700,
                                        ),
                                      ),
                                    ),
                                  );
                                }
                                final m = chat.messages[index - 1];
                                final isMe = m.expediteurId == me;
                                return _MessageBubble(m: m, isMe: isMe);
                              },
                            ),
                          ),

                          // Empty state
                          if (chat.messages.isEmpty && !_loading)
                            Padding(
                              padding: const EdgeInsets.only(bottom: 32),
                              child: Column(
                                children: [
                                  const Icon(Icons.chat_bubble_outline_rounded,
                                      size: 56,
                                      color: Colors.black26),
                                  const SizedBox(height: 8),
                                  Text(
                                    'Démarrez la discussion pour\ntoute question ou réclamation.',
                                    textAlign: TextAlign.center,
                                    style: TextStyle(
                                      color: Colors.black38,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                        ],
                      ),
              ),
            ),

            // ── Input Area (style Web) ──
            Container(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
              color: AppTheme.bgSurface,
              child: Row(
                children: [
                  // Plus button
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: AppTheme.bgCard,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: AppTheme.border),
                    ),
                    child: const Icon(Icons.add_rounded,
                        size: 22, color: AppTheme.textMuted),
                  ),
                  const SizedBox(width: 8),

                  // Text input
                  Expanded(
                    child: Container(
                      decoration: BoxDecoration(
                        color: AppTheme.bgCard,
                        borderRadius: BorderRadius.circular(22),
                        border: Border.all(color: AppTheme.border),
                      ),
                      child: Row(
                        children: [
                          Expanded(
                            child: TextField(
                              controller: _ctrl,
                              style: const TextStyle(
                                color: AppTheme.textPrimary,
                                fontSize: 14.5,
                              ),
                              minLines: 1,
                              maxLines: 4,
                              textInputAction: TextInputAction.send,
                              onSubmitted: (_) => _send(),
                              decoration: InputDecoration(
                                hintText: 'Tapez votre message ici...',
                                hintStyle: TextStyle(
                                    color: AppTheme.textMuted,
                                    fontSize: 14),
                                border: InputBorder.none,
                                contentPadding:
                                    const EdgeInsets.symmetric(
                                        horizontal: 16, vertical: 12),
                              ),
                            ),
                          ),
                          // Send button (inside input)
                          GestureDetector(
                            onTap: _sending ? null : _send,
                            child: ValueListenableBuilder<TextEditingValue>(
                              valueListenable: _ctrl,
                              builder: (_, val, _) {
                                final hasText = val.text.trim().isNotEmpty;
                                return AnimatedContainer(
                                  duration:
                                      const Duration(milliseconds: 200),
                                  margin: const EdgeInsets.all(5),
                                  width: 40,
                                  height: 40,
                                  decoration: BoxDecoration(
                                    color: hasText
                                        ? AppTheme.primary
                                        : AppTheme.bgSurface,
                                    borderRadius: BorderRadius.circular(12),
                                  ),
                                  child: _sending
                                      ? const Center(
                                          child: SizedBox(
                                            width: 16,
                                            height: 16,
                                            child: CircularProgressIndicator(
                                                color: Colors.white,
                                                strokeWidth: 2),
                                          ),
                                        )
                                      : Icon(
                                          Icons.send_rounded,
                                          size: 18,
                                          color: hasText
                                              ? Colors.white
                                              : AppTheme.textMuted,
                                        ),
                                );
                              },
                            ),
                          ),
                        ],
                      ),
                    ),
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

// ── Bulle de message (style Web) ──
class _MessageBubble extends StatelessWidget {
  final MessageModel m;
  final bool isMe;

  const _MessageBubble({required this.m, required this.isMe});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        constraints: BoxConstraints(
            maxWidth: MediaQuery.of(context).size.width * 0.78),
        margin: const EdgeInsets.only(bottom: 6),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          gradient: isMe ? AppTheme.primaryGradient : null,
          color: isMe ? null : Colors.white,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(18),
            topRight: const Radius.circular(18),
            bottomLeft: Radius.circular(isMe ? 18 : 4),
            bottomRight: Radius.circular(isMe ? 4 : 18),
          ),
          boxShadow: const [
            BoxShadow(
              color: Color(0x12000000),
              blurRadius: 4,
              offset: Offset(0, 2),
            ),
          ],
          border: isMe
              ? null
              : Border.all(color: Colors.white.withValues(alpha: 0.1)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              m.contenu,
              style: TextStyle(
                color: isMe ? Colors.white : AppTheme.textPrimary,
                fontSize: 13.5,
                height: 1.35,
              ),
            ),
            const SizedBox(height: 4),
            Row(
              mainAxisSize: MainAxisSize.min,
              mainAxisAlignment: MainAxisAlignment.end,
              children: [
                const Spacer(),
                Text(
                  '${m.createdAt.hour.toString().padLeft(2, '0')}:${m.createdAt.minute.toString().padLeft(2, '0')}',
                  style: TextStyle(
                    color: isMe
                        ? Colors.white.withValues(alpha: 0.7)
                        : AppTheme.textMuted,
                    fontSize: 9.5,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (isMe) ...[
                  const SizedBox(width: 3),
                  Icon(
                    Icons.done_all_rounded,
                    size: 13,
                    color: Colors.white.withValues(alpha: 0.7),
                  ),
                ],
              ],
            ),
          ],
        ),
      ),
    );
  }
}
