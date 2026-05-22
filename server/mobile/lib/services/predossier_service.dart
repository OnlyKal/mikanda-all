import 'package:dio/dio.dart';
import 'api_service.dart';

class PredossierService {
  final ApiService _api = ApiService();

  Future<Map<String, dynamic>> getPredossiers({String? status}) async {
    final params = <String, dynamic>{};
    if (status != null && status.isNotEmpty) params['status'] = status;
    final response = await _api.get('/predossiers/predossiers/', queryParams: params);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getPredossier(int id) async {
    final response = await _api.get('/predossiers/predossiers/$id/');
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> createPredossier(Map<String, dynamic> data) async {
    final response = await _api.post('/predossiers/predossiers/', data: data);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updatePredossier(int id, Map<String, dynamic> data) async {
    final response = await _api.patch('/predossiers/predossiers/$id/', data: data);
    return response.data as Map<String, dynamic>;
  }

  Future<void> deletePredossier(int id) async {
    await _api.delete('/predossiers/predossiers/$id/');
  }

  Future<void> addNote(int id, {required String type, required String content}) async {
    await _api.post('/predossiers/predossiers/$id/add_note/', data: {
      'type': type,
      'content': content,
    });
  }

  Future<List<dynamic>> getTimeline(int id) async {
    final response = await _api.get('/predossiers/predossiers/$id/timeline/');
    return response.data as List<dynamic>;
  }

  Future<void> submitPredossier(int id) async {
    await _api.post('/predossiers/predossiers/$id/submit/');
  }

  Future<void> addDocument(int id, String title, String filePath) async {
    final formData = FormData.fromMap({
      'title': title,
      'file': await MultipartFile.fromFile(filePath),
    });
    await _api.upload('/predossiers/predossiers/$id/add_document/', formData);
  }

  Future<void> simulatePayment(int id, String phoneNumber) async {
    await _api.post('/predossiers/predossiers/$id/simulate_payment/', data: {
      'phone_number': phoneNumber,
    });
  }

  Future<Map<String, dynamic>> getStats() async {
    final response = await _api.get('/predossiers/predossiers/stats/');
    return response.data as Map<String, dynamic>;
  }

  // Accompaniment requests
  Future<Map<String, dynamic>> createAccompanimentRequest(int predossierId, {String? message}) async {
    final data = <String, dynamic>{'predossier': predossierId};
    if (message != null) data['message'] = message;
    final response = await _api.post('/predossiers/accompaniment-requests/', data: data);
    return response.data as Map<String, dynamic>;
  }

  Future<List<dynamic>> getAccompanimentRequests() async {
    final response = await _api.get('/predossiers/accompaniment-requests/');
    return response.data as List<dynamic>;
  }

  // Appointments
  Future<List<dynamic>> getAppointments() async {
    final response = await _api.get('/predossiers/appointments/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getUpcomingAppointments() async {
    final response = await _api.get('/predossiers/appointments/upcoming/');
    return response.data as List<dynamic>;
  }
}
