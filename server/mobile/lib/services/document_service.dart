import 'api_service.dart';

class DocumentService {
  final ApiService _api = ApiService();

  // Templates
  Future<List<dynamic>> getTemplates({String? search, int? demarche, String? type}) async {
    final params = <String, dynamic>{};
    if (search != null && search.isNotEmpty) params['search'] = search;
    if (demarche != null) params['demarche'] = demarche;
    if (type != null && type.isNotEmpty) params['type'] = type;
    final response = await _api.get('/documents/templates/', queryParams: params);
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> getTemplate(int id) async {
    final response = await _api.get('/documents/templates/$id/');
    return response.data as Map<String, dynamic>;
  }

  // Generated documents
  Future<List<dynamic>> getGeneratedDocuments() async {
    final response = await _api.get('/documents/generated/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> createGeneratedDocument(Map<String, dynamic> data) async {
    final response = await _api.post('/documents/generated/', data: data);
    return response.data as Map<String, dynamic>;
  }

  Future<void> deleteGeneratedDocument(int id) async {
    await _api.delete('/documents/generated/$id/');
  }

  // Checklists
  Future<List<dynamic>> getChecklists() async {
    final response = await _api.get('/documents/checklists/');
    return response.data as List<dynamic>;
  }

  Future<Map<String, dynamic>> createChecklist(int demarcheId) async {
    final response = await _api.post('/documents/checklists/', data: {'demarche': demarcheId});
    return response.data as Map<String, dynamic>;
  }

  Future<void> checkItem(int checklistId, int itemId) async {
    await _api.post('/documents/checklists/$checklistId/check_item/', data: {'item_id': itemId});
  }

  Future<Map<String, dynamic>> addItem(int checklistId, String name) async {
    final response = await _api.post('/documents/checklists/$checklistId/add_item/', data: {'name': name});
    return response.data as Map<String, dynamic>;
  }

  Future<void> removeItem(int checklistId, int itemId) async {
    await _api.post('/documents/checklists/$checklistId/remove_item/', data: {'item_id': itemId});
  }

  Future<void> deleteChecklist(int id) async {
    await _api.delete('/documents/checklists/$id/');
  }
}
