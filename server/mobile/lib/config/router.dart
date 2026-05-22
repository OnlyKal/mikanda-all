import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../providers/auth_provider.dart';
import '../screens/home/home_screen.dart';
import '../screens/demarches/demarche_list_screen.dart';
import '../screens/demarches/demarche_detail_screen.dart';
import '../screens/documents/documents_screen.dart';
import '../screens/documents/checklist_screen.dart';
import '../screens/predossiers/predossiers_screen.dart';
import '../screens/predossiers/predossier_detail_screen.dart';
import '../screens/predossiers/create_predossier_screen.dart';
import '../screens/directory/directory_screen.dart';
import '../screens/directory/business_detail_screen.dart';
import '../screens/notifications/notifications_screen.dart';
import '../screens/history/history_screen.dart';
import '../screens/map/map_screen.dart';
import '../screens/assistance/assistance_screen.dart';
import '../screens/booking/booking_screen.dart';
import '../screens/chatbot/chatbot_screen.dart';
import '../screens/auth/login_screen.dart';
import '../screens/auth/register_screen.dart';
import '../screens/auth/profile_screen.dart';
import '../screens/about/about_screen.dart';
import '../widgets/app_shell.dart';

GoRouter buildRouter(AuthProvider authProvider) {
  final rootNavigatorKey = GlobalKey<NavigatorState>();
  final shellNavigatorKey = GlobalKey<NavigatorState>();

  return GoRouter(
    navigatorKey: rootNavigatorKey,
    refreshListenable: authProvider,
    initialLocation: '/',
    routes: [
      ShellRoute(
        navigatorKey: shellNavigatorKey,
        builder: (context, state, child) => AppShell(child: child),
        routes: [
          GoRoute(path: '/', builder: (context, state) => const HomeScreen()),
          GoRoute(path: '/demarches', builder: (context, state) => const DemarcheListScreen()),
          GoRoute(path: '/documents', builder: (context, state) => const DocumentsScreen()),
          GoRoute(path: '/directory', builder: (context, state) => const DirectoryScreen()),
          GoRoute(path: '/profile', builder: (context, state) => const ProfileScreen()),
        ],
      ),
      // Full-screen routes (no bottom nav)
      GoRoute(path: '/demarches/:id', builder: (context, state) {
        final id = int.parse(state.pathParameters['id']!);
        return DemarcheDetailScreen(demarcheId: id);
      }),
      GoRoute(path: '/demarches/:id/checklist', builder: (context, state) {
        final id = int.parse(state.pathParameters['id']!);
        return ChecklistScreen(demarcheId: id);
      }),
      GoRoute(path: '/demarches/:id/assistance', builder: (context, state) {
        final id = int.parse(state.pathParameters['id']!);
        return AssistanceScreen(demarcheId: id);
      }),
      GoRoute(path: '/predossiers', builder: (context, state) => const PredossiersScreen()),
      GoRoute(path: '/predossiers/create', builder: (context, state) => const CreatePredossierScreen()),
      GoRoute(path: '/predossiers/:id', builder: (context, state) {
        final id = int.parse(state.pathParameters['id']!);
        return PredossierDetailScreen(predossierId: id);
      }),
      GoRoute(path: '/directory/:slug', builder: (context, state) {
        return BusinessDetailScreen(slug: state.pathParameters['slug']!);
      }),
      GoRoute(path: '/notifications', builder: (context, state) => const NotificationsScreen()),
      GoRoute(path: '/history', builder: (context, state) => const HistoryScreen()),
      GoRoute(path: '/map', builder: (context, state) => const MapScreen()),
      GoRoute(path: '/booking', builder: (context, state) => const BookingScreen()),
      GoRoute(path: '/chatbot', builder: (context, state) => const ChatbotScreen()),
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      GoRoute(path: '/register', builder: (context, state) => const RegisterScreen()),
      GoRoute(path: '/about', builder: (context, state) => const AboutScreen()),
    ],
  );
}
