import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/predossier_service.dart';
import '../../widgets/common/mk_widgets.dart';

class PredossierDetailScreen extends StatefulWidget {
  final int predossierId;
  const PredossierDetailScreen({super.key, required this.predossierId});

  @override
  State<PredossierDetailScreen> createState() => _PredossierDetailScreenState();
}

class _PredossierDetailScreenState extends State<PredossierDetailScreen> {
  final PredossierService _service = PredossierService();
  Map<String, dynamic>? _predossier;
  List<dynamic> _timeline = [];
  bool _isLoading = true;
  final _noteCtrl = TextEditingController();
  String _noteType = 'note';

  @override
  void initState() {
    super.initState();
    _loadData();
  }

  @override
  void dispose() {
    _noteCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    try {
      final results = await Future.wait([
        _service.getPredossier(widget.predossierId),
        _service.getTimeline(widget.predossierId),
      ]);
      _predossier = results[0] as Map<String, dynamic>;
      _timeline = results[1] as List<dynamic>;
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  Future<void> _addNote() async {
    if (_noteCtrl.text.trim().isEmpty) return;
    try {
      await _service.addNote(widget.predossierId, type: _noteType, content: _noteCtrl.text.trim());
      _noteCtrl.clear();
      MkHaptics.success();
      showMkToast(context, 'Note ajoutée', isSuccess: true);
      _loadData();
    } catch (_) {
      showMkToast(context, 'Erreur', isError: true);
    }
  }

  Future<void> _submitDossier() async {
    try {
      await _service.submitPredossier(widget.predossierId);
      MkHaptics.success();
      showMkToast(context, 'Dossier soumis !', isSuccess: true);
      _loadData();
    } catch (_) {
      showMkToast(context, 'Erreur lors de la soumission', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    if (_isLoading) return Scaffold(appBar: AppBar(), body: const MkLoader());
    if (_predossier == null) return Scaffold(appBar: AppBar(), body: const MkEmptyState(icon: Icons.error_outline, title: 'Dossier introuvable'));

    final p = _predossier!;
    return Scaffold(
      appBar: AppBar(
        title: Text(p['title'] ?? '', style: const TextStyle(fontSize: 16)),
        backgroundColor: Colors.white.withValues(alpha: 0.88),
        surfaceTintColor: Colors.transparent,
        flexibleSpace: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: const SizedBox.expand(),
          ),
        ),
        actions: [
          PopupMenuButton(
            icon: const Icon(Icons.more_vert, size: 22),
            itemBuilder: (_) => [
              if (p['status'] == 'documents_ready')
                PopupMenuItem(value: 'submit', child: Text(lang.t('predossiers.submit'))),
              if (p['status'] == 'awaiting_payment')
                PopupMenuItem(value: 'pay', child: Text(lang.t('predossiers.pay'))),
              const PopupMenuItem(value: 'delete', child: Text('Supprimer', style: TextStyle(color: MikandaColors.error))),
            ],
            onSelected: (v) {
              if (v == 'submit') _submitDossier();
              if (v == 'pay') _showPaymentModal();
              if (v == 'delete') _confirmDelete();
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        color: MikandaColors.accent,
        onRefresh: _loadData,
        child: ListView(
          physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
          padding: const EdgeInsets.fromLTRB(20, 16, 20, 32),
          children: [
            // Status
            _StatusBanner(status: p['status'] ?? ''),
            const SizedBox(height: 16),

            // Info card
            MkCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  if (p['demarche_name'] != null) ...[
                    Row(
                      children: [
                        Container(
                          padding: const EdgeInsets.all(8),
                          decoration: BoxDecoration(
                            color: MikandaColors.primary.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(kBorderRadius),
                          ),
                          child: const Icon(Icons.description_outlined, size: 18, color: MikandaColors.primary),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(lang.t('predossiers.demarche'), style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                              Text(p['demarche_name'], style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const MkDivider(),
                  ],
                  if (p['reference'] != null) ...[
                    Row(
                      children: [
                        const Icon(Icons.tag_rounded, size: 14, color: MikandaColors.textMuted),
                        const SizedBox(width: 6),
                        Text('Réf: ${p['reference']}', style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted)),
                      ],
                    ),
                    const SizedBox(height: 8),
                  ],
                  if (p['target_date'] != null)
                    Row(
                      children: [
                        const Icon(Icons.calendar_today_rounded, size: 14, color: MikandaColors.textMuted),
                        const SizedBox(width: 6),
                        Text('Date cible: ${p['target_date']}', style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary)),
                      ],
                    ),
                ],
              ),
            ),
            const SizedBox(height: 16),

            // Documents
            if (p['documents'] != null && (p['documents'] as List).isNotEmpty) ...[
              MkSectionHeader(title: lang.t('predossiers.documents'), subtitle: '${(p['documents'] as List).length} fichier(s)'),
              const SizedBox(height: 10),
              ...(p['documents'] as List).map((doc) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: MkCard(
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                  child: Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: MikandaColors.accent.withValues(alpha: 0.08),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.insert_drive_file_outlined, size: 16, color: MikandaColors.accent),
                      ),
                      const SizedBox(width: 10),
                      Expanded(child: Text(doc['title'] ?? '', style: const TextStyle(fontSize: 13))),
                    ],
                  ),
                ),
              )),
              const SizedBox(height: 16),
            ],

            // Timeline
            MkSectionHeader(title: lang.t('predossiers.timeline'), subtitle: '${_timeline.length} entrée(s)'),
            const SizedBox(height: 12),
            if (_timeline.isEmpty)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 8),
                child: Text('Aucune activité', style: TextStyle(fontSize: 13, color: MikandaColors.textMuted)),
              )
            else
              ..._timeline.map((entry) => _TimelineItem(entry: entry as Map<String, dynamic>)),

            // Add note
            const SizedBox(height: 24),
            MkSectionHeader(title: lang.t('predossiers.addNote')),
            const SizedBox(height: 10),
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              physics: const BouncingScrollPhysics(),
              child: Row(
                children: ['note', 'reminder', 'progress'].map((t) {
                  final selected = _noteType == t;
                  final label = t == 'note' ? 'Note' : t == 'reminder' ? 'Rappel' : 'Progrès';
                  return Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: GestureDetector(
                      onTap: () { MkHaptics.light(); setState(() => _noteType = t); },
                      child: AnimatedContainer(
                        duration: kFast,
                        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(
                          color: selected ? MikandaColors.accentSubtle : Colors.white,
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(color: selected ? MikandaColors.accent.withValues(alpha: 0.3) : MikandaColors.border, width: selected ? 1.0 : 0.5),
                        ),
                        child: Text(label, style: TextStyle(fontSize: 13, fontWeight: selected ? FontWeight.w600 : FontWeight.w400, color: selected ? MikandaColors.accent : MikandaColors.text)),
                      ),
                    ),
                  );
                }).toList(),
              ),
            ),
            const SizedBox(height: 10),
            TextField(
              controller: _noteCtrl,
              maxLines: 3,
              decoration: const InputDecoration(hintText: 'Écrire une note...'),
            ),
            const SizedBox(height: 10),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _addNote,
                child: Text(lang.t('common.add')),
              ),
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  void _showPaymentModal() {
    final phoneCtrl = TextEditingController(text: '234');
    showMkBottomSheet(context, builder: (ctx) {
      return SafeArea(
        child: Padding(
          padding: EdgeInsets.fromLTRB(20, 4, 20, MediaQuery.of(ctx).viewInsets.bottom + 16),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Paiement', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
              const SizedBox(height: 16),
              TextField(
                controller: phoneCtrl,
                keyboardType: TextInputType.phone,
                decoration: const InputDecoration(labelText: 'Numéro de téléphone', prefixIcon: Icon(Icons.phone_rounded)),
              ),
              const SizedBox(height: 16),
              ElevatedButton(
                onPressed: () async {
                  if (phoneCtrl.text.length < 9 || !phoneCtrl.text.startsWith('234')) {
                    showMkToast(context, 'Numéro invalide (doit commencer par 234)', isError: true);
                    return;
                  }
                  try {
                    await _service.simulatePayment(widget.predossierId, phoneCtrl.text);
                    if (ctx.mounted) Navigator.pop(ctx);
                    MkHaptics.success();
                    showMkToast(context, 'Paiement simulé avec succès !', isSuccess: true);
                    _loadData();
                  } catch (_) {
                    showMkToast(context, 'Erreur de paiement', isError: true);
                  }
                },
                child: const Text('Payer'),
              ),
            ],
          ),
        ),
      );
    });
  }

  void _confirmDelete() {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadiusXl)),
        title: const Text('Supprimer le dossier ?'),
        content: const Text('Cette action est irréversible.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: MikandaColors.error),
            onPressed: () async {
              Navigator.pop(ctx);
              await _service.deletePredossier(widget.predossierId);
              if (mounted) context.pop();
            },
            child: const Text('Supprimer'),
          ),
        ],
      ),
    );
  }
}

class _StatusBanner extends StatelessWidget {
  final String status;
  const _StatusBanner({required this.status});

  @override
  Widget build(BuildContext context) {
    final colors = {
      'not_started': MikandaColors.infoLight,
      'in_progress': MikandaColors.warningLight,
      'documents_ready': const Color(0xFFF0F6FF),
      'submitted': const Color(0xFFF0F6FF),
      'completed': MikandaColors.successLight,
      'cancelled': MikandaColors.errorLight,
    };
    final icons = {
      'not_started': Icons.hourglass_empty_rounded,
      'in_progress': Icons.sync_rounded,
      'documents_ready': Icons.check_circle_outline_rounded,
      'submitted': Icons.send_rounded,
      'completed': Icons.verified_rounded,
      'cancelled': Icons.cancel_outlined,
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        color: colors[status] ?? MikandaColors.bgSubtle,
        borderRadius: BorderRadius.circular(kBorderRadiusLg),
      ),
      child: Row(
        children: [
          Icon(icons[status] ?? Icons.info_outline, size: 20, color: MikandaColors.textSecondary),
          const SizedBox(width: 10),
          MkBadge.status(status),
        ],
      ),
    );
  }
}

class _TimelineItem extends StatelessWidget {
  final Map<String, dynamic> entry;
  const _TimelineItem({required this.entry});

  @override
  Widget build(BuildContext context) {
    final icons = {'note': Icons.note_outlined, 'reminder': Icons.alarm_rounded, 'progress': Icons.trending_up_rounded, 'status_change': Icons.swap_horiz_rounded};
    final colors = {'note': MikandaColors.primary, 'reminder': MikandaColors.warning, 'progress': MikandaColors.success, 'status_change': MikandaColors.info};
    final type = entry['type'] ?? 'note';
    final color = colors[type] ?? MikandaColors.primary;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: color.withValues(alpha: 0.08),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icons[type] ?? Icons.circle, size: 16, color: color),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(entry['content'] ?? '', style: const TextStyle(fontSize: 13)),
                const SizedBox(height: 2),
                Text(entry['created_at'] ?? '', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
