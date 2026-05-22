import 'api_service.dart';

class DirectoryService {
  final ApiService _api = ApiService();

  Future<List<dynamic>> getCategories() async {
    final response = await _api.get('/directory/categories/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> getBusinesses({String? category, int? categoryId, String? search, bool? featured}) async {
    final params = <String, dynamic>{};
    if (category != null) params['category'] = category;
    if (categoryId != null) params['category'] = categoryId;
    if (search != null && search.isNotEmpty) params['search'] = search;
    if (featured == true) params['featured'] = 'true';
    final response = await _api.get('/directory/businesses/', queryParams: params);
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getBusiness(String slug) async {
    final response = await _api.get('/directory/businesses/$slug/');
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getBusinessBySlug(String slug) => getBusiness(slug);

  Future<List<dynamic>> getMyBusinesses() async {
    final response = await _api.get('/directory/businesses/my_businesses/');
    return response.data as List<dynamic>;
  }

  Future<List<dynamic>> getPosts({String? business, int? businessId}) async {
    final params = <String, dynamic>{};
    if (business != null) params['business'] = business;
    if (businessId != null) params['business'] = businessId;
    final response = await _api.get('/directory/posts/', queryParams: params);
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> createPost(int businessId, {required String content}) async {
    final response = await _api.post('/directory/posts/', data: {
      'business': businessId,
      'content': content,
    });
    return response.data as Map<String, dynamic>;
  }

  Future<void> recordPostView(int postId) async {
    await _api.post('/directory/posts/$postId/record_view/');
  }
}
