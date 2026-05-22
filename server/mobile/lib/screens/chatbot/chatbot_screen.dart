import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/settings_service.dart';
import '../../widgets/common/mk_widgets.dart';

class ChatbotScreen extends StatefulWidget {
  const ChatbotScreen({super.key});

  @override
  State<ChatbotScreen> createState() => _ChatbotScreenState();
}

class _ChatbotScreenState extends State<ChatbotScreen> {
  final SettingsService _service = SettingsService();
  final _inputCtrl = TextEditingController();
  final _scrollCtrl = ScrollController();
  final List<_ChatMessage> _messages = [];
  List<dynamic> _topics = [];
  bool _isTyping = false;

  @override
  void initState() {
    super.initState();
    _loadTopics();
    _addBotMessage(
      'Bonjour ! 👋 Je suis l\'assistant Mikanda. Comment puis-je vous aider ?',
      suggestions: [
        'Démarches populaires',
        'Comment créer un pré-dossier ?',
        'Trouver un bureau',
      ],
    );
  }

  @override
  void dispose() {
    _inputCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadTopics() async {
    try {
      _topics = await _service.getChatbotTopics();
    } catch (_) {}
  }

  void _addBotMessage(String text, {List<String>? suggestions, List<dynamic>? faqs}) {
    _messages.add(_ChatMessage(
      isBot: true,
      text: text,
      suggestions: suggestions,
      faqs: faqs,
    ));
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollCtrl.hasClients) {
        _scrollCtrl.animateTo(
          _scrollCtrl.position.maxScrollExtent + 100,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _send([String? text]) async {
    final msg = text ?? _inputCtrl.text.trim();
    if (msg.isEmpty) return;
    _inputCtrl.clear();
    MkHaptics.light();

    setState(() {
      _messages.add(_ChatMessage(isBot: false, text: msg));
      _isTyping = true;
    });
    _scrollToBottom();

    try {
      final response = await _service.chatWithAI(msg);
      final answer = response['textResponse'] ?? response['text'] ?? '';

      if (answer.toString().isNotEmpty) {
        setState(() => _isTyping = false);
        _addBotMessage(answer.toString());
      } else {
        final result = await _service.searchChatbot(msg);
        final faqs = (result['results'] ?? result['faqs'] ?? []) as List;
        setState(() => _isTyping = false);
        if (faqs.isNotEmpty) {
          _addBotMessage('Voici ce que j\'ai trouvé :', faqs: faqs);
        } else {
          _addBotMessage('Désolé, je n\'ai pas trouvé de réponse. Essayez de reformuler votre question.');
        }
      }
    } catch (_) {
      setState(() => _isTyping = false);
      try {
        final result = await _service.searchChatbot(msg);
        final faqs = (result['results'] ?? result['faqs'] ?? []) as List;
        if (faqs.isNotEmpty) {
          _addBotMessage('Voici ce que j\'ai trouvé :', faqs: faqs);
        } else {
          _addBotMessage('Une erreur est survenue. Veuillez réessayer.');
        }
      } catch (_) {
        _addBotMessage('Une erreur est survenue. Veuillez réessayer.');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();
    final bottomPad = MediaQuery.of(context).padding.bottom;

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(kToolbarHeight),
        child: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: AppBar(
              backgroundColor: Colors.white.withValues(alpha: 0.88),
              title: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: MikandaColors.accent.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(Icons.smart_toy_rounded, size: 18, color: MikandaColors.accent),
                  ),
                  const SizedBox(width: 10),
                  Text(lang.t('chatbot.title')),
                ],
              ),
              actions: [
                if (_topics.isNotEmpty)
                  MkIconButton(
                    icon: Icons.topic_outlined,
                    onPressed: _showTopics,
                  ),
                const SizedBox(width: 4),
              ],
            ),
          ),
        ),
      ),
      body: Column(
        children: [
          // Messages
          Expanded(
            child: ListView.builder(
              controller: _scrollCtrl,
              physics: const BouncingScrollPhysics(),
              padding: EdgeInsets.fromLTRB(
                16,
                MediaQuery.of(context).padding.top + kToolbarHeight + 12,
                16,
                12,
              ),
              itemCount: _messages.length + (_isTyping ? 1 : 0),
              itemBuilder: (_, i) {
                if (i == _messages.length && _isTyping) return const _TypingIndicator();
                return _ChatBubble(
                  message: _messages[i],
                  onSuggestion: _send,
                );
              },
            ),
          ),

          // Input bar
          ClipRRect(
            child: BackdropFilter(
              filter: ImageFilter.blur(sigmaX: 20, sigmaY: 20),
              child: Container(
                padding: EdgeInsets.fromLTRB(16, 10, 10, bottomPad + 10),
                decoration: BoxDecoration(
                  color: Colors.white.withValues(alpha: 0.92),
                  border: Border(
                    top: BorderSide(
                      color: MikandaColors.border.withValues(alpha: 0.3),
                    ),
                  ),
                ),
                child: Row(
                  children: [
                    Expanded(
                      child: Container(
                        decoration: BoxDecoration(
                          color: MikandaColors.bgSubtle,
                          borderRadius: BorderRadius.circular(24),
                        ),
                        child: TextField(
                          controller: _inputCtrl,
                          textInputAction: TextInputAction.send,
                          onSubmitted: (_) => _send(),
                          decoration: InputDecoration(
                            hintText: lang.t('chatbot.placeholder'),
                            hintStyle: const TextStyle(
                              fontSize: 14,
                              color: MikandaColors.textMuted,
                            ),
                            border: InputBorder.none,
                            contentPadding: const EdgeInsets.symmetric(
                              horizontal: 18,
                              vertical: 12,
                            ),
                            isDense: true,
                          ),
                          style: const TextStyle(fontSize: 14),
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: MikandaColors.accent,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Material(
                        color: Colors.transparent,
                        borderRadius: BorderRadius.circular(14),
                        child: InkWell(
                          borderRadius: BorderRadius.circular(14),
                          onTap: () => _send(),
                          child: const Icon(Icons.send_rounded, size: 20, color: Colors.white),
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showTopics() {
    showMkBottomSheet(
      context,
      title: 'Sujets',
      child: ListView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: _topics.length,
        itemBuilder: (_, i) {
          final t = _topics[i];
          return ListTile(
            leading: Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: MikandaColors.accent.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.topic_outlined, color: MikandaColors.accent, size: 18),
            ),
            title: Text(
              t['name'] ?? '',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
            ),
            onTap: () {
              Navigator.pop(context);
              _send(t['name']);
            },
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
            ),
          );
        },
      ),
    );
  }
}

// ─── Message model ──────────────────────────────────────

class _ChatMessage {
  final bool isBot;
  final String text;
  final List<String>? suggestions;
  final List<dynamic>? faqs;
  _ChatMessage({
    required this.isBot,
    required this.text,
    this.suggestions,
    this.faqs,
  });
}

// ─── Chat bubble ────────────────────────────────────────

class _ChatBubble extends StatelessWidget {
  final _ChatMessage message;
  final Function(String) onSuggestion;
  const _ChatBubble({required this.message, required this.onSuggestion});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(
        crossAxisAlignment:
            message.isBot ? CrossAxisAlignment.start : CrossAxisAlignment.end,
        children: [
          // Bot avatar label
          if (message.isBot)
            Padding(
              padding: const EdgeInsets.only(bottom: 6, left: 4),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 22,
                    height: 22,
                    decoration: BoxDecoration(
                      color: MikandaColors.accent.withValues(alpha: 0.10),
                      borderRadius: BorderRadius.circular(7),
                    ),
                    child: const Icon(Icons.smart_toy_rounded, size: 13, color: MikandaColors.accent),
                  ),
                  const SizedBox(width: 6),
                  const Text(
                    'Mikanda',
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w500,
                      color: MikandaColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),

          // Bubble
          Container(
            constraints: BoxConstraints(
              maxWidth: MediaQuery.of(context).size.width * 0.78,
            ),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: message.isBot ? Colors.white : MikandaColors.accent,
              borderRadius: BorderRadius.only(
                topLeft: const Radius.circular(18),
                topRight: const Radius.circular(18),
                bottomLeft: Radius.circular(message.isBot ? 6 : 18),
                bottomRight: Radius.circular(message.isBot ? 18 : 6),
              ),
              boxShadow: [MikandaShadows.xs],
            ),
            child: Text(
              message.text,
              style: TextStyle(
                fontSize: 14,
                color: message.isBot ? MikandaColors.textPrimary : Colors.white,
                height: 1.45,
              ),
            ),
          ),

          // FAQs
          if (message.faqs != null && message.faqs!.isNotEmpty) ...[
            const SizedBox(height: 8),
            ...message.faqs!.map(
              (faq) => _FaqItem(faq: faq as Map<String, dynamic>),
            ),
          ],

          // Suggestion chips
          if (message.suggestions != null && message.suggestions!.isNotEmpty) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: message.suggestions!.map((s) {
                return GestureDetector(
                  onTap: () {
                    MkHaptics.selection();
                    onSuggestion(s);
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                    decoration: BoxDecoration(
                      color: MikandaColors.accent.withValues(alpha: 0.06),
                      borderRadius: BorderRadius.circular(20),
                      border: Border.all(
                        color: MikandaColors.accent.withValues(alpha: 0.25),
                      ),
                    ),
                    child: Text(
                      s,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: MikandaColors.accent,
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ],
        ],
      ),
    );
  }
}

// ─── FAQ item ───────────────────────────────────────────

class _FaqItem extends StatefulWidget {
  final Map<String, dynamic> faq;
  const _FaqItem({required this.faq});

  @override
  State<_FaqItem> createState() => _FaqItemState();
}

class _FaqItemState extends State<_FaqItem> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: GestureDetector(
        onTap: () {
          MkHaptics.selection();
          setState(() => _expanded = !_expanded);
        },
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 220),
          curve: Curves.easeInOut,
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: _expanded
                ? MikandaColors.accent.withValues(alpha: 0.04)
                : MikandaColors.bgSubtle,
            borderRadius: BorderRadius.circular(kBorderRadiusLg),
            border: _expanded
                ? Border.all(color: MikandaColors.accent.withValues(alpha: 0.15))
                : null,
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    width: 26,
                    height: 26,
                    decoration: BoxDecoration(
                      color: MikandaColors.accent.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(7),
                    ),
                    child: const Icon(Icons.help_outline_rounded, size: 14, color: MikandaColors.accent),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      widget.faq['question'] ?? '',
                      style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500),
                    ),
                  ),
                  AnimatedRotation(
                    turns: _expanded ? 0.5 : 0,
                    duration: const Duration(milliseconds: 220),
                    child: const Icon(Icons.expand_more_rounded, size: 18, color: MikandaColors.textMuted),
                  ),
                ],
              ),
              if (_expanded) ...[
                const SizedBox(height: 10),
                Padding(
                  padding: const EdgeInsets.only(left: 34),
                  child: Text(
                    widget.faq['answer'] ?? '',
                    style: const TextStyle(
                      fontSize: 13,
                      color: MikandaColors.textSecondary,
                      height: 1.45,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

// ─── Typing indicator ───────────────────────────────────

class _TypingIndicator extends StatelessWidget {
  const _TypingIndicator();

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(18),
              boxShadow: [MikandaShadows.xs],
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: List.generate(
                3,
                (i) => Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 2),
                  child: _DotAnimation(delay: i * 200),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _DotAnimation extends StatefulWidget {
  final int delay;
  const _DotAnimation({required this.delay});

  @override
  State<_DotAnimation> createState() => _DotAnimationState();
}

class _DotAnimationState extends State<_DotAnimation>
    with SingleTickerProviderStateMixin {
  late AnimationController _ctrl;
  late Animation<double> _anim;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    )..repeat(reverse: true);
    _anim = Tween<double>(begin: 0.3, end: 1.0).animate(
      CurvedAnimation(
        parent: _ctrl,
        curve: Interval(widget.delay / 600, 1.0),
      ),
    );
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _anim,
      builder: (_, __) => Opacity(
        opacity: _anim.value,
        child: Container(
          width: 7,
          height: 7,
          decoration: const BoxDecoration(
            color: MikandaColors.textMuted,
            shape: BoxShape.circle,
          ),
        ),
      ),
    );
  }
}
