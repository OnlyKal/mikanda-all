import 'api_service.dart';

class DemarcheService {
  final ApiService _api = ApiService();

  Future<Map<String, dynamic>> getDemarches({
    int page = 1,
    String? search,
    int? category,
    String? city,
    String? difficulty,
  }) async {
    final params = <String, dynamic>{'page': page};
    if (search != null && search.isNotEmpty) params['search'] = search;
    if (category != null) params['category'] = category;
    if (city != null && city.isNotEmpty) params['city'] = city;
    if (difficulty != null && difficulty.isNotEmpty) params['difficulty'] = difficulty;
    final response = await _api.get('/demarches/', queryParams: params);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getDemarcheDetail(int id) async {
    final response = await _api.get('/demarches/$id/');
    return response.data as Map<String, dynamic>;
  }

  Future<List<dynamic>> getCategories() async {
    final response = await _api.get('/categories/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getFeatured() async {
    final response = await _api.get('/demarches/featured/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getPopular() async {
    final response = await _api.get('/demarches/popular/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getSteps(int demarcheId) async {
    final response = await _api.get('/demarches/$demarcheId/steps/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getDocuments(int demarcheId) async {
    final response = await _api.get('/demarches/$demarcheId/documents/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getFaqs(int demarcheId) async {
    final response = await _api.get('/demarches/$demarcheId/faqs/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getSubmissionLocations(int demarcheId) async {
    final response = await _api.get('/demarches/$demarcheId/submission_locations/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getCommonMistakes(int demarcheId) async {
    final response = await _api.get('/demarches/$demarcheId/common_mistakes/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getAssistances(int demarcheId) async {
    final response = await _api.get('/demarches/$demarcheId/assistances/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getLocations() async {
    final response = await _api.get('/locations/');
    return response.data as List<dynamic>;
  }
}
