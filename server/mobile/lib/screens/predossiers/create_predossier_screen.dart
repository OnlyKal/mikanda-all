import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/predossier_service.dart';
import '../../services/demarche_service.dart';
import '../../widgets/common/mk_widgets.dart';

class CreatePredossierScreen extends StatefulWidget {
  const CreatePredossierScreen({super.key});

  @override
  State<CreatePredossierScreen> createState() => _CreatePredossierScreenState();
}

class _CreatePredossierScreenState extends State<CreatePredossierScreen> {
  final _formKey = GlobalKey<FormState>();
  final PredossierService _service = PredossierService();
  final DemarcheService _demarcheService = DemarcheService();

  final _titleCtrl = TextEditingController();
  final _notesCtrl = TextEditingController();
  int? _selectedDemarcheId;
  String? _selectedDemarcheName;
  DateTime? _targetDate;
  bool _isSubmitting = false;
  List<dynamic> _demarches = [];
  bool _loadingDemarches = true;

  @override
  void initState() {
    super.initState();
    _loadDemarches();
  }

  @override
  void dispose() {
    _titleCtrl.dispose();
    _notesCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadDemarches() async {
    try {
      final res = await _demarcheService.getDemarches(page: 1);
      _demarches = res['results'] ?? [];
    } catch (_) {}
    if (mounted) setState(() => _loadingDemarches = false);
  }

  Future<void> _pickDate() async {
    MkHaptics.light();
    final date = await showDatePicker(
      context: context,
      initialDate: _targetDate ?? DateTime.now().add(const Duration(days: 30)),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365 * 2)),
    );
    if (date != null) setState(() => _targetDate = date);
  }

  Future<void> _submit() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    if (_selectedDemarcheId == null) {
      showMkToast(context, 'Veuillez sélectionner une démarche', isError: true);
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      await _service.createPredossier({
        'title': _titleCtrl.text.trim(),
        'demarche': _selectedDemarcheId,
        if (_targetDate != null) 'target_date': _targetDate!.toIso8601String().split('T').first,
        if (_notesCtrl.text.trim().isNotEmpty) 'notes': _notesCtrl.text.trim(),
      });
      MkHaptics.success();
      showMkToast(context, 'Pré-dossier créé !', isSuccess: true);
      if (mounted) context.pop(true);
    } catch (_) {
      showMkToast(context, 'Erreur lors de la création', isError: true);
    }
    if (mounted) setState(() => _isSubmitting = false);
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();
    return Scaffold(
      appBar: AppBar(
        title: Text(lang.t('predossiers.createTitle')),
        backgroundColor: Colors.white.withValues(alpha: 0.88),
        surfaceTintColor: Colors.transparent,
        flexibleSpace: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: const SizedBox.expand(),
          ),
        ),
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
          children: [
            // Title
            TextFormField(
              controller: _titleCtrl,
              textInputAction: TextInputAction.next,
              decoration: const InputDecoration(labelText: 'Titre du dossier', prefixIcon: Icon(Icons.title_rounded)),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'Titre requis' : null,
            ),
            const SizedBox(height: 20),

            // Demarche picker
            Text('Démarche associée', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w500, color: MikandaColors.textSecondary)),
            const SizedBox(height: 8),
            _loadingDemarches
                ? ClipRRect(
                    borderRadius: BorderRadius.circular(4),
                    child: const LinearProgressIndicator(minHeight: 3),
                  )
                : GestureDetector(
                    onTap: () { MkHaptics.light(); _showDemarchePicker(); },
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                      decoration: BoxDecoration(
                        color: _selectedDemarcheName != null ? MikandaColors.accentSubtle : Colors.white,
                        border: Border.all(
                          color: _selectedDemarcheName != null ? MikandaColors.accent.withValues(alpha: 0.3) : MikandaColors.border,
                        ),
                        borderRadius: BorderRadius.circular(kBorderRadius),
                      ),
                      child: Row(
                        children: [
                          Icon(
                            Icons.description_outlined,
                            size: 20,
                            color: _selectedDemarcheName != null ? MikandaColors.accent : MikandaColors.textMuted,
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              _selectedDemarcheName ?? 'Sélectionner une démarche...',
                              style: TextStyle(
                                fontSize: 14,
                                color: _selectedDemarcheName != null ? MikandaColors.text : MikandaColors.textMuted,
                                fontWeight: _selectedDemarcheName != null ? FontWeight.w500 : FontWeight.w400,
                              ),
                            ),
                          ),
                          Icon(Icons.chevron_right_rounded, size: 20,
                            color: _selectedDemarcheName != null ? MikandaColors.accent : MikandaColors.textMuted),
                        ],
                      ),
                    ),
                  ),
            const SizedBox(height: 20),

            // Target date
            GestureDetector(
              onTap: _pickDate,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
                decoration: BoxDecoration(
                  color: _targetDate != null ? MikandaColors.accentSubtle : Colors.white,
                  border: Border.all(
                    color: _targetDate != null ? MikandaColors.accent.withValues(alpha: 0.3) : MikandaColors.border,
                  ),
                  borderRadius: BorderRadius.circular(kBorderRadius),
                ),
                child: Row(
                  children: [
                    Icon(Icons.calendar_today_rounded, size: 20,
                      color: _targetDate != null ? MikandaColors.accent : MikandaColors.textMuted),
                    const SizedBox(width: 10),
                    Text(
                      _targetDate != null
                          ? '${_targetDate!.day}/${_targetDate!.month}/${_targetDate!.year}'
                          : 'Date cible (optionnel)',
                      style: TextStyle(
                        fontSize: 14,
                        color: _targetDate != null ? MikandaColors.text : MikandaColors.textMuted,
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 20),

            // Notes
            TextFormField(
              controller: _notesCtrl,
              maxLines: 4,
              decoration: const InputDecoration(
                labelText: 'Notes (optionnel)',
                alignLabelWithHint: true,
                prefixIcon: Padding(padding: EdgeInsets.only(bottom: 60), child: Icon(Icons.note_outlined)),
              ),
            ),
            const SizedBox(height: 28),

            // Submit
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _isSubmitting ? null : _submit,
                style: ElevatedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 14)),
                child: _isSubmitting
                    ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : Text(lang.t('predossiers.create')),
              ),
            ),
          ],
        ),
      ),
    );
  }

  void _showDemarchePicker() {
    final searchCtrl = TextEditingController();
    showMkBottomSheet(context, builder: (ctx) {
      return StatefulBuilder(
        builder: (ctx, setSheetState) {
          final query = searchCtrl.text.toLowerCase();
          final filtered = query.isEmpty
              ? _demarches
              : _demarches.where((d) => (d['name']?.toString().toLowerCase() ?? '').contains(query)).toList();
          return SafeArea(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
                  child: const Text('Sélectionner une démarche', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: MkSearchField(
                    controller: searchCtrl,
                    hint: 'Rechercher...',
                    onChanged: (_) => setSheetState(() {}),
                    onClear: () => setSheetState(() {}),
                  ),
                ),
                const SizedBox(height: 8),
                ConstrainedBox(
                  constraints: BoxConstraints(maxHeight: MediaQuery.of(context).size.height * 0.5),
                  child: ListView.builder(
                    shrinkWrap: true,
                    itemCount: filtered.length,
                    itemBuilder: (_, i) {
                      final d = filtered[i];
                      final isSelected = _selectedDemarcheId == d['id'];
                      return ListTile(
                        contentPadding: const EdgeInsets.symmetric(horizontal: 24),
                        title: Text(d['name'] ?? '', style: const TextStyle(fontSize: 14)),
                        subtitle: d['category_name'] != null ? Text(d['category_name'], style: const TextStyle(fontSize: 12)) : null,
                        trailing: isSelected ? const Icon(Icons.check_circle_rounded, color: MikandaColors.accent, size: 20) : null,
                        selected: isSelected,
                        selectedTileColor: MikandaColors.accentSubtle,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadius)),
                        onTap: () {
                          setState(() {
                            _selectedDemarcheId = d['id'];
                            _selectedDemarcheName = d['name'];
                          });
                          Navigator.pop(ctx);
                        },
                      );
                    },
                  ),
                ),
                const SizedBox(height: 16),
              ],
            ),
          );
        },
      );
    });
  }
}
