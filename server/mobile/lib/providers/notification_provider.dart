import 'package:flutter/material.dart';
import '../services/notification_service.dart';

class NotificationProvider extends ChangeNotifier {
  final NotificationService _service = NotificationService();

  List<Map<String, dynamic>> _notifications = [];
  int _unreadCount = 0;
  bool _isLoading = false;

  List<Map<String, dynamic>> get notifications => _notifications;
  int get unreadCount => _unreadCount;
  bool get isLoading => _isLoading;

  Future<void> loadNotifications() async {
    _isLoading = true;
    notifyListeners();
    try {
      final data = await _service.getNotifications();
      _notifications = data.cast<Map<String, dynamic>>();
      _unreadCount = _notifications.where((n) => n['is_read'] != true).length;
    } catch (_) {}
    _isLoading = false;
    notifyListeners();
  }

  Future<void> refreshUnreadCount() async {
    try {
      _unreadCount = await _service.getUnreadCount();
      notifyListeners();
    } catch (_) {}
  }

  Future<void> markRead(int id) async {
    try {
      await _service.markRead(id);
      final idx = _notifications.indexWhere((n) => n['id'] == id);
      if (idx != -1) {
        _notifications[idx]['is_read'] = true;
        _unreadCount = _notifications.where((n) => n['is_read'] != true).length;
        notifyListeners();
      }
    } catch (_) {}
  }

  Future<void> markAllRead() async {
    try {
      await _service.markAllRead();
      for (var n in _notifications) {
        n['is_read'] = true;
      }
      _unreadCount = 0;
      notifyListeners();
    } catch (_) {}
  }

  Future<void> deleteNotification(int id) async {
    try {
      await _service.deleteNotification(id);
      _notifications.removeWhere((n) => n['id'] == id);
      _unreadCount = _notifications.where((n) => n['is_read'] != true).length;
      notifyListeners();
    } catch (_) {}
  }
}
