import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/predossier_service.dart';
import '../../widgets/common/mk_widgets.dart';

class PredossiersScreen extends StatefulWidget {
  const PredossiersScreen({super.key});

  @override
  State<PredossiersScreen> createState() => _PredossiersScreenState();
}

class _PredossiersScreenState extends State<PredossiersScreen> {
  final PredossierService _service = PredossierService();
  List<dynamic> _predossiers = [];
  Map<String, dynamic>? _stats;
  bool _isLoading = true;
  String? _statusFilter;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final results = await Future.wait([
        _service.getPredossiers(status: _statusFilter),
        _service.getStats(),
      ]);
      _predossiers = (results[0])['results'] as List<dynamic>? ?? [];
      _stats = results[1];
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      floatingActionButton: Padding(
        padding: const EdgeInsets.only(bottom: 64),
        child: FloatingActionButton(
          onPressed: () async {
            MkHaptics.medium();
            final created = await context.push('/predossiers/create');
            if (created == true) { _isLoading = true; setState(() {}); _loadData(); }
          },
          backgroundColor: MikandaColors.accent,
          child: const Icon(Icons.add_rounded, color: Colors.white),
        ),
      ),
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          SliverAppBar(
            floating: true,
            snap: true,
            backgroundColor: Colors.white.withValues(alpha: 0.88),
            surfaceTintColor: Colors.transparent,
            flexibleSpace: ClipRRect(
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                child: const SizedBox.expand(),
              ),
            ),
            title: Text(lang.t('predossiers.title')),
          ),
          if (_isLoading)
            const SliverFillRemaining(child: MkLoader())
          else ...[
            if (_stats != null)
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 12, 20, 0),
                  child: _buildStats(lang),
                ),
              ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(0, 16, 0, 12),
                child: _buildStatusFilter(lang),
              ),
            ),
            if (_predossiers.isEmpty)
              SliverFillRemaining(
                child: MkEmptyState(
                  icon: Icons.folder_outlined,
                  title: lang.t('predossiers.empty'),
                  actionLabel: lang.t('predossiers.create'),
                  onAction: () => context.push('/predossiers/create'),
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 100),
                sliver: SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (_, i) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _PredossierCard(predossier: _predossiers[i] as Map<String, dynamic>),
                    ),
                    childCount: _predossiers.length,
                  ),
                ),
              ),
          ],
        ],
      ),
    );
  }

  Widget _buildStats(LanguageProvider lang) {
    return Row(
      children: [
        Expanded(child: _StatCard(value: '${_stats!['total'] ?? 0}', label: 'Total', color: MikandaColors.primary)),
        const SizedBox(width: 8),
        Expanded(child: _StatCard(value: '${_stats!['in_progress'] ?? 0}', label: lang.t('predossiers.inProgress'), color: MikandaColors.warning)),
        const SizedBox(width: 8),
        Expanded(child: _StatCard(value: '${_stats!['completed'] ?? 0}', label: lang.t('predossiers.completed'), color: MikandaColors.success)),
      ],
    );
  }

  Widget _buildStatusFilter(LanguageProvider lang) {
    final filters = [null, 'in_progress', 'documents_ready', 'submitted', 'completed'];
    final labels = [lang.t('common.all'), lang.t('predossiers.inProgress'), lang.t('predossiers.docsReady'), lang.t('predossiers.submitted'), lang.t('predossiers.completed')];
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Row(
        children: List.generate(filters.length, (i) {
          final active = _statusFilter == filters[i];
          return Padding(
            padding: const EdgeInsets.only(right: 8),
            child: GestureDetector(
              onTap: () {
                MkHaptics.light();
                _statusFilter = filters[i];
                _isLoading = true;
                setState(() {});
                _loadData();
              },
              child: AnimatedContainer(
                duration: kFast,
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                decoration: BoxDecoration(
                  color: active ? MikandaColors.accentSubtle : Colors.white,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: active ? MikandaColors.accent.withValues(alpha: 0.3) : MikandaColors.border,
                    width: active ? 1.0 : 0.5,
                  ),
                ),
                child: Text(
                  labels[i],
                  style: TextStyle(
                    fontSize: 13,
                    fontWeight: active ? FontWeight.w600 : FontWeight.w400,
                    color: active ? MikandaColors.accent : MikandaColors.text,
                  ),
                ),
              ),
            ),
          );
        }),
      ),
    );
  }
}

class _PredossierCard extends StatelessWidget {
  final Map<String, dynamic> predossier;
  const _PredossierCard({required this.predossier});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      onTap: () => context.push('/predossiers/${predossier['id']}'),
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
                child: const Icon(Icons.folder_outlined, size: 18, color: MikandaColors.primary),
              ),
              const SizedBox(width: 12),
              Expanded(child: Text(predossier['title'] ?? '', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
              MkBadge.status(predossier['status'] ?? ''),
            ],
          ),
          const SizedBox(height: 10),
          if (predossier['demarche_name'] != null)
            Row(
              children: [
                const Icon(Icons.description_outlined, size: 13, color: MikandaColors.textMuted),
                const SizedBox(width: 4),
                Expanded(child: Text(predossier['demarche_name'], style: const TextStyle(fontSize: 12, color: MikandaColors.textSecondary))),
              ],
            ),
          if (predossier['reference'] != null) ...[
            const SizedBox(height: 4),
            Text('Réf: ${predossier['reference']}', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
          ],
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final String value;
  final String label;
  final Color color;
  const _StatCard({required this.value, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
      child: Column(
        children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Text(value, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: color)),
          ),
          const SizedBox(height: 4),
          Text(label, style: const TextStyle(fontSize: 10, color: MikandaColors.textMuted, fontWeight: FontWeight.w500), textAlign: TextAlign.center),
        ],
      ),
    );
  }
}
