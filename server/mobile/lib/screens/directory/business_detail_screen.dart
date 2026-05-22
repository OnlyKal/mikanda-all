import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../config/theme.dart';
import '../../providers/language_provider.dart';
import '../../providers/auth_provider.dart';
import '../../services/directory_service.dart';
import '../../widgets/common/mk_widgets.dart';

class BusinessDetailScreen extends StatefulWidget {
  final String slug;
  const BusinessDetailScreen({super.key, required this.slug});

  @override
  State<BusinessDetailScreen> createState() => _BusinessDetailScreenState();
}

class _BusinessDetailScreenState extends State<BusinessDetailScreen> {
  final DirectoryService _service = DirectoryService();
  Map<String, dynamic>? _business;
  List<dynamic> _posts = [];
  bool _isLoading = true;
  final _postCtrl = TextEditingController();

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _postCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      _business = await _service.getBusinessBySlug(widget.slug);
      if (_business?['id'] != null) {
        _posts = await _service.getPosts(businessId: _business!['id']);
      }
    } catch (_) {}
    if (mounted) setState(() => _isLoading = false);
  }

  Future<void> _createPost() async {
    if (_postCtrl.text.trim().isEmpty) return;
    try {
      await _service.createPost(_business!['id'], content: _postCtrl.text.trim());
      _postCtrl.clear();
      MkHaptics.success();
      showMkToast(context, 'Publication créée', isSuccess: true);
      _load();
    } catch (_) {
      showMkToast(context, 'Erreur', isError: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.watch<LanguageProvider>();

    if (_isLoading) return Scaffold(appBar: AppBar(), body: const MkLoader());
    if (_business == null) return Scaffold(appBar: AppBar(), body: const MkEmptyState(icon: Icons.store_outlined, title: 'Entreprise introuvable'));

    final b = _business!;
    final auth = context.read<AuthProvider>();
    final isOwner = auth.user?['id'] == b['owner'];

    return Scaffold(
      body: CustomScrollView(
        physics: const BouncingScrollPhysics(parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          SliverAppBar(
            expandedHeight: 220,
            pinned: true,
            backgroundColor: MikandaColors.primary,
            foregroundColor: Colors.white,
            leading: IconButton(
              onPressed: () => Navigator.of(context).pop(),
              icon: Container(
                padding: const EdgeInsets.all(6),
                decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.2), shape: BoxShape.circle),
                child: const Icon(Icons.arrow_back_rounded, size: 20),
              ),
            ),
            flexibleSpace: FlexibleSpaceBar(
              background: Stack(
                fit: StackFit.expand,
                children: [
                  if (b['logo'] != null)
                    CachedNetworkImage(imageUrl: b['logo'], fit: BoxFit.cover)
                  else
                    Container(color: MikandaColors.primary),
                  Container(
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Colors.transparent, MikandaColors.primary.withValues(alpha: 0.9)],
                      ),
                    ),
                  ),
                  Positioned(
                    bottom: 20,
                    left: 20,
                    right: 20,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(b['name'] ?? '', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Colors.white)),
                        const SizedBox(height: 6),
                        if (b['category_name'] != null)
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.15),
                              borderRadius: BorderRadius.circular(20),
                            ),
                            child: Text(b['category_name'], style: TextStyle(fontSize: 12, color: Colors.white.withValues(alpha: 0.9), fontWeight: FontWeight.w500)),
                          ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Stats
                  Row(
                    children: [
                      _StatChip(icon: Icons.article_outlined, label: '${_posts.length} posts', color: MikandaColors.info),
                      const SizedBox(width: 10),
                      if (b['views_count'] != null) _StatChip(icon: Icons.visibility_outlined, label: '${b['views_count']} vues', color: MikandaColors.accent),
                    ],
                  ),
                  const SizedBox(height: 20),

                  // Description
                  if (b['description'] != null && (b['description'] as String).isNotEmpty) ...[
                    MkCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Container(
                                padding: const EdgeInsets.all(8),
                                decoration: BoxDecoration(
                                  color: MikandaColors.primary.withValues(alpha: 0.08),
                                  borderRadius: BorderRadius.circular(kBorderRadius),
                                ),
                                child: const Icon(Icons.info_outline_rounded, size: 18, color: MikandaColors.primary),
                              ),
                              const SizedBox(width: 12),
                              const Text('Description', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                            ],
                          ),
                          const SizedBox(height: 12),
                          Text(b['description'], style: const TextStyle(fontSize: 14, color: MikandaColors.textSecondary, height: 1.55)),
                        ],
                      ),
                    ),
                    const SizedBox(height: 12),
                  ],

                  // Contact
                  MkCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Container(
                              padding: const EdgeInsets.all(8),
                              decoration: BoxDecoration(
                                color: MikandaColors.accent.withValues(alpha: 0.08),
                                borderRadius: BorderRadius.circular(kBorderRadius),
                              ),
                              child: const Icon(Icons.contact_phone_outlined, size: 18, color: MikandaColors.accent),
                            ),
                            const SizedBox(width: 12),
                            const Text('Contact', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                          ],
                        ),
                        const SizedBox(height: 12),
                        if (b['phone'] != null) _ContactRow(icon: Icons.phone_rounded, label: b['phone'], onTap: () => launchUrl(Uri.parse('tel:${b['phone']}'))),
                        if (b['email'] != null) _ContactRow(icon: Icons.email_outlined, label: b['email'], onTap: () => launchUrl(Uri.parse('mailto:${b['email']}'))),
                        if (b['address'] != null) _ContactRow(icon: Icons.location_on_outlined, label: b['address']),
                        if (b['website'] != null) _ContactRow(icon: Icons.language_rounded, label: b['website'], onTap: () => launchUrl(Uri.parse(b['website']))),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),

                  // Social
                  if (b['facebook'] != null || b['instagram'] != null || b['twitter'] != null) ...[
                    Row(
                      children: [
                        if (b['facebook'] != null) _SocialButton(icon: Icons.facebook, url: b['facebook'], color: const Color(0xFF1877F2)),
                        if (b['instagram'] != null) _SocialButton(icon: Icons.camera_alt_outlined, url: b['instagram'], color: const Color(0xFFE4405F)),
                        if (b['twitter'] != null) _SocialButton(icon: Icons.alternate_email, url: b['twitter'], color: const Color(0xFF1DA1F2)),
                      ],
                    ),
                    const SizedBox(height: 20),
                  ],

                  // Post creation
                  if (isOwner) ...[
                    MkCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text('Nouvelle publication', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                          const SizedBox(height: 10),
                          TextField(
                            controller: _postCtrl,
                            maxLines: 3,
                            decoration: const InputDecoration(hintText: 'Écrire une publication...'),
                          ),
                          const SizedBox(height: 10),
                          Align(
                            alignment: Alignment.centerRight,
                            child: ElevatedButton.icon(
                              onPressed: _createPost,
                              icon: const Icon(Icons.send_rounded, size: 16),
                              label: const Text('Publier'),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                  ],

                  // Posts
                  MkSectionHeader(title: 'Publications', subtitle: '${_posts.length} post${_posts.length > 1 ? 's' : ''}'),
                  const SizedBox(height: 10),
                  if (_posts.isEmpty)
                    const MkEmptyState(icon: Icons.article_outlined, title: 'Aucune publication')
                  else
                    ...List.generate(_posts.length, (i) => Padding(
                      padding: const EdgeInsets.only(bottom: 12),
                      child: _PostCard(post: _posts[i] as Map<String, dynamic>),
                    )),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;
  const _StatChip({required this.icon, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(children: [
        Icon(icon, size: 14, color: color),
        const SizedBox(width: 6),
        Text(label, style: TextStyle(fontSize: 12, color: color, fontWeight: FontWeight.w500)),
      ]),
    );
  }
}

class _ContactRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final VoidCallback? onTap;
  const _ContactRow({required this.icon, required this.label, this.onTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: GestureDetector(
        onTap: onTap,
        child: Row(children: [
          Container(
            padding: const EdgeInsets.all(6),
            decoration: BoxDecoration(
              color: MikandaColors.accent.withValues(alpha: 0.06),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, size: 16, color: MikandaColors.accent),
          ),
          const SizedBox(width: 10),
          Expanded(child: Text(label, style: TextStyle(fontSize: 13, color: onTap != null ? MikandaColors.accent : MikandaColors.textSecondary))),
        ]),
      ),
    );
  }
}

class _SocialButton extends StatelessWidget {
  final IconData icon;
  final String url;
  final Color color;
  const _SocialButton({required this.icon, required this.url, required this.color});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 10),
      child: GestureDetector(
        onTap: () { MkHaptics.light(); launchUrl(Uri.parse(url)); },
        child: Container(
          padding: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: color.withValues(alpha: 0.08),
            borderRadius: BorderRadius.circular(kBorderRadiusLg),
          ),
          child: Icon(icon, color: color, size: 22),
        ),
      ),
    );
  }
}

class _PostCard extends StatelessWidget {
  final Map<String, dynamic> post;
  const _PostCard({required this.post});

  @override
  Widget build(BuildContext context) {
    return MkCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: MikandaColors.bgSubtle,
                  borderRadius: BorderRadius.circular(8),
                ),
                child: const Icon(Icons.store_rounded, size: 16, color: MikandaColors.textMuted),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(post['business_name'] ?? '', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600)),
                    Text(post['created_at'] ?? '', style: const TextStyle(fontSize: 11, color: MikandaColors.textMuted)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Text(post['content'] ?? '', style: const TextStyle(fontSize: 14, height: 1.55)),
          if (post['media'] != null && (post['media'] as List).isNotEmpty) ...[
            const SizedBox(height: 10),
            ClipRRect(
              borderRadius: BorderRadius.circular(kBorderRadiusLg),
              child: CachedNetworkImage(
                imageUrl: (post['media'] as List).first['file'] ?? '',
                width: double.infinity,
                height: 180,
                fit: BoxFit.cover,
              ),
            ),
          ],
          const SizedBox(height: 10),
          Row(
            children: [
              const Icon(Icons.visibility_outlined, size: 14, color: MikandaColors.textMuted),
              const SizedBox(width: 4),
              Text('${post['views_count'] ?? 0} vues', style: const TextStyle(fontSize: 12, color: MikandaColors.textMuted)),
            ],
          ),
        ],
      ),
    );
  }
}
