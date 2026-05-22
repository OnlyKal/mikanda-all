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

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> with SingleTickerProviderStateMixin {
  final DemarcheService _demarcheService = DemarcheService();
  final HistoryService _historyService = HistoryService();

  List<dynamic> _categories = [];
  List<dynamic> _popular = [];
  List<dynamic> _recent = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  Future<void> _loadData() async {
    try {
      final results = await Future.wait([
        _demarcheService.getCategories(),
        _demarcheService.getPopular(),
      ]);
      _categories = results[0];
      _popular = results[1];

      final auth = context.read<AuthProvider>();
      if (auth.isAuthenticated) {
        try { _recent = await _historyService.getRecent(); } catch (_) {}
      }
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final lang = context.watch<LanguageProvider>();
    final pad = MediaQuery.of(context).padding;

    return Scaffold(
      body: _isLoading
          ? const MkLoader(message: 'Chargement...')
          : RefreshIndicator(
              color: MikandaColors.accent,
              onRefresh: _loadData,
              edgeOffset: pad.top + kToolbarHeight,
              child: CustomScrollView(
                physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
                slivers: [
                  // ─ Glass AppBar ─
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
                    title: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 28,
                          height: 28,
                          decoration: BoxDecoration(
                            color: MikandaColors.bgHero,
                            borderRadius: BorderRadius.circular(7),
                          ),
                          child: const Center(
                            child: Text('M', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 15)),
                          ),
                        ),
                        const SizedBox(width: 8),
                        const Text(
                          'MIKANDA',
                          style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: MikandaColors.primaryDark, letterSpacing: 0.8),
                        ),
                      ],
                    ),
                    actions: [
                      MkIconButton(icon: Icons.notifications_outlined, onTap: () => context.push('/notifications')),
                      MkIconButton(icon: Icons.map_outlined, onTap: () => context.push('/map')),
                    ],
                  ),

                  // ─ Hero ─
                  SliverToBoxAdapter(child: _HeroSection(lang: lang)),

                  // ─ Recent history ─
                  if (_recent.isNotEmpty && auth.isAuthenticated) ...[
                    SliverToBoxAdapter(
                      child: MkSectionHeader(
                        title: lang.t('home.recent'),
                        actionLabel: lang.t('common.seeAll'),
                        onAction: () => context.push('/history'),
                      ),
                    ),
                    SliverToBoxAdapter(child: _RecentList(items: _recent)),
                  ],

                  // ─ Categories ─
                  SliverToBoxAdapter(
                    child: MkSectionHeader(
                      title: lang.t('home.categories'),
                      actionLabel: lang.t('common.seeAll'),
                      onAction: () => context.push('/demarches'),
                    ),
                  ),
                  SliverPadding(
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    sliver: _categories.isEmpty
                        ? const SliverToBoxAdapter(child: MkEmptyState(icon: Icons.category_outlined, title: 'Aucune catégorie'))
                        : SliverGrid(
                            delegate: SliverChildBuilderDelegate(
                              (context, index) {
                                final cat = _categories[index] as Map<String, dynamic>;
                                return _CategoryCard(
                                  name: cat['display_name'] ?? cat['name'] ?? '',
                                  image: cat['image'],
                                  count: cat['demarches_count'] ?? 0,
                                  onTap: () => context.push('/demarches?category=${cat['id']}'),
                                );
                              },
                              childCount: _categories.length > 6 ? 6 : _categories.length,
                            ),
                            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                              crossAxisCount: 2,
                              childAspectRatio: 1.35,
                              crossAxisSpacing: 12,
                              mainAxisSpacing: 12,
                            ),
                          ),
                  ),

                  // ─ Popular ─
                  SliverToBoxAdapter(
                    child: MkSectionHeader(
                      title: lang.t('home.popular'),
                      actionLabel: lang.t('common.seeAll'),
                      onAction: () => context.push('/demarches'),
                    ),
                  ),
                  SliverToBoxAdapter(child: _PopularCarousel(items: _popular)),

                  // ─ Quick Actions ─
                  SliverToBoxAdapter(child: _QuickActions(lang: lang)),

                  // ─ Bottom padding for glass nav ─
                  const SliverToBoxAdapter(child: SizedBox(height: 100)),
                ],
              ),
            ),
      floatingActionButton: Padding(
        padding: const EdgeInsets.only(bottom: 64),
        child: FloatingActionButton(
          onPressed: () => context.push('/chatbot'),
          child: const Icon(Icons.chat_rounded, size: 22),
        ),
      ),
    );
  }
}

// ─── Hero Section ─────────────────────────────────────────────────────────────

class _HeroSection extends StatelessWidget {
  final LanguageProvider lang;
  const _HeroSection({required this.lang});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(20, 8, 20, 0),
      padding: const EdgeInsets.all(24),
      decoration: BoxDecoration(
        color: MikandaColors.bgHero,
        borderRadius: BorderRadius.circular(kBorderRadiusLg),
        boxShadow: [MikandaShadows.lg],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Badge
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
            decoration: BoxDecoration(
              color: MikandaColors.accent.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Text(
              lang.t('home.heroBadge'),
              style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: MikandaColors.accentLight),
            ),
          ),
          const SizedBox(height: 14),
          Text(
            lang.t('home.heroTitle'),
            style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Colors.white, height: 1.3),
          ),
          const SizedBox(height: 8),
          Text(
            lang.t('home.heroSubtitle'),
            style: TextStyle(fontSize: 14, color: Colors.white.withValues(alpha: 0.75), height: 1.5),
          ),
          const SizedBox(height: 20),
          Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  onPressed: () => context.push('/demarches'),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: MikandaColors.accent,
                    padding: const EdgeInsets.symmetric(vertical: 13),
                  ),
                  child: Text(lang.t('home.exploreCta'), style: const TextStyle(fontSize: 13)),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton(
                  onPressed: () => context.push('/map'),
                  style: OutlinedButton.styleFrom(
                    foregroundColor: Colors.white,
                    side: BorderSide(color: Colors.white.withValues(alpha: 0.5)),
                    padding: const EdgeInsets.symmetric(vertical: 13),
                  ),
                  child: Text(lang.t('home.mapCta'), style: const TextStyle(fontSize: 13)),
                ),
              ),
            ],
          ),
          const SizedBox(height: 22),
          Container(
            padding: const EdgeInsets.symmetric(vertical: 12),
            decoration: BoxDecoration(
              border: Border(top: BorderSide(color: Colors.white.withValues(alpha: 0.12))),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceAround,
              children: [
                _HeroStat(value: '5000+', label: lang.t('home.stats.users')),
                _HeroStat(value: '1200+', label: lang.t('home.stats.completed')),
                _HeroStat(value: '98%', label: lang.t('home.stats.satisfaction')),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _HeroStat extends StatelessWidget {
  final String value;
  final String label;
  const _HeroStat({required this.value, required this.label});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Text(value, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: Colors.white)),
        const SizedBox(height: 2),
        Text(label, style: TextStyle(fontSize: 11, color: Colors.white.withValues(alpha: 0.6))),
      ],
    );
  }
}

// ─── Recent history ───────────────────────────────────────────────────────────

class _RecentList extends StatelessWidget {
  final List<dynamic> items;
  const _RecentList({required this.items});

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 88,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: items.length > 5 ? 5 : items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 10),
        itemBuilder: (context, index) {
          final h = items[index] as Map<String, dynamic>;
          final d = h['demarche_detail'] ?? {};
          return MkCard(
            onTap: () => context.push('/demarches/${d['id']}'),
            padding: const EdgeInsets.all(12),
            child: SizedBox(
              width: 190,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    d['display_title'] ?? d['title'] ?? '',
                    style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
                    maxLines: 2, overflow: TextOverflow.ellipsis,
                  ),
                  const Spacer(),
                  MkBadge.status(h['status'] ?? 'consulted'),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

// ─── Category cards ───────────────────────────────────────────────────────────

class _CategoryCard extends StatelessWidget {
  final String name;
  final String? image;
  final int count;
  final VoidCallback onTap;
  const _CategoryCard({required this.name, this.image, required this.count, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      onTap: onTap,
      padding: const EdgeInsets.all(14),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: MikandaColors.primary50,
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
            ),
            child: image != null
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(kBorderRadiusLg),
                    child: Image.network(image!, fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => const Icon(Icons.category_rounded, size: 22, color: MikandaColors.primary)),
                  )
                : const Icon(Icons.category_rounded, size: 22, color: MikandaColors.primary),
          ),
          const SizedBox(height: 10),
          Flexible(
            child: Text(
              name,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
          const SizedBox(height: 4),
          Text('$count démarches', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
        ],
      ),
    );
  }
}

// ─── Popular carousel ─────────────────────────────────────────────────────────

class _PopularCarousel extends StatelessWidget {
  final List<dynamic> items;
  const _PopularCarousel({required this.items});

  @override
  Widget build(BuildContext context) {
    if (items.isEmpty) return const SizedBox.shrink();
    return SizedBox(
      height: 190,
      child: ListView.separated(
        padding: const EdgeInsets.symmetric(horizontal: 20),
        scrollDirection: Axis.horizontal,
        physics: const BouncingScrollPhysics(),
        itemCount: items.length > 8 ? 8 : items.length,
        separatorBuilder: (_, __) => const SizedBox(width: 12),
        itemBuilder: (context, index) {
          final d = items[index] as Map<String, dynamic>;
          return _PopularCard(
            title: d['display_title'] ?? d['title'] ?? '',
            category: d['category_name'] ?? '',
            difficulty: d['difficulty'] ?? 'medium',
            views: d['views_count'] ?? 0,
            onTap: () => context.push('/demarches/${d['id']}'),
          );
        },
      ),
    );
  }
}

class _PopularCard extends StatelessWidget {
  final String title;
  final String category;
  final String difficulty;
  final int views;
  final VoidCallback onTap;

  const _PopularCard({
    required this.title,
    required this.category,
    required this.difficulty,
    required this.views,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return MkCard(
      onTap: onTap,
      padding: EdgeInsets.zero,
      child: SizedBox(
        width: 210,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Top accent bar
            Container(
              height: 4,
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [MikandaColors.primary, MikandaColors.primaryLight],
                ),
                borderRadius: const BorderRadius.vertical(top: Radius.circular(kBorderRadius)),
              ),
            ),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    MkBadge.difficulty(difficulty),
                    const SizedBox(height: 10),
                    Text(
                      title,
                      style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, height: 1.3),
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const Spacer(),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            category,
                            style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const Icon(Icons.visibility_outlined, size: 12, color: MikandaColors.textMuted),
                        const SizedBox(width: 3),
                        Text('$views', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─── Quick Actions ────────────────────────────────────────────────────────────

class _QuickActions extends StatelessWidget {
  final LanguageProvider lang;
  const _QuickActions({required this.lang});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 28, 20, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(lang.t('home.quickActions'), style: Theme.of(context).textTheme.headlineMedium),
          const SizedBox(height: 14),
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 12,
            mainAxisSpacing: 12,
            childAspectRatio: 2.4,
            children: [
              _QuickActionTile(icon: Icons.folder_outlined, label: lang.t('home.myDossiers'), color: MikandaColors.primary, onTap: () => context.push('/predossiers')),
              _QuickActionTile(icon: Icons.history_rounded, label: lang.t('home.history'), color: MikandaColors.accent, onTap: () => context.push('/history')),
              _QuickActionTile(icon: Icons.calendar_today_outlined, label: lang.t('home.booking'), color: MikandaColors.success, onTap: () => context.push('/booking')),
              _QuickActionTile(icon: Icons.support_agent_outlined, label: lang.t('home.assistance'), color: MikandaColors.warning, onTap: () => context.push('/chatbot')),
            ],
          ),
        ],
      ),
    );
  }
}

class _QuickActionTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  final VoidCallback onTap;

  const _QuickActionTile({
    required this.icon,
    required this.label,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return MkCard(
      onTap: onTap,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      child: Row(
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, size: 18, color: color),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}
