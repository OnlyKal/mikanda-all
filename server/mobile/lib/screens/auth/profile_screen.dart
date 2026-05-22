import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../widgets/common/mk_widgets.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final lang = context.watch<LanguageProvider>();

    if (!auth.isAuthenticated) {
      return Scaffold(
        body: MkEmptyState(
          icon: Icons.person_outline_rounded,
          title: lang.t('profile.notLoggedIn'),
          description: lang.t('profile.loginPrompt'),
          actionLabel: lang.t('auth.login'),
          onAction: () => context.push('/login'),
        ),
      );
    }

    final user = auth.user ?? {};
    final name = '${user['first_name'] ?? ''} ${user['last_name'] ?? ''}'.trim();

    return Scaffold(
      body: RefreshIndicator(
        color: MikandaColors.accent,
        onRefresh: () => auth.refreshProfile(),
        child: CustomScrollView(
          physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
          slivers: [
            // ─ Profile header ─
            SliverAppBar(
              expandedHeight: 200,
              pinned: true,
              backgroundColor: MikandaColors.bgHero,
              surfaceTintColor: Colors.transparent,
              flexibleSpace: FlexibleSpaceBar(
                background: Container(
                  decoration: const BoxDecoration(color: MikandaColors.bgHero),
                  child: SafeArea(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(24, 50, 24, 20),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 32,
                            backgroundColor: MikandaColors.accent,
                            child: Text(
                              name.isNotEmpty ? name[0].toUpperCase() : '?',
                              style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: Colors.white),
                            ),
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  name.isNotEmpty ? name : 'Utilisateur',
                                  style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: Colors.white),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  user['email'] ?? '',
                                  style: TextStyle(fontSize: 13, color: Colors.white.withValues(alpha: 0.7)),
                                ),
                                if (user['is_verified'] == true) ...[
                                  const SizedBox(height: 6),
                                  Container(
                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                                    decoration: BoxDecoration(
                                      color: MikandaColors.success.withValues(alpha: 0.2),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Icon(Icons.verified, size: 12, color: MikandaColors.successLight),
                                        const SizedBox(width: 4),
                                        Text('Vérifié', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: MikandaColors.successLight)),
                                      ],
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
              actions: [
                MkIconButton(icon: Icons.notifications_outlined, color: Colors.white, onTap: () => context.push('/notifications')),
                PopupMenuButton<String>(
                  icon: const Icon(Icons.more_vert, size: 22, color: Colors.white),
                  itemBuilder: (_) => <PopupMenuEntry<String>>[
                    PopupMenuItem<String>(value: 'language', child: Row(children: [const Icon(Icons.language_rounded, size: 18), const SizedBox(width: 10), Text(lang.t('profile.language'))])),
                    PopupMenuItem<String>(value: 'about', child: Row(children: [const Icon(Icons.info_outline_rounded, size: 18), const SizedBox(width: 10), Text(lang.t('profile.about'))])),
                    const PopupMenuDivider(),
                    PopupMenuItem<String>(value: 'logout', child: Row(children: [const Icon(Icons.logout_rounded, size: 18, color: MikandaColors.error), const SizedBox(width: 10), Text(lang.t('profile.logout'), style: const TextStyle(color: MikandaColors.error))])),
                  ],
                  onSelected: (v) {
                    if (v == 'logout') _showLogoutDialog(context, auth, lang);
                    if (v == 'language') _showLanguagePicker(context, lang);
                    if (v == 'about') context.push('/about');
                  },
                ),
              ],
            ),

            // ─ Stats row ─
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                child: Row(
                  children: [
                    _StatPill(value: '${user['active_demarches'] ?? 0}', label: lang.t('profile.active'), color: MikandaColors.accent),
                    const SizedBox(width: 10),
                    _StatPill(value: '${user['completed_demarches'] ?? 0}', label: lang.t('profile.completed'), color: MikandaColors.success),
                    const SizedBox(width: 10),
                    _StatPill(value: '${user['predossiers_count'] ?? 0}', label: lang.t('profile.dossiers'), color: MikandaColors.primary),
                  ],
                ),
              ),
            ),

            // ─ Info card ─
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                child: MkCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(lang.t('profile.personalInfo'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                      const SizedBox(height: 14),
                      _InfoLine(icon: Icons.phone_outlined, label: lang.t('auth.phone'), value: user['phone'] ?? '-'),
                      const MkDivider(indent: 0),
                      _InfoLine(icon: Icons.location_on_outlined, label: lang.t('auth.province'), value: user['province_name'] ?? '-'),
                      const MkDivider(indent: 0),
                      _InfoLine(icon: Icons.location_city_outlined, label: lang.t('auth.city'), value: user['city_name'] ?? '-'),
                      const MkDivider(indent: 0),
                      _InfoLine(icon: Icons.calendar_today_outlined, label: lang.t('profile.memberSince'), value: user['date_joined'] ?? '-'),
                    ],
                  ),
                ),
              ),
            ),

            // ─ Actions ─
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                child: MkCard(
                  padding: const EdgeInsets.symmetric(vertical: 4),
                  child: Column(
                    children: [
                      _ActionRow(icon: Icons.edit_outlined, label: lang.t('profile.editProfile'), onTap: () => showMkToast(context, 'Édition du profil — À venir')),
                      const MkDivider(indent: 52),
                      _ActionRow(icon: Icons.lock_outline_rounded, label: lang.t('profile.changePassword'), onTap: () => showMkToast(context, 'Changement de mot de passe — À venir')),
                      const MkDivider(indent: 52),
                      _ActionRow(icon: Icons.history_rounded, label: lang.t('profile.history'), onTap: () => context.push('/history')),
                      const MkDivider(indent: 52),
                      _ActionRow(icon: Icons.folder_outlined, label: lang.t('profile.predossiers'), onTap: () => context.push('/predossiers')),
                      const MkDivider(indent: 52),
                      _ActionRow(icon: Icons.calendar_today_outlined, label: lang.t('profile.bookings'), onTap: () => context.push('/booking')),
                    ],
                  ),
                ),
              ),
            ),

            const SliverToBoxAdapter(child: SizedBox(height: 120)),
          ],
        ),
      ),
    );
  }

  void _showLogoutDialog(BuildContext context, AuthProvider auth, LanguageProvider lang) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(lang.t('profile.logoutConfirmTitle')),
        content: Text(lang.t('profile.logoutConfirmMessage')),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: Text(lang.t('common.cancel'))),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: MikandaColors.error),
            onPressed: () {
              Navigator.pop(ctx);
              auth.logout();
              context.go('/');
            },
            child: Text(lang.t('profile.logout')),
          ),
        ],
      ),
    );
  }

  void _showLanguagePicker(BuildContext context, LanguageProvider lang) {
    showMkBottomSheet(context, builder: (ctx) {
      return SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 4, 20, 12),
              child: Text(lang.t('profile.selectLanguage'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
            ),
            ...LanguageProvider.languages.map((l) {
              final isSelected = l['code'] == lang.currentLanguage;
              return ListTile(
                contentPadding: const EdgeInsets.symmetric(horizontal: 24, vertical: 2),
                leading: Text(l['flag']!, style: const TextStyle(fontSize: 26)),
                title: Text(l['name']!, style: const TextStyle(fontWeight: FontWeight.w500)),
                subtitle: Text(l['nameEn']!, style: const TextStyle(fontSize: 12)),
                trailing: isSelected ? const Icon(Icons.check_circle_rounded, color: MikandaColors.accent, size: 22) : null,
                selected: isSelected,
                selectedTileColor: MikandaColors.accentSubtle,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadius)),
                onTap: () {
                  MkHaptics.selection();
                  lang.setLanguage(l['code']!);
                  Navigator.pop(ctx);
                },
              );
            }),
            const SizedBox(height: 16),
          ],
        ),
      );
    });
  }
}

// ─── Supporting widgets ─

class _StatPill extends StatelessWidget {
  final String value;
  final String label;
  final Color color;
  const _StatPill({required this.value, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(
          color: color.withValues(alpha: 0.08),
          borderRadius: BorderRadius.circular(kBorderRadius),
        ),
        child: Column(
          children: [
            Text(value, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: color)),
            const SizedBox(height: 2),
            Text(label, style: TextStyle(fontSize: 11, color: MikandaColors.textMuted), textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }
}

class _InfoLine extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  const _InfoLine({required this.icon, required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 10),
      child: Row(
        children: [
          Icon(icon, size: 18, color: MikandaColors.textMuted),
          const SizedBox(width: 12),
          Expanded(child: Text(label, style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary))),
          Flexible(child: Text(value, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w500), textAlign: TextAlign.right)),
        ],
      ),
    );
  }
}

class _ActionRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback onTap;
  const _ActionRow({required this.icon, required this.label, required this.onTap});

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: () {
        MkHaptics.light();
        onTap();
      },
      borderRadius: BorderRadius.circular(kBorderRadius),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 16),
        child: Row(
          children: [
            Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                color: MikandaColors.primary50,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, size: 16, color: MikandaColors.primary),
            ),
            const SizedBox(width: 14),
            Expanded(child: Text(label, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500))),
            const Icon(Icons.chevron_right_rounded, size: 20, color: MikandaColors.textMuted),
          ],
        ),
      ),
    );
  }
}
