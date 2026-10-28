import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { DashboardLayout } from './layouts/DashboardLayout';

import { MyDashboard } from './components/dashboardPage/dashboard';
import { MySchedule } from './components/schedulePage/schedule';
import { MySettings } from './components/settingsPage/settings';

import { MyAiRoadmap } from './components/aiRoadmapPage/AIRoadmap';
import { MyNotes } from './components/notesPage/Notes';
import { MyLiveStudyRooms } from './components/liveStudyRoomsPage/LiveStudyRooms';
import { MySOCFail2ban } from './components/socFail2banPage/SOC_and_Fail2ban';
import { MyAccess } from './components/accessPage/Access';
import { MyProfileFriends } from './components/profileFriendsPage/Profile_Friends';
import { MyHelpAndDocumentation } from './components/helpDocumentationPage/help_documentation';
import { MyNotFound } from './components/notfoundPage/Notfound';

const router = createBrowserRouter([
  {
    element: <DashboardLayout />,
    children: [
      { path: '/', element: <MyDashboard /> },
      { path: '/schedule', element: <MySchedule /> },
      { path: '/settings', element: <MySettings /> },

      { path: '/ai-roadmap', element: <MyAiRoadmap /> },
      { path: '/notes', element: <MyNotes /> },
      { path: '/help-and-documentation', element: <MyHelpAndDocumentation /> },
      { path: '/Live-Study-Rooms', element: <MyLiveStudyRooms /> },
      { path: '/live-study-rooms', element: <MyLiveStudyRooms /> },
      { path: '/SOC-Fail2ban', element: <MySOCFail2ban /> },
      { path: '/soc-fail2ban', element: <MySOCFail2ban /> },
      { path: '/Access', element: <MyAccess /> },
      { path: '/access', element: <MyAccess /> },
      { path: '/Profile-Friends', element: <MyProfileFriends /> },
      { path: '/profile-friends', element: <MyProfileFriends /> },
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
