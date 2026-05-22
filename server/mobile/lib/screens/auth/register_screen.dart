import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';
import '../../config/theme.dart';
import '../../providers/auth_provider.dart';
import '../../providers/language_provider.dart';
import '../../services/settings_service.dart';
import '../../widgets/common/mk_widgets.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final SettingsService _settings = SettingsService();
  int _step = 0;

  final _emailCtrl = TextEditingController();
  final _firstNameCtrl = TextEditingController();
  final _lastNameCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();

  List<dynamic> _provinces = [];
  List<dynamic> _cities = [];
  int? _selectedProvince;
  int? _selectedCity;
  bool _obscure = true;
  bool _obscureConfirm = true;

  @override
  void initState() {
    super.initState();
    _loadProvinces();
  }

  @override
  void dispose() {
    _emailCtrl.dispose();
    _firstNameCtrl.dispose();
    _lastNameCtrl.dispose();
    _phoneCtrl.dispose();
    _passwordCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadProvinces() async {
    try {
      _provinces = await _settings.getProvinces();
      if (mounted) setState(() {});
    } catch (_) {}
  }

  Future<void> _loadCities(int provinceId) async {
    try {
      _cities = await _settings.getCities(province: provinceId);
      if (mounted) setState(() {});
    } catch (_) {}
  }

  void _nextStep() {
    MkHaptics.light();
    if (_step < 2) {
      setState(() => _step++);
    } else {
      _register();
    }
  }

  void _prevStep() {
    MkHaptics.light();
    if (_step > 0) setState(() => _step--);
  }

  Future<void> _register() async {
    if (!_formKey.currentState!.validate()) return;
    if (_selectedProvince == null || _selectedCity == null) {
      showMkToast(context, 'Veuillez sélectionner votre province et ville', isError: true);
      return;
    }
    MkHaptics.medium();
    final auth = context.read<AuthProvider>();
    final success = await auth.register(
      email: _emailCtrl.text.trim(),
      firstName: _firstNameCtrl.text.trim(),
      lastName: _lastNameCtrl.text.trim(),
      phone: _phoneCtrl.text.trim(),
      province: _selectedProvince!,
      city: _selectedCity!,
      password: _passwordCtrl.text,
    );
    if (!mounted) return;
    if (success) {
      MkHaptics.success();
      showMkToast(context, 'Inscription réussie !', isSuccess: true);
      context.go('/');
    } else {
      showMkToast(context, auth.error ?? "Erreur lors de l'inscription", isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final lang = context.watch<LanguageProvider>();
    final steps = [lang.t('auth.stepIdentity'), lang.t('auth.stepLocation'), lang.t('auth.stepPassword')];

    return Scaffold(
      appBar: AppBar(
        leading: BackButton(onPressed: _step > 0 ? _prevStep : () => context.pop()),
        title: Text(lang.t('auth.registerTitle')),
      ),
      body: SafeArea(
        child: Column(
          children: [
            // Step progress
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: List.generate(3, (i) {
                      return Expanded(
                        child: AnimatedContainer(
                          duration: kStandard,
                          curve: kEaseOut,
                          height: 3,
                          margin: EdgeInsets.only(right: i < 2 ? 8 : 0),
                          decoration: BoxDecoration(
                            color: i <= _step ? MikandaColors.accent : MikandaColors.borderLight,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      );
                    }),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Étape ${_step + 1}/3',
                    style: TextStyle(fontSize: 12, color: MikandaColors.textMuted, fontWeight: FontWeight.w500),
                  ),
                ],
              ),
            ),

            // Content
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(24),
                physics: const BouncingScrollPhysics(),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Text(steps[_step], style: Theme.of(context).textTheme.headlineLarge),
                      const SizedBox(height: 6),
                      Text(
                        _stepDescription(_step),
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(color: MikandaColors.textSecondary),
                      ),
                      const SizedBox(height: 28),
                      AnimatedSwitcher(
                        duration: kStandard,
                        child: _step == 0
                            ? _IdentityStep(key: const ValueKey(0), controllers: [_emailCtrl, _firstNameCtrl, _lastNameCtrl, _phoneCtrl], lang: lang)
                            : _step == 1
                                ? _LocationStep(
                                    key: const ValueKey(1),
                                    provinces: _provinces, cities: _cities,
                                    selectedProvince: _selectedProvince, selectedCity: _selectedCity,
                                    onProvinceChanged: (v) { setState(() { _selectedProvince = v; _selectedCity = null; _cities = []; }); if (v != null) _loadCities(v); },
                                    onCityChanged: (v) => setState(() => _selectedCity = v),
                                    lang: lang,
                                  )
                                : _PasswordStep(
                                    key: const ValueKey(2),
                                    passwordCtrl: _passwordCtrl, confirmCtrl: _confirmCtrl,
                                    obscure: _obscure, obscureConfirm: _obscureConfirm,
                                    onToggle: () => setState(() => _obscure = !_obscure),
                                    onToggleConfirm: () => setState(() => _obscureConfirm = !_obscureConfirm),
                                    lang: lang,
                                  ),
                      ),
                    ],
                  ),
                ),
              ),
            ),

            // Bottom actions
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 8, 24, 16),
              child: SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: auth.isLoading ? null : _nextStep,
                  child: auth.isLoading
                      ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                      : Text(_step < 2 ? lang.t('common.next') : lang.t('auth.register')),
                ),
              ),
            ),
            if (_step == 0)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(lang.t('auth.hasAccount'), style: const TextStyle(color: MikandaColors.textSecondary, fontSize: 14)),
                    TextButton(onPressed: () => context.push('/login'), child: Text(lang.t('auth.login'))),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }

  String _stepDescription(int step) {
    switch (step) {
      case 0: return 'Renseignez vos informations personnelles';
      case 1: return 'Sélectionnez votre localisation';
      case 2: return 'Choisissez un mot de passe sécurisé';
      default: return '';
    }
  }
}

class _IdentityStep extends StatelessWidget {
  final List<TextEditingController> controllers;
  final LanguageProvider lang;
  const _IdentityStep({super.key, required this.controllers, required this.lang});

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        TextFormField(
          controller: controllers[0],
          keyboardType: TextInputType.emailAddress,
          textInputAction: TextInputAction.next,
          decoration: InputDecoration(labelText: lang.t('auth.email'), prefixIcon: const Icon(Icons.email_outlined, size: 20)),
          validator: (v) => (v == null || !v.contains('@')) ? lang.t('auth.emailRequired') : null,
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(
              child: TextFormField(
                controller: controllers[1],
                textInputAction: TextInputAction.next,
                decoration: InputDecoration(labelText: lang.t('auth.firstName')),
                validator: (v) => (v == null || v.isEmpty) ? lang.t('auth.required') : null,
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: TextFormField(
                controller: controllers[2],
                textInputAction: TextInputAction.next,
                decoration: InputDecoration(labelText: lang.t('auth.lastName')),
                validator: (v) => (v == null || v.isEmpty) ? lang.t('auth.required') : null,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        TextFormField(
          controller: controllers[3],
          keyboardType: TextInputType.phone,
          textInputAction: TextInputAction.done,
          decoration: InputDecoration(labelText: lang.t('auth.phone'), prefixIcon: const Icon(Icons.phone_outlined, size: 20)),
        ),
      ],
    );
  }
}

class _LocationStep extends StatelessWidget {
  final List<dynamic> provinces;
  final List<dynamic> cities;
  final int? selectedProvince;
  final int? selectedCity;
  final ValueChanged<int?> onProvinceChanged;
  final ValueChanged<int?> onCityChanged;
  final LanguageProvider lang;

  const _LocationStep({
    super.key,
    required this.provinces, required this.cities,
    required this.selectedProvince, required this.selectedCity,
    required this.onProvinceChanged, required this.onCityChanged,
    required this.lang,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        DropdownButtonFormField<int>(
          initialValue: selectedProvince,
          decoration: InputDecoration(labelText: lang.t('auth.province'), prefixIcon: const Icon(Icons.map_outlined, size: 20)),
          items: provinces.map<DropdownMenuItem<int>>((p) => DropdownMenuItem(value: p['id'] as int, child: Text(p['name'] ?? ''))).toList(),
          onChanged: onProvinceChanged,
          validator: (v) => v == null ? lang.t('auth.required') : null,
        ),
        const SizedBox(height: 16),
        DropdownButtonFormField<int>(
          initialValue: selectedCity,
          decoration: InputDecoration(labelText: lang.t('auth.city'), prefixIcon: const Icon(Icons.location_city_outlined, size: 20)),
          items: cities.map<DropdownMenuItem<int>>((c) => DropdownMenuItem(value: c['id'] as int, child: Text(c['name'] ?? ''))).toList(),
          onChanged: onCityChanged,
          validator: (v) => v == null ? lang.t('auth.required') : null,
        ),
      ],
    );
  }
}

class _PasswordStep extends StatelessWidget {
  final TextEditingController passwordCtrl;
  final TextEditingController confirmCtrl;
  final bool obscure;
  final bool obscureConfirm;
  final VoidCallback onToggle;
  final VoidCallback onToggleConfirm;
  final LanguageProvider lang;

  const _PasswordStep({
    super.key,
    required this.passwordCtrl, required this.confirmCtrl,
    required this.obscure, required this.obscureConfirm,
    required this.onToggle, required this.onToggleConfirm,
    required this.lang,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        TextFormField(
          controller: passwordCtrl,
          obscureText: obscure,
          textInputAction: TextInputAction.next,
          decoration: InputDecoration(
            labelText: lang.t('auth.password'),
            prefixIcon: const Icon(Icons.lock_outline_rounded, size: 20),
            suffixIcon: GestureDetector(onTap: onToggle, child: Icon(obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20, color: MikandaColors.textMuted)),
          ),
          validator: (v) => (v == null || v.length < 8) ? lang.t('auth.passwordMin') : null,
        ),
        const SizedBox(height: 16),
        TextFormField(
          controller: confirmCtrl,
          obscureText: obscureConfirm,
          textInputAction: TextInputAction.done,
          decoration: InputDecoration(
            labelText: lang.t('auth.confirmPassword'),
            prefixIcon: const Icon(Icons.lock_outline_rounded, size: 20),
            suffixIcon: GestureDetector(onTap: onToggleConfirm, child: Icon(obscureConfirm ? Icons.visibility_off_outlined : Icons.visibility_outlined, size: 20, color: MikandaColors.textMuted)),
          ),
          validator: (v) => v != passwordCtrl.text ? lang.t('auth.passwordMismatch') : null,
        ),
        const SizedBox(height: 20),
        _PasswordChecks(password: passwordCtrl.text),
      ],
    );
  }
}

class _PasswordChecks extends StatelessWidget {
  final String password;
  const _PasswordChecks({required this.password});

  @override
  Widget build(BuildContext context) {
    final checks = [
      (password.length >= 8, '8 caractères minimum'),
      (password.contains(RegExp(r'[A-Z]')), 'Une majuscule'),
      (password.contains(RegExp(r'[0-9]')), 'Un chiffre'),
    ];
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: MikandaColors.bgSubtle,
        borderRadius: BorderRadius.circular(kBorderRadius),
      ),
      child: Column(
        children: checks.map((c) {
          return Padding(
            padding: const EdgeInsets.symmetric(vertical: 3),
            child: Row(
              children: [
                AnimatedContainer(
                  duration: kFast,
                  width: 18, height: 18,
                  decoration: BoxDecoration(
                    color: c.$1 ? MikandaColors.success : Colors.transparent,
                    border: Border.all(color: c.$1 ? MikandaColors.success : MikandaColors.textMuted, width: 1.5),
                    borderRadius: BorderRadius.circular(5),
                  ),
                  child: c.$1 ? const Icon(Icons.check, size: 12, color: Colors.white) : null,
                ),
                const SizedBox(width: 10),
                Text(c.$2, style: TextStyle(fontSize: 13, color: c.$1 ? MikandaColors.success : MikandaColors.textMuted, fontWeight: FontWeight.w500)),
              ],
            ),
          );
        }).toList(),
      ),
    );
  }
}
