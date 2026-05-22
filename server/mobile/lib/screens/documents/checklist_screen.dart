import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/document_service.dart';
import '../../widgets/common/mk_widgets.dart';

class ChecklistScreen extends StatefulWidget {
  final int demarcheId;
  const ChecklistScreen({super.key, required this.demarcheId});

  @override
  State<ChecklistScreen> createState() => _ChecklistScreenState();
}

class _ChecklistScreenState extends State<ChecklistScreen> {
  final DocumentService _service = DocumentService();
  Map<String, dynamic>? _checklist;
  List<dynamic> _items = [];
  bool _isLoading = true;
  final _newItemCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _loadChecklist();
  }

  @override
  void dispose() {
    _newItemCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadChecklist() async {
    try {
      final checklists = await _service.getChecklists();
      final existing = checklists.where((c) => c['demarche'] == widget.demarcheId).toList();
      if (existing.isNotEmpty) {
        _checklist = existing.first as Map<String, dynamic>;
      } else {
        _checklist = await _service.createChecklist(widget.demarcheId);
      }
      _items = (_checklist!['items'] as List<dynamic>?) ?? [];
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  Future<void> _toggleItem(int itemId) async {
    if (_checklist == null) return;
    try {
      await _service.checkItem(_checklist!['id'], itemId);
      final idx = _items.indexWhere((i) => i['id'] == itemId);
      if (idx != -1) {
        _items[idx]['is_checked'] = !(_items[idx]['is_checked'] ?? false);
        setState(() {});
        MkHaptics.selection();
        _checkCompletion();
      }
    } catch (_) {}
  }

  Future<void> _addItem() async {
    final name = _newItemCtrl.text.trim();
    if (name.isEmpty || _checklist == null) return;
    try {
      final item = await _service.addItem(_checklist!['id'], name);
      _items.add(item);
      _newItemCtrl.clear();
      MkHaptics.light();
      setState(() {});
    } catch (_) {}
  }

  Future<void> _removeItem(int itemId) async {
    if (_checklist == null) return;
    try {
      await _service.removeItem(_checklist!['id'], itemId);
      _items.removeWhere((i) => i['id'] == itemId);
      setState(() {});
    } catch (_) {}
  }

  void _checkCompletion() {
    final mandatory = _items.where((i) => i['is_mandatory'] == true);
    final allDone = mandatory.every((i) => i['is_checked'] == true);
    if (allDone && mandatory.isNotEmpty) {
      MkHaptics.success();
      showMkToast(context, 'Tous les documents obligatoires sont prêts !', isSuccess: true);
    }
  }

  int get _checkedCount => _items.where((i) => i['is_checked'] == true).length;
  double get _progress => _items.isEmpty ? 0 : _checkedCount / _items.length;

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      appBar: AppBar(
        title: Text(lang.t('checklist.title')),
        backgroundColor: Colors.white.withValues(alpha: 0.88),
        surfaceTintColor: Colors.transparent,
        flexibleSpace: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: const SizedBox.expand(),
          ),
        ),
      ),
      body: _isLoading
          ? const MkLoader()
          : ListView(
              physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
              padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
              children: [
                _buildProgress(lang),
                const SizedBox(height: 24),
                ..._buildSection(
                  lang.t('checklist.mandatory'),
                  Icons.priority_high_rounded,
                  _items.where((i) => i['is_mandatory'] == true).toList(),
                  MikandaColors.error,
                ),
                const SizedBox(height: 20),
                ..._buildSection(
                  lang.t('checklist.optional'),
                  Icons.description_outlined,
                  _items.where((i) => i['is_mandatory'] != true && i['is_custom'] != true).toList(),
                  MikandaColors.textSecondary,
                ),
                const SizedBox(height: 20),
                ..._buildSection(
                  lang.t('checklist.personal'),
                  Icons.person_outline_rounded,
                  _items.where((i) => i['is_custom'] == true).toList(),
                  MikandaColors.accent,
                ),
                const SizedBox(height: 24),
                _buildAddItem(lang),
                const SizedBox(height: 32),
              ],
            ),
    );
  }

  Widget _buildProgress(LanguageProvider lang) {
    final percent = (_progress * 100).round();
    return MkCard(
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Row(
                children: [
                  Container(
                    padding: const EdgeInsets.all(8),
                    decoration: BoxDecoration(
                      color: (percent == 100 ? MikandaColors.success : MikandaColors.accent).withValues(alpha: 0.08),
                      borderRadius: BorderRadius.circular(kBorderRadius),
                    ),
                    child: Icon(
                      percent == 100 ? Icons.check_circle_rounded : Icons.pie_chart_rounded,
                      size: 18,
                      color: percent == 100 ? MikandaColors.success : MikandaColors.accent,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Text(lang.t('checklist.progress'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                ],
              ),
              Text('$percent%', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: percent == 100 ? MikandaColors.success : MikandaColors.accent)),
            ],
          ),
          const SizedBox(height: 14),
          ClipRRect(
            borderRadius: BorderRadius.circular(6),
            child: LinearProgressIndicator(
              value: _progress,
              minHeight: 8,
              backgroundColor: MikandaColors.borderLight,
              valueColor: AlwaysStoppedAnimation(percent == 100 ? MikandaColors.success : MikandaColors.accent),
            ),
          ),
          const SizedBox(height: 8),
          Text('$_checkedCount / ${_items.length} ${lang.t('checklist.items')}',
              style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted)),
        ],
      ),
    );
  }

  Widget _buildAddItem(LanguageProvider lang) {
    return MkCard(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: _newItemCtrl,
              decoration: InputDecoration(
                hintText: lang.t('checklist.addItem'),
                border: InputBorder.none,
                isDense: true,
                contentPadding: const EdgeInsets.symmetric(vertical: 8),
              ),
              onSubmitted: (_) => _addItem(),
            ),
          ),
          const SizedBox(width: 8),
          GestureDetector(
            onTap: _addItem,
            child: Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: MikandaColors.accent.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(kBorderRadius),
              ),
              child: const Icon(Icons.add_rounded, color: MikandaColors.accent, size: 20),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _buildSection(String title, IconData icon, List<dynamic> items, Color accentColor) {
    if (items.isEmpty) return [];
    return [
      MkSectionHeader(title: title, subtitle: '${items.length} élément${items.length > 1 ? 's' : ''}'),
      const SizedBox(height: 8),
      ...items.map((item) {
        final checked = item['is_checked'] == true;
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 3),
          child: MkCard(
            onTap: () => _toggleItem(item['id']),
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
            child: Row(
              children: [
                AnimatedContainer(
                  duration: kFast,
                  width: 24,
                  height: 24,
                  decoration: BoxDecoration(
                    color: checked ? MikandaColors.success : Colors.transparent,
                    borderRadius: BorderRadius.circular(6),
                    border: Border.all(
                      color: checked ? MikandaColors.success : MikandaColors.border,
                      width: checked ? 0 : 1.5,
                    ),
                  ),
                  child: checked ? const Icon(Icons.check_rounded, size: 16, color: Colors.white) : null,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    item['display_name'] ?? item['name'] ?? '',
                    style: TextStyle(
                      fontSize: 14,
                      decoration: checked ? TextDecoration.lineThrough : null,
                      color: checked ? MikandaColors.textMuted : MikandaColors.text,
                    ),
                  ),
                ),
                if (item['is_custom'] == true)
                  GestureDetector(
                    onTap: () => _removeItem(item['id']),
                    child: Container(
                      padding: const EdgeInsets.all(4),
                      child: const Icon(Icons.close_rounded, size: 16, color: MikandaColors.textMuted),
                    ),
                  ),
              ],
            ),
          ),
        );
      }),
    ];
  }
}
