import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../widgets/common/mk_widgets.dart';

class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(kToolbarHeight),
        child: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: AppBar(
              backgroundColor: Colors.white.withValues(alpha: 0.88),
              title: Text(lang.t('about.title')),
            ),
          ),
        ),
      ),
      body: ListView(
        physics: const BouncingScrollPhysics(),
        padding: EdgeInsets.fromLTRB(
          20,
          MediaQuery.of(context).padding.top + kToolbarHeight + 16,
          20,
          100,
        ),
        children: [
          const SizedBox(height: 16),

          // Logo + app info
          Center(
            child: Column(
              children: [
                Container(
                  width: 88,
                  height: 88,
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      colors: [
                        MikandaColors.primary,
                        MikandaColors.primary.withValues(alpha: 0.85),
                      ],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(24),
                    boxShadow: [MikandaShadows.lg],
                  ),
                  child: const Center(
                    child: Text(
                      'M',
                      style: TextStyle(
                        fontSize: 40,
                        fontWeight: FontWeight.w800,
                        color: Colors.white,
                      ),
                    ),
                  ),
                ),
                const SizedBox(height: 16),
                const Text(
                  'Mikanda',
                  style: TextStyle(
                    fontSize: 24,
                    fontWeight: FontWeight.w700,
                    color: MikandaColors.primary,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  lang.t('about.subtitle'),
                  style: const TextStyle(
                    fontSize: 14,
                    color: MikandaColors.textSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 5,
                  ),
                  decoration: BoxDecoration(
                    color: MikandaColors.accent.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: const Text(
                    'Version 1.0.0',
                    style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w500,
                      color: MikandaColors.accent,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 28),

          // Description card
          MkCard(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 38,
                  height: 38,
                  decoration: BoxDecoration(
                    color: MikandaColors.info.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Icon(
                    Icons.info_outline_rounded,
                    size: 18,
                    color: MikandaColors.info,
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Text(
                    lang.t('about.description'),
                    style: const TextStyle(
                      fontSize: 14,
                      color: MikandaColors.textSecondary,
                      height: 1.55,
                    ),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // Legal links
          MkSectionHeader(
            title: 'Informations légales',
            subtitle: 'Conditions et politique',
          ),
          const SizedBox(height: 10),
          MkCard(
            padding: const EdgeInsets.symmetric(vertical: 4),
            child: Column(
              children: [
                _AboutLink(
                  icon: Icons.description_outlined,
                  title: lang.t('about.terms'),
                  onTap: () => _showLegalPage(context, 'terms', lang),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16),
                  child: MkDivider(),
                ),
                _AboutLink(
                  icon: Icons.privacy_tip_outlined,
                  title: lang.t('about.privacy'),
                  onTap: () => _showLegalPage(context, 'privacy', lang),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 16),
                  child: MkDivider(),
                ),
                _AboutLink(
                  icon: Icons.gavel_rounded,
                  title: lang.t('about.legal'),
                  onTap: () => _showLegalPage(context, 'legal', lang),
                ),
              ],
            ),
          ),
          const SizedBox(height: 32),

          // Credits
          Center(
            child: Column(
              children: [
                const Text('🇨🇩', style: TextStyle(fontSize: 32)),
                const SizedBox(height: 8),
                Text(
                  lang.t('about.madeIn'),
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w500,
                    color: MikandaColors.textMuted,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _showLegalPage(BuildContext context, String type, LanguageProvider lang) {
    final titles = {
      'terms': lang.t('about.terms'),
      'privacy': lang.t('about.privacy'),
      'legal': lang.t('about.legal'),
    };
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => Scaffold(
          extendBodyBehindAppBar: true,
          appBar: PreferredSize(
            preferredSize: const Size.fromHeight(kToolbarHeight),
            child: ClipRRect(
              child: BackdropFilter(
                filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
                child: AppBar(
                  backgroundColor: Colors.white.withValues(alpha: 0.88),
                  title: Text(titles[type] ?? ''),
                ),
              ),
            ),
          ),
          body: SingleChildScrollView(
            physics: const BouncingScrollPhysics(),
            padding: EdgeInsets.fromLTRB(
              20,
              MediaQuery.of(context).padding.top + kToolbarHeight + 16,
              20,
              40,
            ),
            child: Text(
              lang.t('about.${type}Content'),
              style: const TextStyle(
                fontSize: 14,
                color: MikandaColors.textSecondary,
                height: 1.6,
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _AboutLink extends StatelessWidget {
  final IconData icon;
  final String title;
  final VoidCallback onTap;
  const _AboutLink({
    required this.icon,
    required this.title,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      borderRadius: BorderRadius.circular(kBorderRadiusLg),
      onTap: () {
        MkHaptics.light();
        onTap();
      },
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        child: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: MikandaColors.accent.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: MikandaColors.accent, size: 18),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Text(
                title,
                style: const TextStyle(
                  fontSize: 14,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
            const Icon(
              Icons.chevron_right_rounded,
              size: 20,
              color: MikandaColors.textMuted,
            ),
          ],
        ),
      ),
    );
  }
}
