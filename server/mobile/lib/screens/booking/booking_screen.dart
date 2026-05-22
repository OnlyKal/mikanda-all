import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/settings_service.dart';
import '../../widgets/common/mk_widgets.dart';

class BookingScreen extends StatefulWidget {
  const BookingScreen({super.key});

  @override
  State<BookingScreen> createState() => _BookingScreenState();
}

class _BookingScreenState extends State<BookingScreen>
    with SingleTickerProviderStateMixin {
  final SettingsService _settingsService = SettingsService();
  late TabController _tabCtrl;

  // Form state
  List<dynamic> _partners = [];
  Map<String, dynamic>? _selectedPartner;
  final _serviceCtrl = TextEditingController();
  DateTime? _selectedDate;
  TimeOfDay? _selectedTime;
  int? _linkedDemarcheId;
  bool _isSubmitting = false;

  // History state
  List<dynamic> _bookings = [];
  bool _isLoading = true;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 2, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    _serviceCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final results = await Future.wait([
        _settingsService.getPartners(),
        _settingsService.getBookings(),
      ]);
      _partners = results[0];
      _bookings = results[1];
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  Future<void> _pickDate() async {
    final d = await showDatePicker(
      context: context,
      initialDate: DateTime.now().add(const Duration(days: 1)),
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 90)),
    );
    if (d != null) {
      MkHaptics.selection();
      setState(() => _selectedDate = d);
    }
  }

  Future<void> _pickTime() async {
    final t = await showTimePicker(
      context: context,
      initialTime: const TimeOfDay(hour: 9, minute: 0),
    );
    if (t != null) {
      MkHaptics.selection();
      setState(() => _selectedTime = t);
    }
  }

  Future<void> _submit() async {
    if (_selectedPartner == null ||
        _selectedDate == null ||
        _selectedTime == null) {
      showMkToast(context, 'Veuillez remplir tous les champs obligatoires',
          isError: true);
      return;
    }
    setState(() => _isSubmitting = true);
    try {
      await _settingsService.createBooking({
        'partner': _selectedPartner!['id'],
        'service': _serviceCtrl.text.trim(),
        'date': _selectedDate!.toIso8601String().split('T').first,
        'time':
            '${_selectedTime!.hour.toString().padLeft(2, '0')}:${_selectedTime!.minute.toString().padLeft(2, '0')}',
        if (_linkedDemarcheId != null) 'demarche': _linkedDemarcheId,
      });
      MkHaptics.success();
      showMkToast(context, 'Rendez-vous créé !', isSuccess: true);
      _serviceCtrl.clear();
      _selectedPartner = null;
      _selectedDate = null;
      _selectedTime = null;
      _linkedDemarcheId = null;
      _tabCtrl.animateTo(1);
      _load();
    } catch (_) {
      showMkToast(context, 'Erreur', isError: true);
    }
    if (mounted) setState(() => _isSubmitting = false);
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(kToolbarHeight + 46),
        child: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: AppBar(
              backgroundColor: Colors.white.withValues(alpha: 0.88),
              title: Text(lang.t('booking.title')),
              bottom: TabBar(
                controller: _tabCtrl,
                splashFactory: InkSparkle.splashFactory,
                tabs: [
                  Tab(text: lang.t('booking.newBooking')),
                  Tab(text: lang.t('booking.history')),
                ],
              ),
            ),
          ),
        ),
      ),
      body: _isLoading
          ? const MkLoader()
          : TabBarView(
              controller: _tabCtrl,
              children: [
                _buildForm(lang),
                _buildHistory(lang),
              ],
            ),
    );
  }

  Widget _buildForm(LanguageProvider lang) {
    return ListView(
      physics: const BouncingScrollPhysics(),
      padding: EdgeInsets.fromLTRB(
        20,
        MediaQuery.of(context).padding.top + kToolbarHeight + 58,
        20,
        100,
      ),
      children: [
        // Partner selection
        MkSectionHeader(
          title: lang.t('booking.partner'),
          subtitle: 'Choisissez votre partenaire',
        ),
        const SizedBox(height: 10),
        GestureDetector(
          onTap: () {
            MkHaptics.light();
            _showPartnerPicker();
          },
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 220),
            curve: Curves.easeInOut,
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            decoration: BoxDecoration(
              color: _selectedPartner != null
                  ? MikandaColors.accent.withValues(alpha: 0.04)
                  : Colors.white,
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
              border: Border.all(
                color: _selectedPartner != null
                    ? MikandaColors.accent.withValues(alpha: 0.3)
                    : MikandaColors.border,
              ),
              boxShadow: [MikandaShadows.xs],
            ),
            child: Row(
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: _selectedPartner != null
                        ? MikandaColors.accent.withValues(alpha: 0.08)
                        : MikandaColors.bgSubtle,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(
                    Icons.business_rounded,
                    size: 18,
                    color: _selectedPartner != null
                        ? MikandaColors.accent
                        : MikandaColors.textMuted,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        _selectedPartner?['name'] ?? 'Sélectionner un partenaire...',
                        style: TextStyle(
                          fontSize: 14,
                          fontWeight: _selectedPartner != null
                              ? FontWeight.w600
                              : FontWeight.w400,
                          color: _selectedPartner != null
                              ? MikandaColors.textPrimary
                              : MikandaColors.textMuted,
                        ),
                      ),
                      if (_selectedPartner?['description'] != null) ...[
                        const SizedBox(height: 2),
                        Text(
                          _selectedPartner!['description'],
                          style: const TextStyle(
                            fontSize: 12,
                            color: MikandaColors.textMuted,
                          ),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ],
                  ),
                ),
                Icon(
                  _selectedPartner != null
                      ? Icons.check_circle_rounded
                      : Icons.chevron_right_rounded,
                  size: 20,
                  color: _selectedPartner != null
                      ? MikandaColors.accent
                      : MikandaColors.textMuted,
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 24),

        // Service
        MkSectionHeader(
          title: lang.t('booking.service'),
          subtitle: 'Décrivez le service souhaité',
        ),
        const SizedBox(height: 10),
        TextField(
          controller: _serviceCtrl,
          decoration: InputDecoration(
            hintText: 'Ex: Consultation, Traitement dossier...',
            prefixIcon: const Icon(Icons.miscellaneous_services_rounded, size: 20),
            border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
            ),
          ),
        ),
        const SizedBox(height: 24),

        // Date & Time
        MkSectionHeader(
          title: 'Date & Heure',
          subtitle: 'Planifiez votre rendez-vous',
        ),
        const SizedBox(height: 10),
        Row(
          children: [
            Expanded(child: _buildDateTimePicker(
              icon: Icons.calendar_today_rounded,
              label: _selectedDate != null
                  ? '${_selectedDate!.day}/${_selectedDate!.month}/${_selectedDate!.year}'
                  : 'Date',
              isSelected: _selectedDate != null,
              onTap: _pickDate,
            )),
            const SizedBox(width: 12),
            Expanded(child: _buildDateTimePicker(
              icon: Icons.access_time_rounded,
              label: _selectedTime != null
                  ? '${_selectedTime!.hour.toString().padLeft(2, '0')}:${_selectedTime!.minute.toString().padLeft(2, '0')}'
                  : 'Heure',
              isSelected: _selectedTime != null,
              onTap: _pickTime,
            )),
          ],
        ),
        const SizedBox(height: 32),

        // Submit
        SizedBox(
          height: kTouchTarget,
          child: ElevatedButton(
            onPressed: _isSubmitting ? null : _submit,
            child: _isSubmitting
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: Colors.white,
                    ),
                  )
                : Text(lang.t('booking.confirm')),
          ),
        ),
      ],
    );
  }

  Widget _buildDateTimePicker({
    required IconData icon,
    required String label,
    required bool isSelected,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        curve: Curves.easeInOut,
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        decoration: BoxDecoration(
          color: isSelected
              ? MikandaColors.accent.withValues(alpha: 0.04)
              : Colors.white,
          borderRadius: BorderRadius.circular(kBorderRadiusLg),
          border: Border.all(
            color: isSelected
                ? MikandaColors.accent.withValues(alpha: 0.3)
                : MikandaColors.border,
          ),
          boxShadow: [MikandaShadows.xs],
        ),
        child: Row(
          children: [
            Icon(
              icon,
              size: 18,
              color: isSelected ? MikandaColors.accent : MikandaColors.textMuted,
            ),
            const SizedBox(width: 10),
            Text(
              label,
              style: TextStyle(
                fontSize: 14,
                fontWeight: isSelected ? FontWeight.w500 : FontWeight.w400,
                color: isSelected
                    ? MikandaColors.textPrimary
                    : MikandaColors.textMuted,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildHistory(LanguageProvider lang) {
    if (_bookings.isEmpty) {
      return Padding(
        padding: EdgeInsets.only(
          top: MediaQuery.of(context).padding.top + kToolbarHeight + 80,
        ),
        child: const MkEmptyState(
          icon: Icons.calendar_today_rounded,
          title: 'Aucun rendez-vous',
        ),
      );
    }

    return RefreshIndicator(
      color: MikandaColors.accent,
      onRefresh: _load,
      child: ListView.builder(
        physics: const BouncingScrollPhysics(
          parent: AlwaysScrollableScrollPhysics(),
        ),
        padding: EdgeInsets.fromLTRB(
          20,
          MediaQuery.of(context).padding.top + kToolbarHeight + 58,
          20,
          100,
        ),
        itemCount: _bookings.length,
        itemBuilder: (_, i) {
          final b = _bookings[i] as Map<String, dynamic>;
          return _BookingCard(booking: b, onCancel: () async {
            await _settingsService.cancelBooking(b['id']);
            showMkToast(context, 'Rendez-vous annulé', isSuccess: true);
            _load();
          });
        },
      ),
    );
  }

  void _showPartnerPicker() {
    showMkBottomSheet(
      context,
      title: 'Partenaires',
      child: ListView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: _partners.length,
        itemBuilder: (_, i) {
          final p = _partners[i];
          final isSelected = _selectedPartner?['id'] == p['id'];
          return ListTile(
            leading: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: isSelected
                    ? MikandaColors.accent.withValues(alpha: 0.08)
                    : MikandaColors.bgSubtle,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(
                Icons.business_rounded,
                size: 18,
                color: isSelected ? MikandaColors.accent : MikandaColors.textMuted,
              ),
            ),
            title: Text(
              p['name'] ?? '',
              style: TextStyle(
                fontSize: 14,
                fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
              ),
            ),
            subtitle: p['description'] != null
                ? Text(
                    p['description'],
                    style: const TextStyle(fontSize: 12),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  )
                : null,
            trailing: isSelected
                ? const Icon(Icons.check_circle, color: MikandaColors.accent, size: 20)
                : null,
            onTap: () {
              MkHaptics.selection();
              setState(() => _selectedPartner = p);
              Navigator.pop(context);
            },
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
            ),
          );
        },
      ),
    );
  }
}

// ─── Booking card ───────────────────────────────────────

class _BookingCard extends StatelessWidget {
  final Map<String, dynamic> booking;
  final VoidCallback onCancel;
  const _BookingCard({required this.booking, required this.onCancel});

  @override
  Widget build(BuildContext context) {
    final status = booking['status'] as String? ?? 'pending';

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: MkCard(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: MikandaColors.accent.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: const Icon(
                    Icons.calendar_month_rounded,
                    size: 20,
                    color: MikandaColors.accent,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    booking['partner_name'] ?? '',
                    style: const TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
                MkBadge.status(status),
              ],
            ),
            const SizedBox(height: 12),
            if (booking['service'] != null) ...[
              Text(
                booking['service'],
                style: const TextStyle(
                  fontSize: 13,
                  color: MikandaColors.textSecondary,
                ),
              ),
              const SizedBox(height: 8),
            ],
            Row(
              children: [
                Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    color: MikandaColors.bgSubtle,
                    borderRadius: BorderRadius.circular(7),
                  ),
                  child: const Icon(
                    Icons.calendar_today_rounded,
                    size: 13,
                    color: MikandaColors.textMuted,
                  ),
                ),
                const SizedBox(width: 8),
                Text(
                  '${booking['date'] ?? ''} à ${booking['time'] ?? ''}',
                  style: const TextStyle(
                    fontSize: 12,
                    color: MikandaColors.textMuted,
                  ),
                ),
              ],
            ),
            if (status == 'pending') ...[
              const SizedBox(height: 10),
              const MkDivider(),
              const SizedBox(height: 8),
              Align(
                alignment: Alignment.centerRight,
                child: GestureDetector(
                  onTap: () {
                    MkHaptics.medium();
                    onCancel();
                  },
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 14,
                      vertical: 7,
                    ),
                    decoration: BoxDecoration(
                      color: MikandaColors.error.withValues(alpha: 0.06),
                      borderRadius: BorderRadius.circular(8),
                    ),
                    child: const Text(
                      'Annuler',
                      style: TextStyle(
                        fontSize: 13,
                        fontWeight: FontWeight.w500,
                        color: MikandaColors.error,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
