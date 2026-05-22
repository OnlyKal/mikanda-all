class ApiConfig {
  ApiConfig._();

  static const String baseUrl = 'https://admin.mikanda.app/api/v1';
  static const String llmUrl = 'https://llm.mikanda.app/api/v1/workspace/mikanda-space/chat';

  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration receiveTimeout = Duration(seconds: 30);

  // Storage keys
  static const String accessTokenKey = 'access_token';
  static const String refreshTokenKey = 'refresh_token';
  static const String languageKey = 'mikanda_language';
  static const String seenBusinessesKey = 'seen_businesses';
}
