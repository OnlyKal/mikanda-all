import 'api_service.dart';
import 'storage_service.dart';

class AuthService {
  final ApiService _api = ApiService();
  final StorageService _storage = StorageService();

  Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await _api.post('/users/token/', data: {
      'email': email,
      'password': password,
    });
    final data = response.data as Map<String, dynamic>;
    await _storage.saveAccessToken(data['access']);
    await _storage.saveRefreshToken(data['refresh']);
    return data;
  }

  Future<Map<String, dynamic>> register({
    required String email,
    required String firstName,
    required String lastName,
    required String phone,
    required int province,
    required int city,
    required String password,
  }) async {
    final response = await _api.post('/users/register/', data: {
      'email': email,
      'first_name': firstName,
      'last_name': lastName,
      'phone': phone,
      'province': province,
      'city': city,
      'password': password,
    });
    final data = response.data as Map<String, dynamic>;
    if (data.containsKey('access')) {
      await _storage.saveAccessToken(data['access']);
      await _storage.saveRefreshToken(data['refresh']);
    }
    return data;
  }

  Future<Map<String, dynamic>> getProfile() async {
    final response = await _api.get('/users/profile/');
    return response.data as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateProfile(Map<String, dynamic> data) async {
    final response = await _api.patch('/users/profile/', data: data);
    return response.data as Map<String, dynamic>;
  }

  Future<void> changePassword(String oldPassword, String newPassword) async {
    await _api.put('/users/change-password/', data: {
      'old_password': oldPassword,
      'new_password': newPassword,
    });
  }

  Future<void> logout() async {
    await _storage.clearTokens();
  }

  Future<bool> isAuthenticated() async {
    final token = await _storage.getAccessToken();
    return token != null;
  }
}
