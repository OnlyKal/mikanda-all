import 'package:dio/dio.dart';
import '../config/constants.dart';
import 'storage_service.dart';

class ApiService {
  static final ApiService _instance = ApiService._internal();
  factory ApiService() => _instance;

  late final Dio _dio;
  final StorageService _storage = StorageService();
  bool _isRefreshing = false;
  final List<Function(String)> _refreshQueue = [];
  String _language = 'fr';

  ApiService._internal() {
    _dio = Dio(BaseOptions(
      baseUrl: ApiConfig.baseUrl,
      connectTimeout: ApiConfig.connectTimeout,
      receiveTimeout: ApiConfig.receiveTimeout,
      headers: {'Content-Type': 'application/json'},
    ));

    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await _storage.getAccessToken();
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        // Inject language param
        options.queryParameters['lang'] = _language;
        handler.next(options);
      },
      onError: (error, handler) async {
        if (error.response?.statusCode == 401) {
          final success = await _refreshToken();
          if (success) {
            final token = await _storage.getAccessToken();
            error.requestOptions.headers['Authorization'] = 'Bearer $token';
            final response = await _dio.fetch(error.requestOptions);
            return handler.resolve(response);
          }
        }
        handler.next(error);
      },
    ));
  }

  void setLanguage(String lang) => _language = lang;

  Future<bool> _refreshToken() async {
    if (_isRefreshing) {
      return Future<bool>((resolve) {
        // Wait in queue is not possible with simple Future, use completer pattern
        return false;
      } as dynamic);
    }
    _isRefreshing = true;
    try {
      final refreshToken = await _storage.getRefreshToken();
      if (refreshToken == null) return false;

      final response = await Dio(BaseOptions(baseUrl: ApiConfig.baseUrl)).post(
        '/users/token/refresh/',
        data: {'refresh': refreshToken},
      );

      final newAccess = response.data['access'] as String;
      await _storage.saveAccessToken(newAccess);
      for (final callback in _refreshQueue) {
        callback(newAccess);
      }
      _refreshQueue.clear();
      return true;
    } catch (e) {
      await _storage.clearTokens();
      _refreshQueue.clear();
      return false;
    } finally {
      _isRefreshing = false;
    }
  }

  // GET
  Future<Response> get(String path, {Map<String, dynamic>? queryParams}) {
    return _dio.get(path, queryParameters: queryParams);
  }

  // POST
  Future<Response> post(String path, {dynamic data, Map<String, dynamic>? queryParams}) {
    return _dio.post(path, data: data, queryParameters: queryParams);
  }

  // PATCH
  Future<Response> patch(String path, {dynamic data}) {
    return _dio.patch(path, data: data);
  }

  // PUT
  Future<Response> put(String path, {dynamic data}) {
    return _dio.put(path, data: data);
  }

  // DELETE
  Future<Response> delete(String path) {
    return _dio.delete(path);
  }

  // Multipart upload
  Future<Response> upload(String path, FormData formData) {
    return _dio.post(path, data: formData);
  }

  // External fetch (for LLM)
  Future<Response> postExternal(String url, {dynamic data, Map<String, String>? headers}) {
    return Dio().post(url, data: data, options: Options(headers: headers));
  }

  Dio get dio => _dio;
}
