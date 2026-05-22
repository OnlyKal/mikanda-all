import 'dart:async';
import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/demarche_service.dart';
import '../../widgets/common/mk_widgets.dart';

class DemarcheListScreen extends StatefulWidget {
  const DemarcheListScreen({super.key});

  @override
  State<DemarcheListScreen> createState() => _DemarcheListScreenState();
}

class _DemarcheListScreenState extends State<DemarcheListScreen> {
  final DemarcheService _service = DemarcheService();
  final _searchCtrl = TextEditingController();
  Timer? _debounce;

  List<dynamic> _demarches = [];
  List<dynamic> _categories = [];
  bool _isLoading = true;
  bool _isLoadingMore = false;
  int _currentPage = 1;
  int _totalCount = 0;
  int? _selectedCategory;
  String? _selectedDifficulty;

  @override
  void initState() {
    super.initState();
    _loadCategories();
    _loadDemarches();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _debounce?.cancel();
    super.dispose();
  }

  Future<void> _loadCategories() async {
    try {
      _categories = await _service.getCategories();
      if (mounted) setState(() {});
    } catch (_) {}
  }

  Future<void> _loadDemarches({bool append = false}) async {
    if (!append) setState(() => _isLoading = true);
    if (append) setState(() => _isLoadingMore = true);
    try {
      final data = await _service.getDemarches(
        page: _currentPage,
        search: _searchCtrl.text.isNotEmpty ? _searchCtrl.text : null,
        category: _selectedCategory,
        difficulty: _selectedDifficulty,
      );
      final results = data['results'] as List<dynamic>? ?? [];
      _totalCount = data['count'] as int? ?? 0;
      if (append) {
        _demarches.addAll(results);
      } else {
        _demarches = results;
      }
    } catch (_) {}
    if (mounted) setState(() { _isLoading = false; _isLoadingMore = false; });
  }

  void _onSearchChanged(String _) {
    _debounce?.cancel();
    _debounce = Timer(const Duration(milliseconds: 400), () {
      _currentPage = 1;
      _loadDemarches();
    });
  }

  void _loadMore() {
    if (!_isLoadingMore && _demarches.length < _totalCount) {
      _currentPage++;
      _loadDemarches(append: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      body: CustomScrollView(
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
            title: Text(lang.t('demarches.title')),
          ),

          // ─ Search + filters ─
          SliverToBoxAdapter(
            child: Column(
              children: [
                const SizedBox(height: 8),
                MkSearchField(
                  controller: _searchCtrl,
                  hint: lang.t('demarches.searchPlaceholder'),
                  onChanged: _onSearchChanged,
                  onClear: () { _currentPage = 1; _loadDemarches(); },
                ),
                const SizedBox(height: 12),
                _buildFilters(lang),
                if (!_isLoading && _demarches.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 8, 20, 4),
                    child: Align(
                      alignment: Alignment.centerLeft,
                      child: Text(
                        '$_totalCount ${lang.t('demarches.results')}',
                        style: TextStyle(fontSize: 12, color: MikandaColors.textMuted, fontWeight: FontWeight.w500),
                      ),
                    ),
                  ),
              ],
            ),
          ),

          // ─ Content ─
          if (_isLoading)
            const SliverFillRemaining(child: MkLoader())
          else if (_demarches.isEmpty)
            SliverFillRemaining(
              child: MkEmptyState(
                icon: Icons.search_off_rounded,
                title: lang.t('demarches.noResults'),
                description: lang.t('demarches.noResultsDesc'),
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 100),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    if (index == _demarches.length) {
                      _loadMore();
                      return _isLoadingMore
                          ? const Padding(padding: EdgeInsets.all(20), child: MkLoader(size: 20))
                          : const SizedBox.shrink();
                    }
                    final d = _demarches[index] as Map<String, dynamic>;
                    return Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _DemarcheCard(demarche: d),
                    );
                  },
                  childCount: _demarches.length + (_demarches.length < _totalCount ? 1 : 0),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildFilters(LanguageProvider lang) {
    return SingleChildScrollView(
      scrollDirection: Axis.horizontal,
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.symmetric(horizontal: 20),
      child: Row(
        children: [
          _FilterPill(
            label: _selectedCategory != null
                ? (_categories.firstWhere((c) => c['id'] == _selectedCategory, orElse: () => {'name': 'Catégorie'})['display_name'] ?? 'Catégorie')
                : lang.t('demarches.category'),
            isActive: _selectedCategory != null,
            onTap: () => _showCategoryPicker(lang),
          ),
          const SizedBox(width: 8),
          _FilterPill(
            label: _selectedDifficulty != null
                ? {'easy': 'Facile', 'medium': 'Moyen', 'complex': 'Complexe'}[_selectedDifficulty] ?? 'Difficulté'
                : lang.t('demarches.difficulty'),
            isActive: _selectedDifficulty != null,
            onTap: () => _showDifficultyPicker(lang),
          ),
          if (_selectedCategory != null || _selectedDifficulty != null) ...[
            const SizedBox(width: 8),
            GestureDetector(
              onTap: () {
                MkHaptics.light();
                setState(() { _selectedCategory = null; _selectedDifficulty = null; });
                _currentPage = 1;
                _loadDemarches();
              },
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                decoration: BoxDecoration(
                  color: MikandaColors.errorLight,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.close_rounded, size: 14, color: MikandaColors.error),
                    const SizedBox(width: 4),
                    Text(lang.t('common.clearAll'), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: MikandaColors.error)),
                  ],
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }

  void _showCategoryPicker(LanguageProvider lang) {
    showMkBottomSheet(context, builder: (ctx) {
      return SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
              child: Text(lang.t('demarches.category'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
            ),
            ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 24),
              title: Text(lang.t('demarches.allCategories')),
              selected: _selectedCategory == null,
              selectedTileColor: MikandaColors.accentSubtle,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadius)),
              trailing: _selectedCategory == null ? const Icon(Icons.check_circle_rounded, color: MikandaColors.accent, size: 20) : null,
              onTap: () { Navigator.pop(ctx); setState(() => _selectedCategory = null); _currentPage = 1; _loadDemarches(); },
            ),
            ..._categories.map((c) => ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 24),
              title: Text(c['display_name'] ?? c['name'] ?? ''),
              trailing: Text('${c['demarches_count'] ?? 0}', style: const TextStyle(color: MikandaColors.textMuted, fontSize: 13)),
              selected: _selectedCategory == c['id'],
              selectedTileColor: MikandaColors.accentSubtle,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadius)),
              onTap: () { Navigator.pop(ctx); setState(() => _selectedCategory = c['id'] as int); _currentPage = 1; _loadDemarches(); },
            )),
            const SizedBox(height: 16),
          ],
        ),
      );
    });
  }

  void _showDifficultyPicker(LanguageProvider lang) {
    showMkBottomSheet(context, builder: (ctx) {
      return SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
              child: Text(lang.t('demarches.difficulty'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
            ),
            _DifficultyOption(label: lang.t('demarches.allDifficulties'), isSelected: _selectedDifficulty == null, onTap: () { Navigator.pop(ctx); setState(() => _selectedDifficulty = null); _currentPage = 1; _loadDemarches(); }),
            _DifficultyOption(label: 'Facile', color: MikandaColors.success, isSelected: _selectedDifficulty == 'easy', onTap: () { Navigator.pop(ctx); setState(() => _selectedDifficulty = 'easy'); _currentPage = 1; _loadDemarches(); }),
            _DifficultyOption(label: 'Moyen', color: MikandaColors.warning, isSelected: _selectedDifficulty == 'medium', onTap: () { Navigator.pop(ctx); setState(() => _selectedDifficulty = 'medium'); _currentPage = 1; _loadDemarches(); }),
            _DifficultyOption(label: 'Complexe', color: MikandaColors.error, isSelected: _selectedDifficulty == 'complex', onTap: () { Navigator.pop(ctx); setState(() => _selectedDifficulty = 'complex'); _currentPage = 1; _loadDemarches(); }),
            const SizedBox(height: 16),
          ],
        ),
      );
    });
  }
}

// ─── Cards & supporting widgets ─

class _DemarcheCard extends StatelessWidget {
  final Map<String, dynamic> demarche;
  const _DemarcheCard({required this.demarche});

  @override
  Widget build(BuildContext context) {
    final title = demarche['display_title'] ?? demarche['title'] ?? '';
    final description = demarche['display_description'] ?? demarche['description'] ?? '';
    final difficulty = demarche['difficulty'] ?? 'medium';
    final categoryName = demarche['category_name'] ?? '';
    final views = demarche['views_count'] ?? 0;
    final estimatedTime = demarche['estimated_time'] ?? '';
    final isFeatured = demarche['is_featured'] == true;

    return MkCard(
      onTap: () => context.push('/demarches/${demarche['id']}'),
      featured: isFeatured,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              MkBadge.difficulty(difficulty),
              if (isFeatured) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: MikandaColors.accentSubtle,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.star_rounded, size: 12, color: MikandaColors.accent),
                      const SizedBox(width: 2),
                      Text('Vedette', style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: MikandaColors.accent)),
                    ],
                  ),
                ),
              ],
              const Spacer(),
              if (estimatedTime.isNotEmpty)
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(Icons.schedule_rounded, size: 13, color: MikandaColors.textMuted),
                    const SizedBox(width: 3),
                    Text(estimatedTime, style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                  ],
                ),
            ],
          ),
          const SizedBox(height: 12),
          Text(title, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, height: 1.3), maxLines: 2, overflow: TextOverflow.ellipsis),
          if (description.isNotEmpty) ...[
            const SizedBox(height: 6),
            Text(description, style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary, height: 1.45), maxLines: 2, overflow: TextOverflow.ellipsis),
          ],
          const SizedBox(height: 12),
          Row(
            children: [
              if (categoryName.isNotEmpty)
                Expanded(child: Text(categoryName, style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted), maxLines: 1, overflow: TextOverflow.ellipsis)),
              const Icon(Icons.visibility_outlined, size: 12, color: MikandaColors.textMuted),
              const SizedBox(width: 3),
              Text('$views', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
              const SizedBox(width: 8),
              const Icon(Icons.chevron_right_rounded, size: 18, color: MikandaColors.textMuted),
            ],
          ),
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
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              label,
              style: TextStyle(
                fontSize: 13,
                fontWeight: isActive ? FontWeight.w600 : FontWeight.w400,
                color: isActive ? MikandaColors.accent : MikandaColors.text,
              ),
            ),
            const SizedBox(width: 4),
            Icon(Icons.keyboard_arrow_down_rounded, size: 16, color: isActive ? MikandaColors.accent : MikandaColors.textMuted),
          ],
        ),
      ),
    );
  }
}

class _DifficultyOption extends StatelessWidget {
  final String label;
  final Color? color;
  final bool isSelected;
  final VoidCallback onTap;
  const _DifficultyOption({required this.label, this.color, required this.isSelected, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 24),
      leading: color != null
          ? Container(width: 12, height: 12, decoration: BoxDecoration(color: color, shape: BoxShape.circle))
          : null,
      title: Text(label, style: TextStyle(fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400)),
      selected: isSelected,
      selectedTileColor: MikandaColors.accentSubtle,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadius)),
      trailing: isSelected ? const Icon(Icons.check_circle_rounded, color: MikandaColors.accent, size: 20) : null,
      onTap: () { MkHaptics.selection(); onTap(); },
    );
  }
}
