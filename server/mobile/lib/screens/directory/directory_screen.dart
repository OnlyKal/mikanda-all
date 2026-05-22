import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/directory_service.dart';
import '../../widgets/common/mk_widgets.dart';

class DirectoryScreen extends StatefulWidget {
  const DirectoryScreen({super.key});

  @override
  State<DirectoryScreen> createState() => _DirectoryScreenState();
}

class _DirectoryScreenState extends State<DirectoryScreen> {
  final DirectoryService _service = DirectoryService();
  final _searchCtrl = TextEditingController();

  List<dynamic> _categories = [];
  List<dynamic> _businesses = [];
  List<dynamic> _featured = [];
  int? _selectedCategoryId;
  bool _isLoading = true;
  bool _isGridView = true;

  @override
  void initState() {
    super.initState();
    _loadAll();
    _searchCtrl.addListener(_onSearch);
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    setState(() => _isLoading = true);
    try {
      final results = await Future.wait([
        _service.getCategories(),
        _service.getBusinesses(featured: true),
        _service.getBusinesses(),
      ]);
      _categories = results[0] as List;
      _featured = (results[1] as Map)['results'] ?? [];
      _businesses = (results[2] as Map)['results'] ?? [];
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  void _onSearch() {
    _loadFiltered();
  }

  Future<void> _loadFiltered() async {
    try {
      final res = await _service.getBusinesses(
        search: _searchCtrl.text.trim().isEmpty ? null : _searchCtrl.text.trim(),
        categoryId: _selectedCategoryId,
      );
      setState(() => _businesses = res['results'] ?? []);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      floatingActionButton: Padding(
        padding: const EdgeInsets.only(bottom: 64),
        child: FloatingActionButton(
          onPressed: () { MkHaptics.medium(); context.push('/directory/create'); },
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
            title: Text(lang.t('directory.title')),
            actions: [
              MkIconButton(
                icon: _isGridView ? Icons.view_list_rounded : Icons.grid_view_rounded,
                onTap: () => setState(() => _isGridView = !_isGridView),
              ),
            ],
          ),
          if (_isLoading)
            const SliverFillRemaining(child: MkLoader())
          else ...[
            // Search
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(0, 8, 0, 4),
                child: MkSearchField(
                  controller: _searchCtrl,
                  hint: lang.t('directory.search'),
                  onChanged: (_) {},
                  onClear: _loadFiltered,
                ),
              ),
            ),
            // Category filters
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(0, 8, 0, 12),
                child: SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  physics: const BouncingScrollPhysics(),
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: Row(
                    children: [
                      _FilterPill(
                        label: lang.t('common.all'),
                        isActive: _selectedCategoryId == null,
                        onTap: () { setState(() => _selectedCategoryId = null); _loadFiltered(); },
                      ),
                      ..._categories.map((c) => Padding(
                        padding: const EdgeInsets.only(left: 8),
                        child: _FilterPill(
                          label: c['name'] ?? '',
                          isActive: _selectedCategoryId == c['id'],
                          onTap: () { setState(() => _selectedCategoryId = c['id']); _loadFiltered(); },
                        ),
                      )),
                    ],
                  ),
                ),
              ),
            ),
            // Featured
            if (_featured.isNotEmpty && _searchCtrl.text.isEmpty) ...[
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 8),
                  child: MkSectionHeader(title: lang.t('directory.featured'), trailing: const SizedBox.shrink()),
                ),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 190,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    physics: const BouncingScrollPhysics(),
                    padding: const EdgeInsets.symmetric(horizontal: 20),
                    itemCount: _featured.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 12),
                    itemBuilder: (_, i) => _BusinessCard(business: _featured[i], isFeatured: true),
                  ),
                ),
              ),
            ],
            // All
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 16, 20, 8),
                child: MkSectionHeader(
                  title: lang.t('directory.businesses'),
                  trailing: Text('${_businesses.length}', style: const TextStyle(fontSize: 13, color: MikandaColors.textMuted)),
                ),
              ),
            ),
            if (_businesses.isEmpty)
              const SliverToBoxAdapter(child: MkEmptyState(icon: Icons.store_outlined, title: 'Aucune entreprise trouvée'))
            else if (_isGridView)
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 100),
                sliver: SliverGrid(
                  gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
                    crossAxisCount: 2, crossAxisSpacing: 10, mainAxisSpacing: 10, childAspectRatio: 0.82,
                  ),
                  delegate: SliverChildBuilderDelegate(
                    (_, i) => _BusinessCard(business: _businesses[i]),
                    childCount: _businesses.length,
                  ),
                ),
              )
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 100),
                sliver: SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (_, i) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _BusinessListTile(business: _businesses[i]),
                    ),
                    childCount: _businesses.length,
                  ),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

class _FilterPill extends StatelessWidget {
  final String label;
  final bool isActive;
  final VoidCallback onTap;
  const _FilterPill({required this.label, required this.isActive, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () { MkHaptics.light(); onTap(); },
      child: AnimatedContainer(
        duration: kFast,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
        decoration: BoxDecoration(
          color: isActive ? MikandaColors.accentSubtle : Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(
            color: isActive ? MikandaColors.accent.withValues(alpha: 0.3) : MikandaColors.border,
            width: isActive ? 1.0 : 0.5,
          ),
        ),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 13,
            fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
            color: isActive ? MikandaColors.accent : MikandaColors.text,
          ),
        ),
      ),
    );
  }
}

class _BusinessCard extends StatelessWidget {
  final Map<String, dynamic> business;
  final bool isFeatured;
  const _BusinessCard({required this.business, this.isFeatured = false});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      onTap: () => context.push('/directory/${business['slug'] ?? business['id']}'),
      padding: EdgeInsets.zero,
      featured: isFeatured,
      child: SizedBox(
        width: isFeatured ? 200 : null,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            ClipRRect(
              borderRadius: const BorderRadius.vertical(top: Radius.circular(kBorderRadius)),
              child: business['logo'] != null
                  ? CachedNetworkImage(imageUrl: business['logo'], height: isFeatured ? 105 : 90, width: double.infinity, fit: BoxFit.cover)
                  : Container(height: isFeatured ? 105 : 90, color: MikandaColors.bgSubtle, child: const Icon(Icons.store_rounded, size: 32, color: MikandaColors.textMuted)),
            ),
            Padding(
              padding: const EdgeInsets.all(10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(business['name'] ?? '', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600), maxLines: 2, overflow: TextOverflow.ellipsis),
                  const SizedBox(height: 4),
                  if (business['category_name'] != null)
                    Text(business['category_name'], style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                  if (business['post_count'] != null && business['post_count'] > 0)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Row(
                        children: [
                          const Icon(Icons.article_outlined, size: 12, color: MikandaColors.info),
                          const SizedBox(width: 4),
                          Text('${business['post_count']} posts', style: const TextStyle(fontSize: 11, color: MikandaColors.info)),
                        ],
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

class _BusinessListTile extends StatelessWidget {
  final Map<String, dynamic> business;
  const _BusinessListTile({required this.business});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      padding: const EdgeInsets.all(12),
      onTap: () => context.push('/directory/${business['slug'] ?? business['id']}'),
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(kBorderRadius),
            child: business['logo'] != null
                ? CachedNetworkImage(imageUrl: business['logo'], width: 56, height: 56, fit: BoxFit.cover)
                : Container(width: 56, height: 56, color: MikandaColors.bgSubtle, child: const Icon(Icons.store_rounded, size: 24, color: MikandaColors.textMuted)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(business['name'] ?? '', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                if (business['category_name'] != null)
                  Text(business['category_name'], style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted)),
              ],
            ),
          ),
          const Icon(Icons.chevron_right_rounded, size: 20, color: MikandaColors.textMuted),
        ],
      ),
    );
  }
}
