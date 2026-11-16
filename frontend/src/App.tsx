import { createBrowserRouter, RouterProvider, Outlet } from 'react-router-dom';
import { DashboardLayout } from './layouts/DashboardLayout';
import { MyDashboard } from './Pages/platform/dashboardPage/dashboard';
import { MySchedule } from './Pages/platform/schedulePage/schedule';
import { MySettings } from './Pages/platform/settingsPage/settings';
import { MyAiRoadmap } from './Pages/study/aiRoadmapPage/AIRoadmap';
import { NoteTakerPage } from './Pages/study/notesPage/NoteTaker';
import { MyHelpAndDocumentation } from './Pages/unassigned/helpDocumentationPage/help_documentation';
import { MyNotFound } from './Pages/unassigned/notfoundPage/Notfound';
import { LiveStudyRooms } from './Pages/chat/liveStudyRoomsPage/LiveStudyRoom';
import AuthPage from './Pages/auth/AuthPage';
import VerifyEmailPage from './Pages/auth/VerifyEmailPage';
import DeleteAccountPage from './Pages/auth/DeleteAccountPage';
import { GdprPage } from './Pages/auth/GdprPage';
import ProtectedRoute from './Pages/auth/components/ProtectedRoute';
import { AuthProvider } from './context/auth/AuthContext';
import { MyPrivacyPolicy, MyTermsOfService } from './Pages/legal/LegalPage';
import { AdminStatusPage } from './Pages/platform/adminStatusPage/AdminStatusPage';

const router = createBrowserRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      { path: '/auth', element: <AuthPage /> },
      { path: '/verify-email', element: <VerifyEmailPage mode="verify" /> },
      { path: '/verify-email-change', element: <VerifyEmailPage mode="change" /> },
      { path: '/delete-account', element: <DeleteAccountPage /> },
      { path: '/privacy', element: <MyPrivacyPolicy /> },
      { path: '/terms', element: <MyTermsOfService /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <DashboardLayout />,
            children: [
              { path: '/', element: <MyDashboard /> },
              { path: '/schedule', element: <MySchedule /> },
              { path: '/admin/status', element: <AdminStatusPage /> },
              { path: '/settings', element: <MySettings /> },
              { path: '/privacy-and-data', element: <GdprPage /> },

              { path: '/ai-roadmap', element: <MyAiRoadmap /> },
              { path: '/notes', element: <NoteTakerPage /> },
              { path: '/help-and-documentation', element: <MyHelpAndDocumentation /> },
              { path: '/Live-Study-Rooms', element: <LiveStudyRooms /> },
              { path: '/live-study-rooms', element: <LiveStudyRooms /> },
            ],
          },
        ],
      },
    ],
  },
  {
    path: '*',
    element: <MyNotFound />,
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
