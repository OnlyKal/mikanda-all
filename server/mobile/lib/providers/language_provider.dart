import 'dart:convert';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../services/api_service.dart';
import '../services/storage_service.dart';

class LanguageProvider extends ChangeNotifier {
  final StorageService _storage = StorageService();
  final ApiService _api = ApiService();

  String _currentLanguage = 'fr';
  Map<String, dynamic> _translations = {};
  Map<String, dynamic> _fallback = {};

  String get currentLanguage => _currentLanguage;

  static const languages = [
    {'code': 'fr', 'name': 'Français', 'nameEn': 'French', 'flag': '🇫🇷'},
    {'code': 'en', 'name': 'English', 'nameEn': 'English', 'flag': '🇬🇧'},
    {'code': 'ln', 'name': 'Lingála', 'nameEn': 'Lingala', 'flag': '🇨🇩'},
    {'code': 'sw', 'name': 'Kiswahili', 'nameEn': 'Swahili', 'flag': '🇹🇿'},
  ];

  Future<void> init() async {
    _currentLanguage = await _storage.getLanguage();
    _fallback = await _loadTranslations('fr');
    _translations = await _loadTranslations(_currentLanguage);
    _api.setLanguage(_currentLanguage);
    notifyListeners();
  }

  Future<Map<String, dynamic>> _loadTranslations(String lang) async {
    try {
      final jsonStr = await rootBundle.loadString('assets/i18n/$lang.json');
      return json.decode(jsonStr) as Map<String, dynamic>;
    } catch (_) {
      return {};
    }
  }

  Future<void> setLanguage(String lang) async {
    if (lang == _currentLanguage) return;
    _currentLanguage = lang;
    _translations = await _loadTranslations(lang);
    _api.setLanguage(lang);
    await _storage.saveLanguage(lang);
    notifyListeners();
  }

  String t(String key, [Map<String, String>? params]) {
    String? value = _resolve(_translations, key) ?? _resolve(_fallback, key);
    if (value == null) return key;
    if (params != null) {
      params.forEach((k, v) {
        value = value!.replaceAll('{$k}', v);
      });
    }
    return value!;
  }

  String? _resolve(Map<String, dynamic> map, String key) {
    final parts = key.split('.');
    dynamic current = map;
    for (final part in parts) {
      if (current is Map<String, dynamic> && current.containsKey(part)) {
        current = current[part];
      } else {
        return null;
      }
    }
    return current is String ? current : null;
  }
}
