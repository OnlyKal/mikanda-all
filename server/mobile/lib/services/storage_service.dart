import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config/constants.dart';

class StorageService {
  static final StorageService _instance = StorageService._internal();
  factory StorageService() => _instance;
  StorageService._internal();

  late SharedPreferences _prefs;

  final _secure = const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  Future<void> init() async {
    _prefs = await SharedPreferences.getInstance();
  }

  // Tokens
  Future<void> saveAccessToken(String token) =>
      _secure.write(key: ApiConfig.accessTokenKey, value: token);

  Future<void> saveRefreshToken(String token) =>
      _secure.write(key: ApiConfig.refreshTokenKey, value: token);

  Future<String?> getAccessToken() =>
      _secure.read(key: ApiConfig.accessTokenKey);

  Future<String?> getRefreshToken() =>
      _secure.read(key: ApiConfig.refreshTokenKey);

  Future<void> clearTokens() async {
    await _secure.delete(key: ApiConfig.accessTokenKey);
    await _secure.delete(key: ApiConfig.refreshTokenKey);
  }

  // Language
  Future<void> saveLanguage(String lang) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(ApiConfig.languageKey, lang);
  }

  Future<String> getLanguage() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(ApiConfig.languageKey) ?? 'fr';
  }

  // Generic shared prefs
  Future<void> setString(String key, String value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(key, value);
  }

  Future<String?> getString(String key) async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(key);
  }

  Future<void> setStringList(String key, List<String> value) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(key, value);
  }

  Future<List<String>> getStringList(String key) async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getStringList(key) ?? [];
  }
}
