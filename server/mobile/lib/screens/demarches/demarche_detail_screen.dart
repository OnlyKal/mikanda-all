import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../services/demarche_service.dart';
import '../../services/notification_service.dart';
import '../../widgets/common/mk_widgets.dart';

class DemarcheDetailScreen extends StatefulWidget {
  final int demarcheId;
  const DemarcheDetailScreen({super.key, required this.demarcheId});

  @override
  State<DemarcheDetailScreen> createState() => _DemarcheDetailScreenState();
}

class _DemarcheDetailScreenState extends State<DemarcheDetailScreen>
    with SingleTickerProviderStateMixin {
  final DemarcheService _service = DemarcheService();
  final HistoryService _history = HistoryService();
  late TabController _tabCtrl;

  Map<String, dynamic>? _demarche;
  List<dynamic> _steps = [];
  List<dynamic> _documents = [];
  List<dynamic> _faqs = [];
  List<dynamic> _locations = [];
  List<dynamic> _mistakes = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 6, vsync: this);
    _loadData();
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    try {
      final results = await Future.wait([
        _service.getDemarcheDetail(widget.demarcheId),
        _service.getSteps(widget.demarcheId),
        _service.getDocuments(widget.demarcheId),
        _service.getFaqs(widget.demarcheId),
        _service.getSubmissionLocations(widget.demarcheId),
        _service.getCommonMistakes(widget.demarcheId),
      ]);
      _demarche = results[0] as Map<String, dynamic>;
      _steps = results[1] as List<dynamic>;
      _documents = results[2] as List<dynamic>;
      _faqs = results[3] as List<dynamic>;
      _locations = results[4] as List<dynamic>;
      _mistakes = results[5] as List<dynamic>;

      final auth = context.read<AuthProvider>();
      if (auth.isAuthenticated) {
        _history.createEntry(widget.demarcheId).catchError((_) => <String, dynamic>{});
      }
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    if (_isLoading) {
      return Scaffold(appBar: AppBar(), body: const MkLoader());
    }
    if (_demarche == null) {
      return Scaffold(
        appBar: AppBar(),
        body: MkEmptyState(icon: Icons.error_outline, title: lang.t('common.error')),
      );
    }

    final d = _demarche!;
    final title = d['display_title'] ?? d['title'] ?? '';

    return Scaffold(
      body: NestedScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        headerSliverBuilder: (context, innerBoxIsScrolled) => [
          SliverAppBar(
            expandedHeight: 240,
            pinned: true,
            backgroundColor: MikandaColors.bgHero,
            foregroundColor: Colors.white,
            leading: IconButton(
              onPressed: () => Navigator.of(context).pop(),
              icon: Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(
                  color: Colors.black.withValues(alpha: 0.2),
                  shape: BoxShape.circle,
                ),
                child: const Icon(Icons.arrow_back_rounded, size: 20),
              ),
            ),
            actions: [
              IconButton(
                onPressed: () { MkHaptics.light(); /* share */ },
                icon: Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: Colors.black.withValues(alpha: 0.2),
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(Icons.share_rounded, size: 18),
                ),
              ),
              const SizedBox(width: 4),
            ],
            flexibleSpace: FlexibleSpaceBar(
              background: _buildHero(d, lang),
            ),
            title: innerBoxIsScrolled ? Text(title, style: const TextStyle(fontSize: 15)) : null,
          ),
          SliverPersistentHeader(
            pinned: true,
            delegate: _GlassTabBarDelegate(
              TabBar(
                controller: _tabCtrl,
                isScrollable: true,
                labelColor: MikandaColors.primary,
                unselectedLabelColor: MikandaColors.textMuted,
                indicatorColor: MikandaColors.primary,
                indicatorWeight: 2.5,
                indicatorSize: TabBarIndicatorSize.label,
                tabAlignment: TabAlignment.start,
                labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                unselectedLabelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w400),
                splashFactory: InkSparkle.splashFactory,
                tabs: [
                  Tab(text: lang.t('demarche.overview')),
                  Tab(text: lang.t('demarche.steps')),
                  Tab(text: lang.t('demarche.documents')),
                  Tab(text: lang.t('demarche.locations')),
                  Tab(text: 'FAQ'),
                  Tab(text: lang.t('demarche.assistance')),
                ],
              ),
            ),
          ),
        ],
        body: TabBarView(
          controller: _tabCtrl,
          children: [
            _buildOverviewTab(d, lang),
            _buildStepsTab(lang),
            _buildDocumentsTab(d, lang),
            _buildLocationsTab(lang),
            _buildFaqTab(),
            _buildAssistanceTab(d, lang),
          ],
        ),
      ),
    );
  }

  // ──────────── Hero ────────────

  Widget _buildHero(Map<String, dynamic> d, LanguageProvider lang) {
    return Container(
      decoration: BoxDecoration(
        color: MikandaColors.bgHero,
        gradient: LinearGradient(
          begin: Alignment.topCenter,
          end: Alignment.bottomCenter,
          colors: [MikandaColors.bgHero, MikandaColors.bgHero.withValues(alpha: 0.95)],
        ),
      ),
      padding: const EdgeInsets.fromLTRB(20, 90, 20, 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisAlignment: MainAxisAlignment.end,
        children: [
          // Badges row
          Row(
            children: [
              MkBadge.difficulty(d['difficulty'] ?? 'medium'),
              const SizedBox(width: 8),
              if (d['category_name'] != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.15),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(d['category_name'],
                      style: const TextStyle(fontSize: 11, color: Colors.white, fontWeight: FontWeight.w500)),
                ),
            ],
          ),
          const SizedBox(height: 12),
          Text(
            d['display_title'] ?? d['title'] ?? '',
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Colors.white, height: 1.3),
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
          ),
          const SizedBox(height: 14),
          // Stats row with dividers
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (d['estimated_time'] != null) ...[
                  _HeroStat(icon: Icons.schedule_rounded, value: d['estimated_time']),
                  _dot(),
                ],
                if (d['official_cost'] != null) ...[
                  _HeroStat(icon: Icons.payments_outlined, value: '${d['official_cost']} USD'),
                  _dot(),
                ],
                _HeroStat(icon: Icons.visibility_outlined, value: '${d['views_count'] ?? 0}'),
                _dot(),
                _HeroStat(icon: Icons.description_outlined, value: '${_documents.length} docs'),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _dot() => Padding(
    padding: const EdgeInsets.symmetric(horizontal: 8),
    child: Container(width: 3, height: 3, decoration: BoxDecoration(color: Colors.white.withValues(alpha: 0.4), shape: BoxShape.circle)),
  );

  // ──────────── Overview ────────────

  Widget _buildOverviewTab(Map<String, dynamic> d, LanguageProvider lang) {
    return ListView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      children: [
        // Description card
        MkCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: MikandaColors.primary.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(kBorderRadius),
                    ),
                    child: Icon(Icons.info_outline_rounded, size: 18, color: MikandaColors.primary),
                  ),
                  const SizedBox(width: 12),
                  Text(lang.t('demarche.description'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                ],
              ),
              const SizedBox(height: 12),
              Text(
                d['display_description'] ?? d['description'] ?? '',
                style: const TextStyle(fontSize: 14, color: MikandaColors.textSecondary, height: 1.65),
              ),
            ],
          ),
        ),

        // Objective
        if (d['display_objective'] != null || d['objective'] != null) ...[
          const SizedBox(height: 12),
          MkCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: MikandaColors.accent.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(kBorderRadius),
                      ),
                      child: Icon(Icons.track_changes_rounded, size: 18, color: MikandaColors.accent),
                    ),
                    const SizedBox(width: 12),
                    Text(lang.t('demarche.objective'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                  ],
                ),
                const SizedBox(height: 12),
                Text(
                  d['display_objective'] ?? d['objective'] ?? '',
                  style: const TextStyle(fontSize: 14, color: MikandaColors.textSecondary, height: 1.65),
                ),
              ],
            ),
          ),
        ],

        // Summary stats
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(child: _SummaryCard(icon: Icons.format_list_numbered_rounded, value: '${_steps.length}', label: lang.t('demarche.stepsCount'), color: MikandaColors.primary)),
            const SizedBox(width: 10),
            Expanded(child: _SummaryCard(icon: Icons.description_outlined, value: '${_documents.length}', label: lang.t('demarche.docsCount'), color: MikandaColors.accent)),
            const SizedBox(width: 10),
            Expanded(child: _SummaryCard(icon: Icons.location_on_outlined, value: '${_locations.length}', label: lang.t('demarche.locationsCount'), color: MikandaColors.accent)),
          ],
        ),

        // Checklist CTA
        const SizedBox(height: 16),
        SizedBox(
          width: double.infinity,
          child: ElevatedButton.icon(
            onPressed: () {
              MkHaptics.medium();
              context.push('/demarches/${widget.demarcheId}/checklist');
            },
            icon: const Icon(Icons.checklist_rounded, size: 20),
            label: Text(lang.t('demarche.startChecklist')),
            style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14)),
          ),
        ),

        // Common mistakes
        if (_mistakes.isNotEmpty) ...[
          const SizedBox(height: 24),
          MkSectionHeader(title: lang.t('demarche.commonMistakes'), subtitle: '${_mistakes.length} erreurs fréquentes'),
          const SizedBox(height: 10),
          MkCard(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
            child: Column(
              children: _mistakes.asMap().entries.map((entry) {
                final m = entry.value as Map<String, dynamic>;
                return Padding(
                  padding: EdgeInsets.only(top: entry.key == 0 ? 0 : 10, bottom: entry.key == _mistakes.length - 1 ? 0 : 10),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(4),
                        decoration: BoxDecoration(
                          color: MikandaColors.warning.withValues(alpha: 0.12),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: const Icon(Icons.warning_amber_rounded, size: 14, color: MikandaColors.warning),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          m['display_description'] ?? m['description'] ?? '',
                          style: const TextStyle(fontSize: 13, height: 1.5, color: MikandaColors.textSecondary),
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
            ),
          ),
        ],
        const SizedBox(height: 32),
      ],
    );
  }

  // ──────────── Steps ────────────

  Widget _buildStepsTab(LanguageProvider lang) {
    if (_steps.isEmpty) {
      return MkEmptyState(icon: Icons.format_list_numbered, title: lang.t('demarche.noSteps'));
    }
    return ListView.builder(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(20, 20, 20, 32),
      itemCount: _steps.length,
      itemBuilder: (context, index) {
        final step = _steps[index] as Map<String, dynamic>;
        final isLast = index == _steps.length - 1;
        return IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Timeline column
              Column(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                        colors: [MikandaColors.primary, MikandaColors.primary.withValues(alpha: 0.8)],
                      ),
                      shape: BoxShape.circle,
                      boxShadow: [
                        BoxShadow(color: MikandaColors.primary.withValues(alpha: 0.25), blurRadius: 8, offset: const Offset(0, 2)),
                      ],
                    ),
                    child: Center(
                      child: Text('${index + 1}', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 14)),
                    ),
                  ),
                  if (!isLast)
                    Expanded(
                      child: Container(
                        width: 2,
                        margin: const EdgeInsets.symmetric(vertical: 4),
                        decoration: BoxDecoration(
                          color: MikandaColors.borderLight,
                          borderRadius: BorderRadius.circular(1),
                        ),
                      ),
                    ),
                ],
              ),
              const SizedBox(width: 14),
              // Content
              Expanded(
                child: Padding(
                  padding: EdgeInsets.only(bottom: isLast ? 0 : 24),
                  child: MkCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          step['display_title'] ?? step['title'] ?? '',
                          style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          step['display_description'] ?? step['description'] ?? '',
                          style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary, height: 1.55),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  // ──────────── Documents ────────────

  Widget _buildDocumentsTab(Map<String, dynamic> d, LanguageProvider lang) {
    if (_documents.isEmpty) {
      return MkEmptyState(icon: Icons.description_outlined, title: lang.t('demarche.noDocuments'));
    }
    final mandatory = _documents.where((doc) => doc['is_mandatory'] == true).toList();
    final optional = _documents.where((doc) => doc['is_mandatory'] != true).toList();

    return ListView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      children: [
        // Checklist CTA
        MkCard(
          onTap: () {
            MkHaptics.light();
            context.push('/demarches/${widget.demarcheId}/checklist');
          },
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: MikandaColors.accent.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(kBorderRadiusLg),
                ),
                child: Icon(Icons.check_circle_outline_rounded, color: MikandaColors.accent, size: 22),
              ),
              const SizedBox(width: 14),
              Expanded(child: Text(lang.t('demarche.prepareChecklist'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
              const Icon(Icons.chevron_right_rounded, color: MikandaColors.textMuted, size: 22),
            ],
          ),
        ),
        if (mandatory.isNotEmpty) ...[
          const SizedBox(height: 20),
          MkSectionHeader(
            title: lang.t('demarche.mandatoryDocs'),
            subtitle: '${mandatory.length} document${mandatory.length > 1 ? 's' : ''}',
          ),
          const SizedBox(height: 10),
          ...mandatory.map((doc) => Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: _DocumentItem(doc: doc),
          )),
        ],
        if (optional.isNotEmpty) ...[
          const SizedBox(height: 16),
          MkSectionHeader(
            title: lang.t('demarche.optionalDocs'),
            subtitle: '${optional.length} document${optional.length > 1 ? 's' : ''}',
          ),
          const SizedBox(height: 10),
          ...optional.map((doc) => Padding(
            padding: const EdgeInsets.only(bottom: 8),
            child: _DocumentItem(doc: doc),
          )),
        ],
        const SizedBox(height: 32),
      ],
    );
  }

  // ──────────── Locations ────────────

  Widget _buildLocationsTab(LanguageProvider lang) {
    if (_locations.isEmpty) {
      return MkEmptyState(icon: Icons.location_off_rounded, title: lang.t('demarche.noLocations'));
    }
    return ListView.separated(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      itemCount: _locations.length,
      separatorBuilder: (_, __) => const SizedBox(height: 12),
      itemBuilder: (context, index) {
        final loc = _locations[index] as Map<String, dynamic>;
        return MkCard(
          onTap: () {
            MkHaptics.light();
            final lat = loc['latitude'];
            final lng = loc['longitude'];
            if (lat != null && lng != null) {
              context.push('/map?lat=$lat&lng=$lng&name=${Uri.encodeComponent(loc['name'] ?? '')}');
            }
          },
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: MikandaColors.accent.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(kBorderRadius),
                    ),
                    child: Icon(Icons.location_on_rounded, size: 18, color: MikandaColors.accent),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      loc['display_name'] ?? loc['name'] ?? '',
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
                    ),
                  ),
                  if (loc['latitude'] != null)
                    Icon(Icons.directions_rounded, size: 18, color: MikandaColors.accent),
                ],
              ),
              const SizedBox(height: 10),
              if (loc['address'] != null) _IconText(icon: Icons.location_on_outlined, text: loc['address']),
              if (loc['commune'] != null) _IconText(icon: Icons.map_outlined, text: loc['commune']),
              if (loc['opening_hours'] != null) _IconText(icon: Icons.schedule_rounded, text: loc['opening_hours']),
              if (loc['phone'] != null) _IconText(icon: Icons.phone_outlined, text: loc['phone']),
            ],
          ),
        );
      },
    );
  }

  // ──────────── FAQ ────────────

  Widget _buildFaqTab() {
    if (_faqs.isEmpty) {
      return const MkEmptyState(icon: Icons.help_outline_rounded, title: 'Aucune FAQ');
    }
    return ListView.separated(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      itemCount: _faqs.length,
      separatorBuilder: (_, __) => const MkDivider(),
      itemBuilder: (context, index) {
        final faq = _faqs[index] as Map<String, dynamic>;
        return Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            tilePadding: EdgeInsets.zero,
            childrenPadding: const EdgeInsets.only(bottom: 12),
            expandedCrossAxisAlignment: CrossAxisAlignment.start,
            leading: Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: MikandaColors.primary.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Center(child: Text('${index + 1}', style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13, color: MikandaColors.primary))),
            ),
            title: Text(
              faq['display_question'] ?? faq['question'] ?? '',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600),
            ),
            children: [
              Padding(
                padding: const EdgeInsets.only(left: 44),
                child: Text(
                  faq['display_answer'] ?? faq['answer'] ?? '',
                  style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary, height: 1.65),
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  // ──────────── Assistance ────────────

  Widget _buildAssistanceTab(Map<String, dynamic> d, LanguageProvider lang) {
    return ListView(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.all(20),
      children: [
        MkCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: MikandaColors.accent.withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(kBorderRadiusLg),
                    ),
                    child: Icon(Icons.support_agent_rounded, size: 24, color: MikandaColors.accent),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(lang.t('demarche.needHelp'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                        const SizedBox(height: 2),
                        Text(lang.t('demarche.assistanceDesc'), style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted)),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: ElevatedButton.icon(
                  onPressed: () {
                    MkHaptics.medium();
                    context.push('/demarches/${widget.demarcheId}/assistance');
                  },
                  icon: const Icon(Icons.arrow_forward_rounded, size: 18),
                  label: Text(lang.t('demarche.getAssistance')),
                  style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14)),
                ),
              ),
            ],
          ),
        ),
        if (d['accompaniment_price'] != null) ...[
          const SizedBox(height: 16),
          MkCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: MikandaColors.primary.withValues(alpha: 0.08),
                        borderRadius: BorderRadius.circular(kBorderRadius),
                      ),
                      child: Icon(Icons.receipt_long_rounded, size: 18, color: MikandaColors.primary),
                    ),
                    const SizedBox(width: 12),
                    Text(lang.t('demarche.prices'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                  ],
                ),
                const SizedBox(height: 16),
                _PriceRow(label: lang.t('demarche.officialCost'), value: '${d['official_cost'] ?? 0} USD'),
                const SizedBox(height: 6),
                _PriceRow(label: lang.t('demarche.accompanimentPrice'), value: '${d['accompaniment_price']} USD'),
                const SizedBox(height: 12),
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [MikandaColors.primary, MikandaColors.primary.withValues(alpha: 0.85)],
                    ),
                    borderRadius: BorderRadius.circular(kBorderRadiusLg),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text('Total estimé', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w500, fontSize: 14)),
                      Text(
                        '${(d['official_cost'] ?? 0) + (d['accompaniment_price'] ?? 0)} USD',
                        style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w700, fontSize: 17),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
        const SizedBox(height: 32),
      ],
    );
  }
}

// ─── Supporting Widgets ─

class _HeroStat extends StatelessWidget {
  final IconData icon;
  final String value;
  const _HeroStat({required this.icon, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 13, color: Colors.white.withValues(alpha: 0.7)),
        const SizedBox(width: 4),
        Text(value, style: TextStyle(fontSize: 12, color: Colors.white.withValues(alpha: 0.95), fontWeight: FontWeight.w500)),
      ],
    );
  }
}

class _SummaryCard extends StatelessWidget {
  final IconData icon;
  final String value;
  final String label;
  final Color color;
  const _SummaryCard({required this.icon, required this.value, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      padding: const EdgeInsets.symmetric(vertical: 16, horizontal: 8),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(kBorderRadius),
            ),
            child: Icon(icon, size: 20, color: color),
          ),
          const SizedBox(height: 8),
          Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(fontSize: 10, color: MikandaColors.textMuted, fontWeight: FontWeight.w500), textAlign: TextAlign.center),
        ],
      ),
    );
  }
}

class _DocumentItem extends StatelessWidget {
  final Map<String, dynamic> doc;
  const _DocumentItem({required this.doc});

  @override
  Widget build(BuildContext context) {
    final isMandatory = doc['is_mandatory'] == true;
    return MkCard(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: (isMandatory ? MikandaColors.error : MikandaColors.textMuted).withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(
              isMandatory ? Icons.priority_high_rounded : Icons.description_outlined,
              size: 16,
              color: isMandatory ? MikandaColors.error : MikandaColors.textMuted,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(doc['display_name'] ?? doc['name'] ?? '', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                if (doc['display_description'] != null || doc['description'] != null) ...[
                  const SizedBox(height: 3),
                  Text(
                    doc['display_description'] ?? doc['description'] ?? '',
                    style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted, height: 1.4),
                  ),
                ],
              ],
            ),
          ),
          if (isMandatory)
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
              decoration: BoxDecoration(color: MikandaColors.errorLight, borderRadius: BorderRadius.circular(10)),
              child: const Text('Requis', style: TextStyle(fontSize: 9, fontWeight: FontWeight.w600, color: MikandaColors.error)),
            ),
        ],
      ),
    );
  }
}

class _IconText extends StatelessWidget {
  final IconData icon;
  final String text;
  const _IconText({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 3),
      child: Row(
        children: [
          Icon(icon, size: 14, color: MikandaColors.textMuted),
          const SizedBox(width: 8),
          Expanded(child: Text(text, style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary))),
        ],
      ),
    );
  }
}

class _PriceRow extends StatelessWidget {
  final String label;
  final String value;
  const _PriceRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary)),
        Text(value, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
      ],
    );
  }
}

class _GlassTabBarDelegate extends SliverPersistentHeaderDelegate {
  final TabBar tabBar;
  _GlassTabBarDelegate(this.tabBar);

  @override
  double get minExtent => tabBar.preferredSize.height;
  @override
  double get maxExtent => tabBar.preferredSize.height;

  @override
  Widget build(BuildContext context, double shrinkOffset, bool overlapsContent) {
    return ClipRRect(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
        child: Container(
          decoration: BoxDecoration(
            color: Colors.white.withValues(alpha: 0.92),
            border: Border(bottom: BorderSide(color: MikandaColors.border.withValues(alpha: 0.3))),
          ),
          child: tabBar,
        ),
      ),
    );
  }

  @override
  bool shouldRebuild(_GlassTabBarDelegate oldDelegate) => false;
}
