import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../services/demarche_service.dart';
import '../../services/settings_service.dart';
import '../../widgets/common/mk_widgets.dart';

class MapScreen extends StatefulWidget {
  final double? lat;
  final double? lng;
  final String? name;
  const MapScreen({super.key, this.lat, this.lng, this.name});

  @override
  State<MapScreen> createState() => _MapScreenState();
}

class _MapScreenState extends State<MapScreen> {
  final DemarcheService _demarcheService = DemarcheService();
  final SettingsService _settingsService = SettingsService();
  final MapController _mapCtrl = MapController();

  List<dynamic> _locations = [];
  List<dynamic> _ministries = [];
  Map<String, dynamic>? _selectedLocation;
  bool _isLoading = true;
  bool _isMapView = true;

  static const _defaultCenter = LatLng(-4.3250, 15.3222);
  static const _defaultZoom = 12.0;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final results = await Future.wait([
        _demarcheService.getLocations(),
        _settingsService.getMinistries(),
      ]);
      _locations = results[0];
      _ministries = results[1];
    } catch (_) {}
    if (mounted) {
      setState(() => _isLoading = false);
      if (widget.lat != null && widget.lng != null) {
        _mapCtrl.move(LatLng(widget.lat!, widget.lng!), 15);
        if (widget.name != null) {
          _selectedLocation = {
            'name': widget.name,
            'latitude': widget.lat,
            'longitude': widget.lng,
          };
        }
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    return Scaffold(
      extendBodyBehindAppBar: true,
      appBar: PreferredSize(
        preferredSize: const Size.fromHeight(kToolbarHeight),
        child: ClipRRect(
          child: BackdropFilter(
            filter: ImageFilter.blur(sigmaX: 24, sigmaY: 24),
            child: AppBar(
              backgroundColor: Colors.white.withValues(alpha: 0.88),
              title: Text(lang.t('map.title')),
              actions: [
                MkIconButton(
                  icon: _isMapView ? Icons.list_rounded : Icons.map_rounded,
                  onPressed: () {
                    MkHaptics.selection();
                    setState(() => _isMapView = !_isMapView);
                  },
                ),
                const SizedBox(width: 4),
              ],
            ),
          ),
        ),
      ),
      body: _isLoading
          ? const MkLoader()
          : _isMapView
              ? _buildMapView()
              : _buildListView(lang),
    );
  }

  Widget _buildMapView() {
    return Stack(
      children: [
        FlutterMap(
          mapController: _mapCtrl,
          options: MapOptions(
            initialCenter: widget.lat != null && widget.lng != null
                ? LatLng(widget.lat!, widget.lng!)
                : _defaultCenter,
            initialZoom: widget.lat != null ? 15 : _defaultZoom,
            onTap: (_, __) => setState(() => _selectedLocation = null),
          ),
          children: [
            TileLayer(
              urlTemplate:
                  'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
              subdomains: const ['a', 'b', 'c', 'd'],
            ),
            MarkerLayer(
              markers: _locations
                  .where((l) => l['latitude'] != null && l['longitude'] != null)
                  .map((l) => Marker(
                        point: LatLng(
                          (l['latitude'] as num).toDouble(),
                          (l['longitude'] as num).toDouble(),
                        ),
                        width: 40,
                        height: 40,
                        child: GestureDetector(
                          onTap: () {
                            MkHaptics.light();
                            setState(() => _selectedLocation = l);
                          },
                          child: Container(
                            decoration: BoxDecoration(
                              color: _selectedLocation == l
                                  ? MikandaColors.accent
                                  : MikandaColors.primary,
                              shape: BoxShape.circle,
                              border: Border.all(
                                color: Colors.white,
                                width: 2.5,
                              ),
                              boxShadow: [MikandaShadows.sm],
                            ),
                            child: const Icon(
                              Icons.location_on_rounded,
                              color: Colors.white,
                              size: 20,
                            ),
                          ),
                        ),
                      ))
                  .toList(),
            ),
          ],
        ),

        // Selected location panel
        if (_selectedLocation != null)
          Positioned(
            left: 20,
            right: 20,
            bottom: 24,
            child: _LocationPanel(
              location: _selectedLocation!,
              onClose: () => setState(() => _selectedLocation = null),
            ),
          ),

        // Ministries FAB
        if (_ministries.isNotEmpty)
          Positioned(
            right: 16,
            top: MediaQuery.of(context).padding.top + kToolbarHeight + 12,
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(14),
                boxShadow: [MikandaShadows.md],
              ),
              child: Material(
                color: Colors.transparent,
                borderRadius: BorderRadius.circular(14),
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () {
                    MkHaptics.light();
                    _showMinistries();
                  },
                  child: Container(
                    width: 48,
                    height: 48,
                    alignment: Alignment.center,
                    child: const Icon(
                      Icons.account_balance_rounded,
                      color: MikandaColors.primary,
                      size: 22,
                    ),
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }

  Widget _buildListView(LanguageProvider lang) {
    return CustomScrollView(
      physics: const BouncingScrollPhysics(
        parent: AlwaysScrollableScrollPhysics(),
      ),
      slivers: [
        SliverToBoxAdapter(
          child: SizedBox(
            height: MediaQuery.of(context).padding.top + kToolbarHeight + 8,
          ),
        ),
        if (_locations.isEmpty)
          const SliverToBoxAdapter(
            child: Padding(
              padding: EdgeInsets.only(top: 60),
              child: MkEmptyState(
                icon: Icons.location_off_rounded,
                title: 'Aucun lieu trouvé',
              ),
            ),
          )
        else
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 20),
            sliver: SliverList.builder(
              itemCount: _locations.length,
              itemBuilder: (_, i) {
                final l = _locations[i] as Map<String, dynamic>;
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: MkCard(
                    onTap: () {
                      MkHaptics.light();
                      if (l['latitude'] != null && l['longitude'] != null) {
                        setState(() {
                          _isMapView = true;
                          _selectedLocation = l;
                        });
                        _mapCtrl.move(
                          LatLng(
                            (l['latitude'] as num).toDouble(),
                            (l['longitude'] as num).toDouble(),
                          ),
                          15,
                        );
                      }
                    },
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            color: MikandaColors.accent.withValues(alpha: 0.08),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(
                            Icons.location_on_rounded,
                            color: MikandaColors.accent,
                            size: 20,
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                l['name'] ?? '',
                                style: const TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              if (l['address'] != null) ...[
                                const SizedBox(height: 2),
                                Text(
                                  l['address'],
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: MikandaColors.textMuted,
                                  ),
                                ),
                              ],
                              if (l['commune'] != null) ...[
                                const SizedBox(height: 2),
                                Text(
                                  l['commune'],
                                  style: const TextStyle(
                                    fontSize: 12,
                                    color: MikandaColors.textSecondary,
                                  ),
                                ),
                              ],
                            ],
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right_rounded,
                          size: 20,
                          color: MikandaColors.textMuted,
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
          ),
        const SliverToBoxAdapter(child: SizedBox(height: 100)),
      ],
    );
  }

  void _showMinistries() {
    showMkBottomSheet(
      context,
      title: 'Ministères',
      child: ListView.builder(
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        itemCount: _ministries.length,
        itemBuilder: (_, i) {
          final m = _ministries[i] as Map<String, dynamic>;
          return ListTile(
            leading: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: MikandaColors.primary.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(
                Icons.account_balance_outlined,
                color: MikandaColors.primary,
                size: 18,
              ),
            ),
            title: Text(
              m['name'] ?? '',
              style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w500),
            ),
            subtitle: m['address'] != null
                ? Text(
                    m['address'],
                    style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted),
                  )
                : null,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
            ),
          );
        },
      ),
    );
  }
}

// ─── Location panel ─────────────────────────────────────

class _LocationPanel extends StatelessWidget {
  final Map<String, dynamic> location;
  final VoidCallback onClose;
  const _LocationPanel({required this.location, required this.onClose});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(kBorderRadiusXl),
        boxShadow: [MikandaShadows.lg],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: [
          Row(
            children: [
              Container(
                width: 40,
                height: 40,
                decoration: BoxDecoration(
                  color: MikandaColors.accent.withValues(alpha: 0.08),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Icon(
                  Icons.location_on_rounded,
                  color: MikandaColors.accent,
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  location['name'] ?? '',
                  style: const TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              GestureDetector(
                onTap: onClose,
                child: Container(
                  width: 32,
                  height: 32,
                  decoration: BoxDecoration(
                    color: MikandaColors.bgSubtle,
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Icon(Icons.close_rounded, size: 18, color: MikandaColors.textMuted),
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          if (location['address'] != null)
            _InfoRow(icon: Icons.location_on_outlined, text: location['address']),
          if (location['commune'] != null)
            _InfoRow(icon: Icons.map_outlined, text: 'Commune: ${location['commune']}'),
          if (location['hours'] != null)
            _InfoRow(icon: Icons.access_time_rounded, text: location['hours']),
          if (location['phone'] != null)
            _InfoRow(icon: Icons.phone_rounded, text: location['phone']),
          if (location['landmark'] != null)
            _InfoRow(icon: Icons.place_rounded, text: location['landmark']),
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final IconData icon;
  final String text;
  const _InfoRow({required this.icon, required this.text});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: MikandaColors.bgSubtle,
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, size: 14, color: MikandaColors.textSecondary),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              text,
              style: const TextStyle(
                fontSize: 13,
                color: MikandaColors.textSecondary,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
