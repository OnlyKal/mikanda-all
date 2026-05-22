import 'api_service.dart';

class SettingsService {
  final ApiService _api = ApiService();

  Future<List<dynamic>> getProvinces() async {
    final response = await _api.get('/settings/provinces/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getCities({int? province}) async {
    if (province != null) {
      final response = await _api.get('/settings/provinces/$province/cities/');
      return response.data as List<dynamic>;
    }
    final response = await _api.get('/settings/cities/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> getAppSettings() async {
    final response = await _api.get('/settings/app/');
    return response.data as Map<String, dynamic>;
  }

  Future<List<dynamic>> getTestimonials() async {
    final response = await _api.get('/settings/testimonials/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getMinistries() async {
    final response = await _api.get('/settings/ministries/');
    return response.data as List<dynamic>;
  }

  // Bookings
  Future<List<dynamic>> getBookings() async {
    final response = await _api.get('/settings/bookings/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> createBooking(Map<String, dynamic> data) async {
    final response = await _api.post('/settings/bookings/', data: data);
    return response.data as Map<String, dynamic>;
  }

  Future<void> cancelBooking(int id) async {
    await _api.post('/settings/bookings/$id/cancel/');
  }

  Future<List<dynamic>> getPartners() async {
    final response = await _api.get('/settings/partners/');
    return response.data as List<dynamic>;
  }

  // Chatbot
  Future<List<dynamic>> getChatbotTopics() async {
    final response = await _api.get('/settings/chatbot/topics/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> searchChatbot(String query) async {
    final response = await _api.get('/settings/search-chatbot/', queryParams: {'q': query});
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> chatWithAI(String message) async {
    final response = await _api.postExternal(
      'https://llm.mikanda.app/api/v1/workspace/mikanda-space/chat',
      data: {'message': message, 'mode': 'chat'},
    );
    return response.data as Map<String, dynamic>;
  }
}
