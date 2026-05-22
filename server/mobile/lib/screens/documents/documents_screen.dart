import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/document_service.dart';
import '../../widgets/common/mk_widgets.dart';

class DocumentsScreen extends StatefulWidget {
  const DocumentsScreen({super.key});

  @override
  State<DocumentsScreen> createState() => _DocumentsScreenState();
}

class _DocumentsScreenState extends State<DocumentsScreen> with SingleTickerProviderStateMixin {
  final DocumentService _service = DocumentService();
  late TabController _tabCtrl;

  List<dynamic> _templates = [];
  List<dynamic> _generated = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 2, vsync: this);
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
        _service.getTemplates(),
        _service.getGeneratedDocuments().catchError((_) => <dynamic>[]),
      ]);
      _templates = results[0];
      _generated = results[1];
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      body: NestedScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        headerSliverBuilder: (context, _) => [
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
            title: Text(lang.t('documents.title')),
            bottom: TabBar(
              controller: _tabCtrl,
              labelColor: MikandaColors.primary,
              unselectedLabelColor: MikandaColors.textMuted,
              indicatorColor: MikandaColors.primary,
              indicatorWeight: 2.5,
              indicatorSize: TabBarIndicatorSize.label,
              labelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
              unselectedLabelStyle: const TextStyle(fontSize: 13, fontWeight: FontWeight.w400),
              splashFactory: InkSparkle.splashFactory,
              tabs: [
                Tab(text: lang.t('documents.templates')),
                Tab(text: lang.t('documents.generated')),
              ],
            ),
          ),
        ],
        body: _isLoading
            ? const MkLoader()
            : TabBarView(
                controller: _tabCtrl,
                children: [
                  _buildTemplates(lang),
                  _buildGenerated(lang),
                ],
              ),
      ),
    );
  }

  Widget _buildTemplates(LanguageProvider lang) {
    if (_templates.isEmpty) {
      return MkEmptyState(icon: Icons.description_outlined, title: lang.t('documents.noTemplates'));
    }
    return RefreshIndicator(
      color: MikandaColors.accent,
      onRefresh: _loadData,
      child: ListView.separated(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 16, 20, 100),
        itemCount: _templates.length,
        separatorBuilder: (_, __) => const SizedBox(height: 10),
        itemBuilder: (context, index) {
          final t = _templates[index] as Map<String, dynamic>;
          return MkCard(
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
                      child: const Icon(Icons.description_outlined, size: 18, color: MikandaColors.accent),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(t['display_name'] ?? t['name'] ?? '', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    ),
                    if (t['type'] != null)
                      MkBadge(label: t['type'], backgroundColor: MikandaColors.infoLight, textColor: MikandaColors.info),
                  ],
                ),
                if (t['display_description'] != null || t['description'] != null) ...[
                  const SizedBox(height: 10),
                  Text(t['display_description'] ?? t['description'] ?? '',
                      style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary, height: 1.45), maxLines: 2, overflow: TextOverflow.ellipsis),
                ],
                if (t['demarche_name'] != null) ...[
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.link_rounded, size: 12, color: MikandaColors.textMuted),
                      const SizedBox(width: 4),
                      Text(t['demarche_name'], style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                    ],
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildGenerated(LanguageProvider lang) {
    if (_generated.isEmpty) {
      return MkEmptyState(
        icon: Icons.folder_outlined,
        title: lang.t('documents.noGenerated'),
        description: lang.t('documents.noGeneratedDesc'),
      );
    }
    return ListView.separated(
      physics: const BouncingScrollPhysics(),
      padding: const EdgeInsets.fromLTRB(20, 16, 20, 100),
      itemCount: _generated.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (context, index) {
        final g = _generated[index] as Map<String, dynamic>;
        return MkCard(
          child: Row(
            children: [
              Container(
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: MikandaColors.primary.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(kBorderRadius),
                ),
                child: const Icon(Icons.insert_drive_file_outlined, size: 20, color: MikandaColors.primary),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(g['title'] ?? '', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 4),
                    MkBadge.status(g['status'] ?? 'draft'),
                  ],
                ),
              ),
              PopupMenuButton(
                icon: const Icon(Icons.more_vert, size: 20, color: MikandaColors.textMuted),
                itemBuilder: (_) => [
                  const PopupMenuItem(value: 'delete', child: Text('Supprimer', style: TextStyle(color: MikandaColors.error))),
                ],
                onSelected: (v) async {
                  if (v == 'delete') {
                    await _service.deleteGeneratedDocument(g['id']);
                    _generated.removeAt(index);
                    setState(() {});
                  }
                },
              ),
            ],
          ),
        );
      },
    );
  }
}
