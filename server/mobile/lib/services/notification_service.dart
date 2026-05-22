import 'api_service.dart';

class NotificationService {
  final ApiService _api = ApiService();

  Future<List<dynamic>> getNotifications() async {
    final response = await _api.get('/notifications/');
    return response.data as List<dynamic>;
  }

  Future<void> markRead(int id) async {
    await _api.post('/notifications/$id/mark_read/');
  }

  Future<void> markAllRead() async {
    await _api.post('/notifications/mark_all_read/');
  }

  Future<void> deleteNotification(int id) async {
    await _api.delete('/notifications/$id/');
  }

  Future<int> getUnreadCount() async {
    final response = await _api.get('/notifications/unread_count/');
    return (response.data as Map<String, dynamic>)['count'] as int? ?? 0;
  }
}

class HistoryService {
  final ApiService _api = ApiService();

  Future<List<dynamic>> getHistory() async {
    final response = await _api.get('/history/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> createEntry(int demarcheId) async {
    final response = await _api.post('/history/', data: {'demarche': demarcheId});
    return response.data as Map<String, dynamic>;
  }

  Future<void> completeEntry(int id) async {
    await _api.post('/history/$id/complete/');
  }

  Future<void> updateEntry(int id, Map<String, dynamic> data) async {
    await _api.patch('/history/$id/', data: data);
  }

  Future<void> deleteEntry(int id) async {
    await _api.delete('/history/$id/');
  }

  Future<List<dynamic>> getRecent() async {
    final response = await _api.get('/history/recent/');
    return response.data as List<dynamic>;
  }
}
