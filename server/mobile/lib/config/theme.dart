import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';

// ─── DESIGN TOKENS ────────────────────────────────────────────────────────────

/// 7 px everywhere – the Mikanda signature radius
const double kBorderRadius = 7.0;
const double kBorderRadiusLg = 12.0;
const double kBorderRadiusXl = 16.0;

/// Minimum touch-target size (Material 3 guideline)
const double kTouchTarget = 48.0;

/// Transition curves matching the webapp
const Curve kEaseOut = Curves.easeOutCubic;
const Curve kEaseInOut = Curves.easeInOutCubic;
const Curve kEaseSpring = Curves.elasticOut;

/// Transition durations
const Duration kFast = Duration(milliseconds: 180);
const Duration kStandard = Duration(milliseconds: 280);
const Duration kSlow = Duration(milliseconds: 400);

// ─── COLORS ───────────────────────────────────────────────────────────────────

class MikandaColors {
  MikandaColors._();

  // Brand Primary (Steel Blue)
  static const Color primary = Color(0xFF374F71);
  static const Color primaryHover = Color(0xFF2C4060);
  static const Color primaryDark = Color(0xFF492B27);
  static const Color primaryLight = Color(0xFF4A6A96);
  static const Color primaryLighter = Color(0xFF6B8BB8);
  static const Color primary50 = Color(0xFFF0F4F8);
  static const Color primary100 = Color(0xFFDCE5F0);
  static const Color primary200 = Color(0xFFB8CADE);
  static const Color primary300 = Color(0xFF8FABC8);

  // Warm Accent (Terracotta)
  static const Color accent = Color(0xFFA05E4B);
  static const Color accentLight = Color(0xFFC4816E);
  static const Color accentDark = Color(0xFF7D4839);
  static const Color accentSubtle = Color(0xFFF8F0ED);

  // Status
  static const Color success = Color(0xFF2D8659);
  static const Color successDark = Color(0xFF1E6B45);
  static const Color successLight = Color(0xFFE6F4ED);
  static const Color error = Color(0xFFC0392B);
  static const Color errorDark = Color(0xFFA93226);
  static const Color errorLight = Color(0xFFFCE8E6);
  static const Color warning = Color(0xFFC17D10);
  static const Color warningDark = Color(0xFF9A6400);
  static const Color warningLight = Color(0xFFFDF3E0);
  static const Color info = Color(0xFF374F71);
  static const Color infoLight = Color(0xFFE8EEF6);

  // Surfaces
  static const Color bgLight = Color(0xFFFFFFFF);
  static const Color bgSection = Color(0xFFFAFAFA);
  static const Color bgSubtle = Color(0xFFF5F5F7);
  static const Color bgCard = Color(0xFFFFFFFF);
  static const Color bgHero = Color(0xFF492B27);

  // Text
  static const Color text = Color(0xFF374F71);
  static const Color textPrimary = Color(0xFF374F71);
  static const Color textSecondary = Color(0xFF5A7399);
  static const Color textMuted = Color(0xFF8DA2BE);
  static const Color textInverse = Color(0xFFFFFFFF);

  // Borders
  static const Color border = Color(0xFFE0D8D0);
  static const Color borderLight = Color(0xFFF0ECE8);
  static const Color borderFocus = Color(0xFFA05E4B);

  // Badges
  static const Color badge = Color(0xFFF5F0ED);
  static const Color badgeText = Color(0xFF492B27);

  // Glass
  static Color glassWhite = Colors.white.withValues(alpha: 0.82);
  static Color glassOverlay = Colors.black.withValues(alpha: 0.04);
}

// ─── SHADOWS ──────────────────────────────────────────────────────────────────

class MikandaShadows {
  MikandaShadows._();

  static const _base = Color(0xFF492B27);

  static BoxShadow get xs => BoxShadow(
    color: _base.withValues(alpha: 0.04),
    blurRadius: 2,
    offset: const Offset(0, 1),
  );

  static BoxShadow get sm => BoxShadow(
    color: _base.withValues(alpha: 0.06),
    blurRadius: 6,
    offset: const Offset(0, 2),
  );

  static BoxShadow get md => BoxShadow(
    color: _base.withValues(alpha: 0.08),
    blurRadius: 16,
    offset: const Offset(0, 4),
  );

  static BoxShadow get lg => BoxShadow(
    color: _base.withValues(alpha: 0.08),
    blurRadius: 28,
    offset: const Offset(0, 8),
  );

  static BoxShadow get xl => BoxShadow(
    color: _base.withValues(alpha: 0.10),
    blurRadius: 48,
    offset: const Offset(0, 16),
  );

  static BoxShadow get card => BoxShadow(
    color: _base.withValues(alpha: 0.05),
    blurRadius: 10,
    offset: const Offset(0, 2),
  );

  static BoxShadow get cardHover => BoxShadow(
    color: _base.withValues(alpha: 0.10),
    blurRadius: 24,
    offset: const Offset(0, 8),
  );

  static BoxShadow get accentSm => BoxShadow(
    color: MikandaColors.accent.withValues(alpha: 0.18),
    blurRadius: 14,
    offset: const Offset(0, 4),
  );

  static BoxShadow get navBar => BoxShadow(
    color: _base.withValues(alpha: 0.06),
    blurRadius: 16,
    offset: const Offset(0, -4),
  );
}

// ─── SPACING ──────────────────────────────────────────────────────────────────

class MikandaSpacing {
  MikandaSpacing._();
  static const double s1 = 4;
  static const double s2 = 8;
  static const double s3 = 12;
  static const double s4 = 16;
  static const double s5 = 20;
  static const double s6 = 24;
  static const double s8 = 32;
  static const double s10 = 40;
  static const double s12 = 48;
  static const double s16 = 64;
  static const double s20 = 80;
}

// ─── HAPTICS ──────────────────────────────────────────────────────────────────

class MkHaptics {
  MkHaptics._();
  static void light() => HapticFeedback.lightImpact();
  static void medium() => HapticFeedback.mediumImpact();
  static void selection() => HapticFeedback.selectionClick();
  static void success() => HapticFeedback.heavyImpact();
}

// ─── THEME ────────────────────────────────────────────────────────────────────

ThemeData buildMikandaTheme() {
  final textTheme = GoogleFonts.interTextTheme().copyWith(
    displayLarge: GoogleFonts.inter(
      fontSize: 40, fontWeight: FontWeight.w800,
      color: MikandaColors.text, height: 1.15, letterSpacing: -0.5,
    ),
    displayMedium: GoogleFonts.inter(
      fontSize: 32, fontWeight: FontWeight.w700,
      color: MikandaColors.text, height: 1.2, letterSpacing: -0.4,
    ),
    displaySmall: GoogleFonts.inter(
      fontSize: 24, fontWeight: FontWeight.w700,
      color: MikandaColors.text, height: 1.25, letterSpacing: -0.3,
    ),
    headlineLarge: GoogleFonts.inter(
      fontSize: 20, fontWeight: FontWeight.w700,
      color: MikandaColors.text, height: 1.3,
    ),
    headlineMedium: GoogleFonts.inter(
      fontSize: 17, fontWeight: FontWeight.w600,
      color: MikandaColors.text, height: 1.35,
    ),
    headlineSmall: GoogleFonts.inter(
      fontSize: 15, fontWeight: FontWeight.w600,
      color: MikandaColors.text, height: 1.4,
    ),
    titleLarge: GoogleFonts.inter(
      fontSize: 17, fontWeight: FontWeight.w600,
      color: MikandaColors.text,
    ),
    titleMedium: GoogleFonts.inter(
      fontSize: 15, fontWeight: FontWeight.w500,
      color: MikandaColors.text,
    ),
    titleSmall: GoogleFonts.inter(
      fontSize: 13, fontWeight: FontWeight.w500,
      color: MikandaColors.textSecondary,
    ),
    bodyLarge: GoogleFonts.inter(
      fontSize: 15, fontWeight: FontWeight.w400,
      color: MikandaColors.text, height: 1.65,
    ),
    bodyMedium: GoogleFonts.inter(
      fontSize: 13.5, fontWeight: FontWeight.w400,
      color: MikandaColors.text, height: 1.6,
    ),
    bodySmall: GoogleFonts.inter(
      fontSize: 12, fontWeight: FontWeight.w400,
      color: MikandaColors.textSecondary, height: 1.5,
    ),
    labelLarge: GoogleFonts.inter(
      fontSize: 14, fontWeight: FontWeight.w600,
      color: MikandaColors.text,
    ),
    labelMedium: GoogleFonts.inter(
      fontSize: 12, fontWeight: FontWeight.w500,
      color: MikandaColors.textSecondary,
    ),
    labelSmall: GoogleFonts.inter(
      fontSize: 11, fontWeight: FontWeight.w500,
      color: MikandaColors.textMuted, letterSpacing: 0.4,
    ),
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    scaffoldBackgroundColor: MikandaColors.bgLight,
    textTheme: textTheme,
    colorScheme: const ColorScheme.light(
      primary: MikandaColors.accent,
      onPrimary: Colors.white,
      secondary: MikandaColors.primary,
      onSecondary: Colors.white,
      surface: MikandaColors.bgCard,
      onSurface: MikandaColors.text,
      error: MikandaColors.error,
      onError: Colors.white,
      outline: MikandaColors.border,
      surfaceContainerHighest: MikandaColors.bgSubtle,
    ),
    splashFactory: InkSparkle.splashFactory,
    appBarTheme: AppBarTheme(
      backgroundColor: Colors.transparent,
      foregroundColor: MikandaColors.text,
      elevation: 0,
      scrolledUnderElevation: 0,
      centerTitle: true,
      systemOverlayStyle: SystemUiOverlayStyle.dark,
      titleTextStyle: GoogleFonts.inter(
        fontSize: 17, fontWeight: FontWeight.w600,
        color: MikandaColors.text,
      ),
    ),
    cardTheme: CardThemeData(
      color: MikandaColors.bgCard,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
        side: const BorderSide(color: MikandaColors.borderLight, width: 0.5),
      ),
      margin: EdgeInsets.zero,
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: ElevatedButton.styleFrom(
        backgroundColor: MikandaColors.accent,
        foregroundColor: Colors.white,
        elevation: 0,
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
        minimumSize: const Size(0, kTouchTarget),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(kBorderRadius),
        ),
        textStyle: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: MikandaColors.accent,
        side: const BorderSide(color: MikandaColors.accent, width: 1.5),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 14),
        minimumSize: const Size(0, kTouchTarget),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(kBorderRadius),
        ),
        textStyle: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w600),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: MikandaColors.accent,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        minimumSize: const Size(0, kTouchTarget),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(kBorderRadius),
        ),
        textStyle: GoogleFonts.inter(fontSize: 14, fontWeight: FontWeight.w500),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: MikandaColors.bgSubtle,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
        borderSide: BorderSide.none,
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
        borderSide: const BorderSide(color: MikandaColors.borderLight, width: 0.5),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
        borderSide: const BorderSide(color: MikandaColors.borderFocus, width: 1.5),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
        borderSide: const BorderSide(color: MikandaColors.error, width: 1),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
        borderSide: const BorderSide(color: MikandaColors.error, width: 1.5),
      ),
      hintStyle: GoogleFonts.inter(fontSize: 14, color: MikandaColors.textMuted),
      labelStyle: GoogleFonts.inter(fontSize: 14, color: MikandaColors.textSecondary),
      floatingLabelStyle: GoogleFonts.inter(
        fontSize: 13, fontWeight: FontWeight.w500,
        color: MikandaColors.accent,
      ),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: MikandaColors.badge,
      labelStyle: GoogleFonts.inter(
        fontSize: 11, fontWeight: FontWeight.w600,
        color: MikandaColors.badgeText,
      ),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(kBorderRadius),
      ),
      side: BorderSide.none,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
    ),
    tabBarTheme: TabBarThemeData(
      labelColor: MikandaColors.accent,
      unselectedLabelColor: MikandaColors.textMuted,
      labelStyle: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w600),
      unselectedLabelStyle: GoogleFonts.inter(fontSize: 13, fontWeight: FontWeight.w400),
      indicator: const UnderlineTabIndicator(
        borderSide: BorderSide(color: MikandaColors.accent, width: 2.5),
        insets: EdgeInsets.symmetric(horizontal: 16),
      ),
      dividerColor: Colors.transparent,
      overlayColor: WidgetStateProperty.all(MikandaColors.accent.withValues(alpha: 0.06)),
    ),
    bottomNavigationBarTheme: const BottomNavigationBarThemeData(
      backgroundColor: Colors.white,
      selectedItemColor: MikandaColors.accent,
      unselectedItemColor: MikandaColors.textMuted,
      type: BottomNavigationBarType.fixed,
      elevation: 0,
    ),
    dividerTheme: const DividerThemeData(
      color: MikandaColors.borderLight,
      thickness: 0.5,
      space: 0,
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: MikandaColors.primary,
      contentTextStyle: GoogleFonts.inter(fontSize: 14, color: Colors.white),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(kBorderRadiusLg),
      ),
      behavior: SnackBarBehavior.floating,
      elevation: 0,
      insetPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(kBorderRadiusXl),
      ),
      elevation: 0,
      titleTextStyle: GoogleFonts.inter(
        fontSize: 18, fontWeight: FontWeight.w600,
        color: MikandaColors.text,
      ),
    ),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: Colors.white,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      elevation: 0,
      dragHandleSize: Size(36, 4),
      showDragHandle: true,
      dragHandleColor: MikandaColors.borderLight,
    ),
    floatingActionButtonTheme: FloatingActionButtonThemeData(
      backgroundColor: MikandaColors.accent,
      foregroundColor: Colors.white,
      elevation: 0,
      focusElevation: 0,
      hoverElevation: 0,
      highlightElevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(kBorderRadiusLg),
      ),
    ),
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.iOS: CupertinoPageTransitionsBuilder(),
        TargetPlatform.android: FadeUpwardsPageTransitionsBuilder(),
      },
    ),
    progressIndicatorTheme: const ProgressIndicatorThemeData(
      color: MikandaColors.accent,
      circularTrackColor: MikandaColors.borderLight,
      linearTrackColor: MikandaColors.borderLight,
    ),
  );
}
