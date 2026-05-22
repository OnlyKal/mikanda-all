import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../../config/theme.dart';
import '../../providers/notification_provider.dart';
import '../../providers/language_provider.dart';
import '../../widgets/common/mk_widgets.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> with SingleTickerProviderStateMixin {
  late TabController _tabCtrl;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 3, vsync: this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<NotificationProvider>().loadNotifications();
    });
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();
    final notifProv = context.watch<NotificationProvider>();
    final all = notifProv.notifications;
    final unread = all.where((n) => n['is_read'] != true).toList();
    final read = all.where((n) => n['is_read'] == true).toList();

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
            title: Text(lang.t('notifications.title')),
            actions: [
              if (unread.isNotEmpty)
                TextButton(
                  onPressed: () { MkHaptics.light(); notifProv.markAllRead(); },
                  child: Text(lang.t('notifications.markAllRead'), style: const TextStyle(fontSize: 13)),
                ),
            ],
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
                Tab(text: '${lang.t('common.all')} (${all.length})'),
                Tab(text: '${lang.t('notifications.unread')} (${unread.length})'),
                Tab(text: '${lang.t('notifications.read')} (${read.length})'),
              ],
            ),
          ),
        ],
        body: notifProv.isLoading
            ? const MkLoader()
            : TabBarView(
                controller: _tabCtrl,
                children: [
                  _NotificationList(notifications: all),
                  _NotificationList(notifications: unread),
                  _NotificationList(notifications: read),
                ],
              ),
      ),
    );
  }
}

class _NotificationList extends StatelessWidget {
  final List<dynamic> notifications;
  const _NotificationList({required this.notifications});

  @override
  Widget build(BuildContext context) {
    if (notifications.isEmpty) {
      return const MkEmptyState(icon: Icons.notifications_none_rounded, title: 'Aucune notification');
    }
    return RefreshIndicator(
      color: MikandaColors.accent,
      onRefresh: () => context.read<NotificationProvider>().loadNotifications(),
      child: ListView.builder(
        physics: const BouncingScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(20, 12, 20, 100),
        itemCount: notifications.length,
        itemBuilder: (_, i) => _NotificationCard(notification: notifications[i] as Map<String, dynamic>),
      ),
    );
  }
}

class _NotificationCard extends StatelessWidget {
  final Map<String, dynamic> notification;
  const _NotificationCard({required this.notification});

  IconData _typeIcon(String? type) {
    switch (type) {
      case 'success': return Icons.check_circle_outline_rounded;
      case 'warning': return Icons.warning_amber_rounded;
      case 'error': return Icons.error_outline_rounded;
      default: return Icons.info_outline_rounded;
    }
  }

  Color _typeColor(String? type) {
    switch (type) {
      case 'success': return MikandaColors.success;
      case 'warning': return MikandaColors.warning;
      case 'error': return MikandaColors.error;
      default: return MikandaColors.info;
    }
  }

  @override
  Widget build(BuildContext context) {
    final isUnread = notification['is_read'] != true;
    final notifProv = context.read<NotificationProvider>();
    final type = notification['notification_type'] as String?;
    final color = _typeColor(type);

    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Dismissible(
        key: Key(notification['id'].toString()),
        direction: DismissDirection.endToStart,
        background: Container(
          alignment: Alignment.centerRight,
          padding: const EdgeInsets.only(right: 20),
          decoration: BoxDecoration(color: MikandaColors.error, borderRadius: BorderRadius.circular(kBorderRadiusLg)),
          child: const Icon(Icons.delete_outline_rounded, color: Colors.white),
        ),
        onDismissed: (_) => notifProv.deleteNotification(notification['id']),
        child: GestureDetector(
          onTap: () {
            MkHaptics.light();
            if (isUnread) notifProv.markRead(notification['id']);
            if (notification['demarche_id'] != null) {
              context.push('/demarches/${notification['demarche_id']}');
            } else if (notification['predossier_id'] != null) {
              context.push('/predossiers/${notification['predossier_id']}');
            }
          },
          child: AnimatedContainer(
            duration: kFast,
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: isUnread ? color.withValues(alpha: 0.04) : Colors.white,
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
              boxShadow: [MikandaShadows.card],
              border: isUnread ? Border.all(color: color.withValues(alpha: 0.15)) : null,
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: color.withValues(alpha: 0.08),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(_typeIcon(type), size: 18, color: color),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(notification['title'] ?? '', style: TextStyle(fontSize: 14, fontWeight: isUnread ? FontWeight.w600 : FontWeight.w500)),
                      const SizedBox(height: 3),
                      Text(notification['message'] ?? '', style: const TextStyle(fontSize: 13, color: MikandaColors.textSecondary, height: 1.4), maxLines: 2, overflow: TextOverflow.ellipsis),
                      const SizedBox(height: 4),
                      Text(notification['created_at'] ?? '', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                    ],
                  ),
                ),
                if (isUnread) ...[
                  const SizedBox(width: 8),
                  Container(width: 8, height: 8, decoration: BoxDecoration(color: color, shape: BoxShape.circle)),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}
