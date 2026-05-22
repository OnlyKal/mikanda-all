import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/notification_service.dart';
import '../../widgets/common/mk_widgets.dart';

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  final HistoryService _service = HistoryService();
  List<dynamic> _history = [];
  bool _isLoading = true;
  String? _statusFilter;
  String _sortBy = 'recent';
  final _searchCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    try {
      _history = await _service.getHistory();
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  List<dynamic> get _filteredHistory {
    var list = List<dynamic>.from(_history);
    if (_statusFilter != null) {
      list = list.where((h) => h['status'] == _statusFilter).toList();
    }
    if (_searchCtrl.text.isNotEmpty) {
      final q = _searchCtrl.text.toLowerCase();
      list = list.where((h) =>
          (h['demarche_name']?.toString().toLowerCase() ?? '').contains(q),
      ).toList();
    }
    if (_sortBy == 'name') {
      list.sort((a, b) => (a['demarche_name'] ?? '')
          .toString()
          .compareTo((b['demarche_name'] ?? '').toString()));
    }
    return list;
  }

  Map<String, int> get _stats {
    final stats = {
      'consulted': 0,
      'in_progress': 0,
      'completed': 0,
      'abandoned': 0,
    };
    for (final h in _history) {
      final s = h['status'] as String?;
      if (s != null && stats.containsKey(s)) stats[s] = stats[s]! + 1;
    }
    return stats;
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();
    final cs = Theme.of(context).colorScheme;
    final stats = _stats;
    final filtered = _filteredHistory;

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(kToolbarHeight),
        child: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: AppBar(
              backgroundColor: Colors.white.withValues(alpha: 0.88),
              title: Text(lang.t('history.title')),
              actions: [
                MkIconButton(
                  icon: Icons.sort_rounded,
                  onPressed: () => _showSortMenu(context, lang),
                ),
                const SizedBox(width: 4),
              ],
            ),
          ),
        ),
      ),
      body: _isLoading
          ? const MkLoader()
          : RefreshIndicator(
              color: cs.primary,
              onRefresh: _load,
              child: CustomScrollView(
                physics: const BouncingScrollPhysics(
                  parent: AlwaysScrollableScrollPhysics(),
                ),
                slivers: [
                  // Top padding for AppBar
                  SliverToBoxAdapter(
                    child: SizedBox(
                      height: MediaQuery.of(context).padding.top + kToolbarHeight + 8,
                    ),
                  ),

                  // Hero card
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      child: Container(
                        padding: const EdgeInsets.all(20),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: [
                              MikandaColors.primary,
                              MikandaColors.primary.withValues(alpha: 0.85),
                            ],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          borderRadius: BorderRadius.circular(kBorderRadiusXl),
                          boxShadow: [MikandaShadows.md],
                        ),
                        child: Row(
                          children: [
                            Container(
                              width: 48,
                              height: 48,
                              decoration: BoxDecoration(
                                color: Colors.white.withValues(alpha: 0.15),
                                borderRadius: BorderRadius.circular(14),
                              ),
                              child: const Icon(Icons.history_rounded, color: Colors.white, size: 24),
                            ),
                            const SizedBox(width: 16),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    lang.t('history.heroTitle'),
                                    style: const TextStyle(
                                      fontSize: 17,
                                      fontWeight: FontWeight.w700,
                                      color: Colors.white,
                                    ),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '${_history.length} démarches suivies',
                                    style: TextStyle(
                                      fontSize: 13,
                                      color: Colors.white.withValues(alpha: 0.8),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                  const SliverToBoxAdapter(child: SizedBox(height: 20)),

                  // Status filter pills
                  SliverToBoxAdapter(
                    child: SizedBox(
                      height: 76,
                      child: ListView(
                        scrollDirection: Axis.horizontal,
                        physics: const BouncingScrollPhysics(),
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        children: [
                          _StatusPill(
                            label: lang.t('history.consulted'),
                            count: stats['consulted']!,
                            icon: Icons.visibility_outlined,
                            color: MikandaColors.info,
                            isSelected: _statusFilter == 'consulted',
                            onTap: () {
                              MkHaptics.selection();
                              setState(() => _statusFilter =
                                  _statusFilter == 'consulted' ? null : 'consulted');
                            },
                          ),
                          const SizedBox(width: 10),
                          _StatusPill(
                            label: lang.t('history.inProgress'),
                            count: stats['in_progress']!,
                            icon: Icons.sync_rounded,
                            color: MikandaColors.warning,
                            isSelected: _statusFilter == 'in_progress',
                            onTap: () {
                              MkHaptics.selection();
                              setState(() => _statusFilter =
                                  _statusFilter == 'in_progress' ? null : 'in_progress');
                            },
                          ),
                          const SizedBox(width: 10),
                          _StatusPill(
                            label: lang.t('history.completed'),
                            count: stats['completed']!,
                            icon: Icons.check_circle_outline,
                            color: MikandaColors.success,
                            isSelected: _statusFilter == 'completed',
                            onTap: () {
                              MkHaptics.selection();
                              setState(() => _statusFilter =
                                  _statusFilter == 'completed' ? null : 'completed');
                            },
                          ),
                          const SizedBox(width: 10),
                          _StatusPill(
                            label: lang.t('history.abandoned'),
                            count: stats['abandoned']!,
                            icon: Icons.cancel_outlined,
                            color: MikandaColors.error,
                            isSelected: _statusFilter == 'abandoned',
                            onTap: () {
                              MkHaptics.selection();
                              setState(() => _statusFilter =
                                  _statusFilter == 'abandoned' ? null : 'abandoned');
                            },
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SliverToBoxAdapter(child: SizedBox(height: 16)),

                  // Search field
                  SliverToBoxAdapter(
                    child: Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      child: MkSearchField(
                        controller: _searchCtrl,
                        hint: lang.t('history.search'),
                        onChanged: (_) => setState(() {}),
                      ),
                    ),
                  ),
                  const SliverToBoxAdapter(child: SizedBox(height: 16)),

                  // History list
                  if (filtered.isEmpty)
                    const SliverToBoxAdapter(
                      child: Padding(
                        padding: EdgeInsets.only(top: 40),
                        child: MkEmptyState(
                          icon: Icons.history_rounded,
                          title: 'Aucun historique',
                        ),
                      ),
                    )
                  else
                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 20),
                      sliver: SliverList.builder(
                        itemCount: filtered.length,
                        itemBuilder: (_, i) => _HistoryCard(
                          entry: filtered[i] as Map<String, dynamic>,
                          onAction: _load,
                        ),
                      ),
                    ),

                  // Bottom nav clearance
                  const SliverToBoxAdapter(child: SizedBox(height: 100)),
                ],
              ),
            ),
    );
  }

  void _showSortMenu(BuildContext context, LanguageProvider lang) {
    showMkBottomSheet(
      context,
      title: 'Trier par',
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          _SortOption(
            label: 'Plus récent',
            icon: Icons.access_time_rounded,
            isSelected: _sortBy == 'recent',
            onTap: () {
              setState(() => _sortBy = 'recent');
              Navigator.pop(context);
            },
          ),
          _SortOption(
            label: 'Alphabétique',
            icon: Icons.sort_by_alpha_rounded,
            isSelected: _sortBy == 'name',
            onTap: () {
              setState(() => _sortBy = 'name');
              Navigator.pop(context);
            },
          ),
        ],
      ),
    );
  }
}

// ─── Status pill ────────────────────────────────────────

class _StatusPill extends StatelessWidget {
  final String label;
  final int count;
  final IconData icon;
  final Color color;
  final bool isSelected;
  final VoidCallback onTap;
  const _StatusPill({
    required this.label,
    required this.count,
    required this.icon,
    required this.color,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeInOut,
        width: 110,
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: isSelected
              ? color.withValues(alpha: 0.10)
              : Colors.white,
          borderRadius: BorderRadius.circular(kBorderRadiusLg),
          border: Border.all(
            color: isSelected ? color : MikandaColors.border,
            width: isSelected ? 1.5 : 1,
          ),
          boxShadow: [MikandaShadows.xs],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Row(
              children: [
                Icon(icon, size: 16, color: color),
                const SizedBox(width: 6),
                Text(
                  '$count',
                  style: TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: color,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 11,
                color: isSelected ? color : MikandaColors.textMuted,
                fontWeight: isSelected ? FontWeight.w500 : FontWeight.w400,
              ),
              overflow: TextOverflow.ellipsis,
            ),
          ],
        ),
      ),
    );
  }
}

// ─── Sort option ────────────────────────────────────────

class _SortOption extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool isSelected;
  final VoidCallback onTap;
  const _SortOption({
    required this.label,
    required this.icon,
    required this.isSelected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ListTile(
      leading: Container(
        width: 36,
        height: 36,
        decoration: BoxDecoration(
          color: isSelected
              ? MikandaColors.accent.withValues(alpha: 0.10)
              : MikandaColors.bgSubtle,
          borderRadius: BorderRadius.circular(10),
        ),
        child: Icon(
          icon,
          size: 18,
          color: isSelected ? MikandaColors.accent : MikandaColors.textMuted,
        ),
      ),
      title: Text(
        label,
        style: TextStyle(
          fontSize: 14,
          fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
          color: isSelected ? MikandaColors.accent : MikandaColors.textPrimary,
        ),
      ),
      trailing: isSelected
          ? const Icon(Icons.check_circle, size: 20, color: MikandaColors.accent)
          : null,
      onTap: onTap,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadiusLg)),
    );
  }
}

// ─── History card ───────────────────────────────────────

class _HistoryCard extends StatelessWidget {
  final Map<String, dynamic> entry;
  final VoidCallback onAction;
  const _HistoryCard({required this.entry, required this.onAction});

  static const _statusData = {
    'consulted': (Icons.visibility_outlined, MikandaColors.info),
    'in_progress': (Icons.sync_rounded, MikandaColors.warning),
    'completed': (Icons.check_circle_outline, MikandaColors.success),
    'abandoned': (Icons.cancel_outlined, MikandaColors.error),
  };

  @override
  Widget build(BuildContext context) {
    final service = HistoryService();
    final status = entry['status'] as String? ?? 'consulted';
    final data = _statusData[status] ?? (Icons.circle_outlined, MikandaColors.textMuted);
    final statusIcon = data.$1;
    final statusColor = data.$2;

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: MkCard(
        onTap: () {
          MkHaptics.light();
          if (entry['demarche_id'] != null) {
            context.push('/demarches/${entry['demarche_id']}');
          }
        },
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                // Status icon container
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: statusColor.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(statusIcon, size: 18, color: statusColor),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        entry['demarche_name'] ?? '',
                        style: const TextStyle(
                          fontSize: 14,
                          fontWeight: FontWeight.w600,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (entry['category_name'] != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          entry['category_name'],
                          style: const TextStyle(
                            fontSize: 12,
                            color: MikandaColors.textMuted,
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(width: 8),
                MkBadge.status(status),
              ],
            ),

            const SizedBox(height: 12),

            // Timestamp
            Row(
              children: [
                Icon(Icons.access_time_rounded, size: 14, color: MikandaColors.textMuted),
                const SizedBox(width: 4),
                Text(
                  entry['updated_at'] ?? entry['created_at'] ?? '',
                  style: const TextStyle(
                    fontSize: 12,
                    color: MikandaColors.textMuted,
                  ),
                ),
              ],
            ),

            // Progress bar
            if (entry['progress'] != null) ...[
              const SizedBox(height: 12),
              ClipRRect(
                borderRadius: BorderRadius.circular(4),
                child: LinearProgressIndicator(
                  value: (entry['progress'] as num).toDouble() / 100,
                  backgroundColor: MikandaColors.bgSubtle,
                  valueColor: AlwaysStoppedAnimation<Color>(statusColor),
                  minHeight: 5,
                ),
              ),
              const SizedBox(height: 4),
              Align(
                alignment: Alignment.centerRight,
                child: Text(
                  '${entry['progress']}%',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    color: statusColor,
                  ),
                ),
              ),
            ],

            // Action buttons
            if (status == 'in_progress' || status == 'consulted') ...[
              const SizedBox(height: 8),
              const MkDivider(),
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: [
                  if (status == 'in_progress')
                    _ActionBtn(
                      icon: Icons.check_rounded,
                      label: 'Terminer',
                      color: MikandaColors.success,
                      onTap: () async {
                        MkHaptics.medium();
                        await service.completeEntry(entry['id']);
                        onAction();
                      },
                    ),
                  if (status != 'completed' && status != 'abandoned') ...[
                    const SizedBox(width: 8),
                    _ActionBtn(
                      icon: Icons.close_rounded,
                      label: 'Abandonner',
                      color: MikandaColors.error,
                      onTap: () async {
                        MkHaptics.light();
                        await service.updateEntry(
                          entry['id'],
                          {'status': 'abandoned'},
                        );
                        onAction();
                      },
                    ),
                  ],
                  const SizedBox(width: 8),
                  _ActionBtn(
                    icon: Icons.delete_outline_rounded,
                    label: 'Retirer',
                    color: MikandaColors.textMuted,
                    onTap: () async {
                      MkHaptics.light();
                      await service.deleteEntry(entry['id']);
                      onAction();
                    },
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

// ─── Action button ──────────────────────────────────────

class _ActionBtn extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;
  const _ActionBtn({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(8),
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 15, color: color),
            const SizedBox(width: 4),
            Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w500,
                color: color,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
