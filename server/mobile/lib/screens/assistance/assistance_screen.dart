import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/demarche_service.dart';
import '../../services/settings_service.dart';
import '../../widgets/common/mk_widgets.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

class AssistanceScreen extends StatefulWidget {
  final int demarcheId;
  const AssistanceScreen({super.key, required this.demarcheId});

  @override
  State<AssistanceScreen> createState() => _AssistanceScreenState();
}

class _AssistanceScreenState extends State<AssistanceScreen>
    with SingleTickerProviderStateMixin {
  final DemarcheService _demarcheService = DemarcheService();
  final SettingsService _settingsService = SettingsService();
  late TabController _tabCtrl;

  Map<String, dynamic>? _demarche;
  Map<String, dynamic>? _appSettings;
  List<dynamic> _locations = [];
  List<dynamic> _faqs = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 3, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final results = await Future.wait([
        _demarcheService.getDemarcheDetail(widget.demarcheId),
        _settingsService.getAppSettings(),
        _demarcheService.getSubmissionLocations(widget.demarcheId),
        _demarcheService.getFaqs(widget.demarcheId),
      ]);
      _demarche = results[0] as Map<String, dynamic>;
      _appSettings = results[1] as Map<String, dynamic>;
      _locations = results[2] as List;
      _faqs = results[3] as List;
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    if (_isLoading) {
      return Scaffold(
        appBar: AppBar(),
        body: const MkLoader(),
      );
    }

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(kToolbarHeight + 46),
        child: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: AppBar(
              backgroundColor: Colors.white.withValues(alpha: 0.88),
              title: Text(lang.t('assistance.title')),
              bottom: TabBar(
                controller: _tabCtrl,
                splashFactory: InkSparkle.splashFactory,
                tabs: [
                  Tab(text: lang.t('assistance.contacts')),
                  Tab(text: lang.t('assistance.locations')),
                  Tab(text: lang.t('assistance.faq')),
                ],
              ),
            ),
          ),
        ),
      ),
      body: TabBarView(
        controller: _tabCtrl,
        children: [
          _buildContacts(lang),
          _buildLocations(lang),
          _buildFaq(lang),
        ],
      ),
    );
  }

  Widget _buildContacts(LanguageProvider lang) {
    final phone = _appSettings?['support_phone'];
    final email = _appSettings?['support_email'];

    return ListView(
      physics: const BouncingScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        20,
        MediaQuery.of(context).padding.top + kToolbarHeight + 58,
        20,
        100,
      ),
      children: [
        // Demarche info card
        if (_demarche != null) ...[
          MkCard(
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: MikandaColors.primary.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.description_rounded,
                    size: 20,
                    color: MikandaColors.primary,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _demarche!['name'] ?? '',
                        style: const TextStyle(
                          fontSize: 15,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      if (_demarche!['category_name'] != null) ...[
                        const SizedBox(height: 3),
                        Text(
                          _demarche!['category_name'],
                          style: const TextStyle(
                            fontSize: 13,
                            color: MikandaColors.textMuted,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
        ],

        // Quick actions
        MkSectionHeader(
          title: lang.t('assistance.quickActions'),
          subtitle: 'Contactez-nous rapidement',
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            if (phone != null)
              Expanded(
                child: _QuickAction(
                  icon: Icons.phone_rounded,
                  label: lang.t('assistance.call'),
                  color: MikandaColors.success,
                  onTap: () {
                    MkHaptics.light();
                    launchUrl(Uri.parse('tel:$phone'));
                  },
                ),
              ),
            if (phone != null && email != null) const SizedBox(width: 12),
            if (email != null)
              Expanded(
                child: _QuickAction(
                  icon: Icons.email_outlined,
                  label: lang.t('assistance.email'),
                  color: MikandaColors.info,
                  onTap: () {
                    MkHaptics.light();
                    launchUrl(Uri.parse('mailto:$email'));
                  },
                ),
              ),
            if (_locations.isNotEmpty) ...[
              const SizedBox(width: 12),
              Expanded(
                child: _QuickAction(
                  icon: Icons.map_outlined,
                  label: lang.t('assistance.viewMap'),
                  color: MikandaColors.accent,
                  onTap: () {
                    MkHaptics.light();
                    _tabCtrl.animateTo(1);
                  },
                ),
              ),
            ],
          ],
        ),
        const SizedBox(height: 24),

        // Contact details
        if (phone != null || email != null) ...[
          MkSectionHeader(
            title: lang.t('assistance.contactDetails'),
            subtitle: 'Informations de contact',
          ),
          const SizedBox(height: 10),
          MkCard(
            child: Column(
              children: [
                if (phone != null)
                  _ContactRow(
                    icon: Icons.phone_rounded,
                    color: MikandaColors.success,
                    title: phone,
                    subtitle: 'Téléphone',
                    onTap: () => launchUrl(Uri.parse('tel:$phone')),
                  ),
                if (phone != null && email != null) const MkDivider(),
                if (email != null)
                  _ContactRow(
                    icon: Icons.email_outlined,
                    color: MikandaColors.info,
                    title: email,
                    subtitle: 'Email',
                    onTap: () => launchUrl(Uri.parse('mailto:$email')),
                  ),
              ],
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildLocations(LanguageProvider lang) {
    if (_locations.isEmpty) {
      return Padding(
        padding: EdgeInsets.only(
          top: MediaQuery.of(context).padding.top + kToolbarHeight + 80,
        ),
        child: const MkEmptyState(
          icon: Icons.location_off_rounded,
          title: 'Aucun lieu de dépôt',
        ),
      );
    }

    return ListView.builder(
      physics: const BouncingScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        20,
        MediaQuery.of(context).padding.top + kToolbarHeight + 58,
        20,
        100,
      ),
      itemCount: _locations.length,
      itemBuilder: (_, i) {
        final l = _locations[i] as Map<String, dynamic>;
        return Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: MkCard(
            onTap: () {
              MkHaptics.light();
              if (l['latitude'] != null && l['longitude'] != null) {
                context.push(
                  '/map?lat=${l['latitude']}&lng=${l['longitude']}&name=${Uri.encodeComponent(l['name'] ?? '')}',
                );
              }
            },
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      width: 40,
                      height: 40,
                      decoration: BoxDecoration(
                        color: MikandaColors.accent.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(
                        Icons.location_on_rounded,
                        color: MikandaColors.accent,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        l['name'] ?? '',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: MikandaColors.bgSubtle,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Icon(
                        Icons.directions_rounded,
                        size: 15,
                        color: MikandaColors.textMuted,
                      ),
                    ),
                  ],
                ),
                if (l['address'] != null) ...[
                  const SizedBox(height: 10),
                  Row(
                    children: [
                      Icon(Icons.location_on_outlined, size: 14, color: MikandaColors.textMuted),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          l['address'],
                          style: const TextStyle(
                            fontSize: 13,
                            color: MikandaColors.textSecondary,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
                if (l['commune'] != null) ...[
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Icon(Icons.map_outlined, size: 14, color: MikandaColors.textMuted),
                      const SizedBox(width: 6),
                      Text(
                        'Commune: ${l['commune']}',
                        style: const TextStyle(
                          fontSize: 12,
                          color: MikandaColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ],
                if (l['hours'] != null) ...[
                  const SizedBox(height: 4),
                  Row(
                    children: [
                      Icon(Icons.access_time_rounded, size: 14, color: MikandaColors.textMuted),
                      const SizedBox(width: 6),
                      Text(
                        l['hours'],
                        style: const TextStyle(
                          fontSize: 12,
                          color: MikandaColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildFaq(LanguageProvider lang) {
    if (_faqs.isEmpty) {
      return Padding(
        padding: EdgeInsets.only(
          top: MediaQuery.of(context).padding.top + kToolbarHeight + 80,
        ),
        child: const MkEmptyState(
          icon: Icons.help_outline_rounded,
          title: 'Aucune FAQ',
        ),
      );
    }

    return ListView.builder(
      physics: const BouncingScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        20,
        MediaQuery.of(context).padding.top + kToolbarHeight + 58,
        20,
        100,
      ),
      itemCount: _faqs.length,
      itemBuilder: (_, i) {
        final faq = _faqs[i] as Map<String, dynamic>;
        return _FaqExpansion(
          question: faq['question'] ?? '',
          answer: faq['answer'] ?? '',
          index: i + 1,
        );
      },
    );
  }
}

// ─── Quick action ───────────────────────────────────────

class _QuickAction extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;
  const _QuickAction({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 18),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.06),
          borderRadius: BorderRadius.circular(kBorderRadiusLg),
          border: Border.all(color: color.withValues(alpha: 0.15)),
        ),
        child: Column(
          children: [
            Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.10),
                borderRadius: BorderRadius.circular(12),
              ),
              child: Icon(icon, color: color, size: 20),
            ),
            const SizedBox(height: 8),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: color,
              ),
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    );
  }
}

// ─── Contact row ────────────────────────────────────────

class _ContactRow extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title;
  final String subtitle;
  final VoidCallback onTap;
  const _ContactRow({
    required this.icon,
    required this.color,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(kBorderRadiusLg),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Row(
          children: [
            Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: color.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: color, size: 18),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    subtitle,
                    style: const TextStyle(
                      fontSize: 12,
                      color: MikandaColors.textMuted,
                    ),
                  ),
                ],
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              size: 20,
              color: MikandaColors.textMuted,
            ),
          ],
        ),
      ),
    );
  }
}

// ─── FAQ expansion ──────────────────────────────────────

class _FaqExpansion extends StatefulWidget {
  final String question;
  final String answer;
  final int index;
  const _FaqExpansion({
    required this.question,
    required this.answer,
    required this.index,
  });

  @override
  State<_FaqExpansion> createState() => _FaqExpansionState();
}

class _FaqExpansionState extends State<_FaqExpansion> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: MkCard(
        onTap: () {
          MkHaptics.selection();
          setState(() => _expanded = !_expanded);
        },
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: MikandaColors.accent.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(9),
                  ),
                  child: Center(
                    child: Text(
                      '${widget.index}',
                      style: const TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                        color: MikandaColors.accent,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    widget.question,
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                    ),
                  ),
                ),
                const SizedBox(width: 8),
                AnimatedRotation(
                  turns: _expanded ? 0.5 : 0,
                  duration: const Duration(milliseconds: 220),
                  child: const Icon(
                    Icons.expand_more_rounded,
                    size: 20,
                    color: MikandaColors.textMuted,
                  ),
                ),
              ],
            ),
            if (_expanded) ...[
              const SizedBox(height: 12),
              Padding(
                padding: const EdgeInsets.only(left: 44),
                child: Text(
                  widget.answer,
                  style: const TextStyle(
                    fontSize: 13,
                    color: MikandaColors.textSecondary,
                    height: 1.5,
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
