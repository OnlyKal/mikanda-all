import 'dart:ui';
import 'package:flutter/material.dart';
import '../../config/theme.dart';

// ─── MkCard ───────────────────────────────────────────────────────────────────
/// Signature card with press animation, consistent border & shadow.
class MkCard extends StatefulWidget {
  final Widget child;
  final EdgeInsetsGeometry? padding;
  final VoidCallback? onTap;
  final bool featured;
  final Color? backgroundColor;
  final List<BoxShadow>? boxShadow;

  const MkCard({
    super.key,
    required this.child,
    this.padding,
    this.onTap,
    this.featured = false,
    this.backgroundColor,
    this.boxShadow,
  });

  @override
  State<MkCard> createState() => _MkCardState();
}

class _MkCardState extends State<MkCard> with SingleTickerProviderStateMixin {
  bool _pressed = false;

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: widget.onTap != null
          ? () {
              MkHaptics.light();
              widget.onTap!();
            }
          : null,
      onTapDown: widget.onTap != null ? (_) => setState(() => _pressed = true) : null,
      onTapUp: widget.onTap != null ? (_) => setState(() => _pressed = false) : null,
      onTapCancel: widget.onTap != null ? () => setState(() => _pressed = false) : null,
      child: AnimatedContainer(
        duration: kFast,
        curve: kEaseOut,
        transform: _pressed ? (Matrix4.identity()..scale(0.98, 0.98)) : Matrix4.identity(),
        transformAlignment: Alignment.center,
        padding: widget.padding ?? const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: widget.backgroundColor ?? Colors.white,
          borderRadius: BorderRadius.circular(kBorderRadius),
          border: Border.all(
            color: widget.featured ? MikandaColors.accent.withValues(alpha: 0.3) : MikandaColors.borderLight,
            width: widget.featured ? 1.0 : 0.5,
          ),
          boxShadow: widget.boxShadow ?? [_pressed ? MikandaShadows.xs : MikandaShadows.card],
        ),
        child: widget.featured
            ? Container(
                decoration: const BoxDecoration(
                  border: Border(left: BorderSide(color: MikandaColors.accent, width: 3)),
                ),
                padding: const EdgeInsets.only(left: 12),
                child: widget.child,
              )
            : widget.child,
      ),
    );
  }
}

// ─── MkBadge ──────────────────────────────────────────────────────────────────
/// Compact pill badge for statuses, difficulties, counts.
class MkBadge extends StatelessWidget {
  final String label;
  final Color? backgroundColor;
  final Color? textColor;
  final IconData? icon;

  const MkBadge({
    super.key,
    required this.label,
    this.backgroundColor,
    this.textColor,
    this.icon,
  });

  factory MkBadge.difficulty(String difficulty) {
    switch (difficulty) {
      case 'easy':
        return const MkBadge(label: 'Facile', backgroundColor: Color(0xFFE6F4ED), textColor: Color(0xFF1E6B45), icon: Icons.check_circle_outline);
      case 'complex':
        return const MkBadge(label: 'Complexe', backgroundColor: Color(0xFFFCE8E6), textColor: Color(0xFFC0392B), icon: Icons.warning_amber_rounded);
      default:
        return const MkBadge(label: 'Moyen', backgroundColor: Color(0xFFFDF3E0), textColor: Color(0xFFC17D10), icon: Icons.timelapse_rounded);
    }
  }

  factory MkBadge.status(String status) {
    switch (status) {
      case 'completed':
        return const MkBadge(label: 'Terminé', backgroundColor: Color(0xFFE6F4ED), textColor: Color(0xFF1E6B45), icon: Icons.check_circle_outline);
      case 'in_progress':
        return const MkBadge(label: 'En cours', backgroundColor: Color(0xFFFDF3E0), textColor: Color(0xFFC17D10), icon: Icons.timelapse_rounded);
      case 'consulted':
        return const MkBadge(label: 'Consulté', backgroundColor: Color(0xFFE8EEF6), textColor: MikandaColors.primary, icon: Icons.visibility_outlined);
      case 'abandoned':
        return const MkBadge(label: 'Abandonné', backgroundColor: MikandaColors.bgSubtle, textColor: MikandaColors.textMuted, icon: Icons.cancel_outlined);
      case 'submitted':
        return const MkBadge(label: 'Soumis', backgroundColor: Color(0xFFE8EEF6), textColor: MikandaColors.primary, icon: Icons.send_outlined);
      case 'pending':
        return const MkBadge(label: 'En attente', backgroundColor: Color(0xFFFDF3E0), textColor: Color(0xFFC17D10), icon: Icons.schedule_outlined);
      default:
        return MkBadge(label: status, backgroundColor: MikandaColors.badge, textColor: MikandaColors.badgeText);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: backgroundColor ?? MikandaColors.badge,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, size: 12, color: textColor ?? MikandaColors.badgeText),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: textColor ?? MikandaColors.badgeText,
              letterSpacing: 0.2,
            ),
          ),
        ],
      ),
    );
  }
}

// ─── MkLoader ─────────────────────────────────────────────────────────────────
/// Centered loading spinner with optional message.
class MkLoader extends StatelessWidget {
  final double size;
  final String? message;
  const MkLoader({super.key, this.size = 28, this.message});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          SizedBox(
            width: size,
            height: size,
            child: const CircularProgressIndicator(strokeWidth: 2.5),
          ),
          if (message != null) ...[
            const SizedBox(height: 16),
            Text(
              message!,
              style: Theme.of(context).textTheme.bodySmall,
              textAlign: TextAlign.center,
            ),
          ],
        ],
      ),
    );
  }
}

// ─── MkEmptyState ─────────────────────────────────────────────────────────────
/// Beautiful empty state with subtle icon, text, and optional CTA.
class MkEmptyState extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? description;
  final String? actionLabel;
  final VoidCallback? onAction;

  const MkEmptyState({
    super.key,
    required this.icon,
    required this.title,
    this.description,
    this.actionLabel,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 48),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: MikandaColors.bgSubtle,
                borderRadius: BorderRadius.circular(20),
              ),
              child: Icon(icon, size: 32, color: MikandaColors.textMuted),
            ),
            const SizedBox(height: 20),
            Text(
              title,
              style: Theme.of(context).textTheme.headlineMedium,
              textAlign: TextAlign.center,
            ),
            if (description != null) ...[
              const SizedBox(height: 8),
              Text(
                description!,
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: MikandaColors.textSecondary,
                  height: 1.5,
                ),
                textAlign: TextAlign.center,
              ),
            ],
            if (actionLabel != null && onAction != null) ...[
              const SizedBox(height: 24),
              ElevatedButton(onPressed: onAction, child: Text(actionLabel!)),
            ],
          ],
        ),
      ),
    );
  }
}

// ─── MkSectionHeader ─────────────────────────────────────────────────────────
/// Section separator with title and optional action.
class MkSectionHeader extends StatelessWidget {
  final String title;
  final String? subtitle;
  final String? actionLabel;
  final VoidCallback? onAction;
  final Widget? trailing;

  const MkSectionHeader({
    super.key,
    required this.title,
    this.subtitle,
    this.actionLabel,
    this.onAction,
    this.trailing,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 28, 20, 14),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Text(title, style: Theme.of(context).textTheme.headlineMedium),
              ),
              if (trailing != null)
                trailing!
              else if (actionLabel != null)
                GestureDetector(
                  onTap: () {
                    MkHaptics.light();
                    onAction?.call();
                  },
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Text(
                        actionLabel!,
                        style: TextStyle(
                          fontSize: 13,
                          fontWeight: FontWeight.w500,
                          color: MikandaColors.accent,
                        ),
                      ),
                      const SizedBox(width: 2),
                      const Icon(Icons.chevron_right_rounded, size: 18, color: MikandaColors.accent),
                    ],
                  ),
                ),
            ],
          ),
          if (subtitle != null) ...[
            const SizedBox(height: 4),
            Text(
              subtitle!,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ],
      ),
    );
  }
}

// ─── MkShimmer ────────────────────────────────────────────────────────────────
/// Animated shimmer placeholder for loading skeletons.
class MkShimmer extends StatefulWidget {
  final double width;
  final double height;
  final double radius;

  const MkShimmer({
    super.key,
    this.width = double.infinity,
    required this.height,
    this.radius = 7,
  });

  @override
  State<MkShimmer> createState() => _MkShimmerState();
}

class _MkShimmerState extends State<MkShimmer> with SingleTickerProviderStateMixin {
  late final AnimationController _ctrl;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _ctrl,
      builder: (context, child) {
        return Container(
          width: widget.width,
          height: widget.height,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(widget.radius),
            gradient: LinearGradient(
              begin: Alignment(-1.0 + 2.0 * _ctrl.value, 0),
              end: Alignment(-1.0 + 2.0 * _ctrl.value + 1.0, 0),
              colors: const [
                MikandaColors.bgSubtle,
                MikandaColors.borderLight,
                MikandaColors.bgSubtle,
              ],
            ),
          ),
        );
      },
    );
  }
}

// ─── MkShimmerCard ────────────────────────────────────────────────────────────
/// Pre-built card-shaped shimmer placeholder.
class MkShimmerCard extends StatelessWidget {
  final double height;
  const MkShimmerCard({super.key, this.height = 120});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(kBorderRadius),
        border: Border.all(color: MikandaColors.borderLight, width: 0.5),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          MkShimmer(height: 12, width: 120, radius: 4),
          const SizedBox(height: 12),
          MkShimmer(height: 10, width: double.infinity, radius: 4),
          const SizedBox(height: 8),
          MkShimmer(height: 10, width: 180, radius: 4),
          const Spacer(),
          Row(
            children: [
              MkShimmer(height: 24, width: 60, radius: 12),
              const Spacer(),
              MkShimmer(height: 20, width: 40, radius: 4),
            ],
          ),
        ],
      ),
    );
  }
}

// ─── MkIconButton ─────────────────────────────────────────────────────────────
/// Touch-optimized icon button with 48dp target and optional badge.
class MkIconButton extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final int? badge;
  final Color? color;

  MkIconButton({
    super.key,
    required this.icon,
    VoidCallback? onTap,
    VoidCallback? onPressed,
    this.badge,
    this.color,
  }) : onTap = onTap ?? onPressed ?? (() {});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {
        MkHaptics.light();
        onTap();
      },
      behavior: HitTestBehavior.opaque,
      child: SizedBox(
        width: kTouchTarget,
        height: kTouchTarget,
        child: Stack(
          alignment: Alignment.center,
          children: [
            Icon(icon, size: 22, color: color ?? MikandaColors.text),
            if (badge != null && badge! > 0)
              Positioned(
                right: 8,
                top: 8,
                child: Container(
                  padding: const EdgeInsets.symmetric(horizontal: 4.5, vertical: 1.5),
                  decoration: BoxDecoration(
                    color: MikandaColors.error,
                    borderRadius: BorderRadius.circular(10),
                  ),
                  constraints: const BoxConstraints(minWidth: 16, minHeight: 16),
                  child: Text(
                    badge! > 99 ? '99+' : '$badge',
                    style: const TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w700),
                    textAlign: TextAlign.center,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

// ─── MkGlassBar ──────────────────────────────────────────────────────────────
/// Frosted glass app bar background.
class MkGlassBar extends StatelessWidget implements PreferredSizeWidget {
  final Widget child;
  final double height;

  const MkGlassBar({super.key, required this.child, this.height = kToolbarHeight});

  @override
  Size get preferredSize => Size.fromHeight(height);

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
        child: Container(
          color: MikandaColors.glassWhite,
          child: child,
        ),
      ),
    );
  }
}

// ─── MkDivider ────────────────────────────────────────────────────────────────
class MkDivider extends StatelessWidget {
  final double indent;
  const MkDivider({super.key, this.indent = 20});

  @override
  Widget build(BuildContext context) {
    return Divider(indent: indent, endIndent: indent, color: MikandaColors.borderLight, height: 0.5);
  }
}

// ─── MkSearchField ────────────────────────────────────────────────────────────
/// Pre-styled search field with cancel.
class MkSearchField extends StatelessWidget {
  final TextEditingController controller;
  final String hint;
  final ValueChanged<String>? onChanged;
  final VoidCallback? onClear;

  const MkSearchField({
    super.key,
    required this.controller,
    this.hint = 'Rechercher...',
    this.onChanged,
    this.onClear,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 20),
      decoration: BoxDecoration(
        color: MikandaColors.bgSubtle,
        borderRadius: BorderRadius.circular(kBorderRadius),
        border: Border.all(color: MikandaColors.borderLight, width: 0.5),
      ),
      child: TextField(
        controller: controller,
        onChanged: onChanged,
        decoration: InputDecoration(
          hintText: hint,
          prefixIcon: const Icon(Icons.search_rounded, size: 20, color: MikandaColors.textMuted),
          suffixIcon: controller.text.isNotEmpty
              ? GestureDetector(
                  onTap: () {
                    controller.clear();
                    onClear?.call();
                  },
                  child: const Icon(Icons.close_rounded, size: 18, color: MikandaColors.textMuted),
                )
              : null,
          border: InputBorder.none,
          enabledBorder: InputBorder.none,
          focusedBorder: InputBorder.none,
          contentPadding: const EdgeInsets.symmetric(vertical: 14),
        ),
      ),
    );
  }
}

// ─── showMkToast ──────────────────────────────────────────────────────────────
/// Shows a themed toast notification.
void showMkToast(BuildContext context, String message, {bool isError = false, bool isSuccess = false}) {
  ScaffoldMessenger.of(context).clearSnackBars();
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Row(
        children: [
          Icon(
            isError ? Icons.error_outline_rounded : isSuccess ? Icons.check_circle_outline_rounded : Icons.info_outline_rounded,
            color: Colors.white, size: 20,
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
      backgroundColor: isError ? MikandaColors.error : isSuccess ? MikandaColors.success : MikandaColors.primary,
      behavior: SnackBarBehavior.floating,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(kBorderRadiusLg)),
      margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
      duration: const Duration(seconds: 3),
      elevation: 0,
    ),
  );
}

// ─── showMkBottomSheet ────────────────────────────────────────────────────────
/// Opens a themed modal bottom sheet.
/// Can be called with a [builder] or with [title] + [child] for convenience.
Future<T?> showMkBottomSheet<T>(
  BuildContext context, {
  Widget Function(BuildContext)? builder,
  String? title,
  Widget? child,
}) {
  MkHaptics.light();
  final effectiveBuilder = builder ??
      (ctx) => SafeArea(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Drag handle
                  Center(
                    child: Container(
                      width: 36,
                      height: 4,
                      margin: const EdgeInsets.only(bottom: 16),
                      decoration: BoxDecoration(
                        color: MikandaColors.border,
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                  ),
                  if (title != null) ...[
                    Text(
                      title,
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],
                  if (child != null) child,
                ],
              ),
            ),
          );

  return showModalBottomSheet<T>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
    ),
    builder: effectiveBuilder,
  );
}
