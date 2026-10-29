import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { DashboardLayout } from './layouts/DashboardLayout';

// import { MyDashboard } from './Pages/plateform/dashboardPage/dashboard';
// import { MySchedule } from './components/schedulePage/schedule';
// import { MySettings } from './components/settingsPage/settings';

// import { MyAiRoadmap } from './components/aiRoadmapPage/AIRoadmap';
// import { MyNotes } from './components/notesPage/Notes';
// import { MyLiveStudyRooms } from './components/liveStudyRoomsPage/LiveStudyRooms';
// import { MySOCFail2ban } from './components/socFail2banPage/SOC_and_Fail2ban';
// import { MyAccess } from './components/accessPage/Access';
// import { MyProfileFriends } from './components/profileFriendsPage/Profile_Friends';
// import { MyHelpAndDocumentation } from './components/helpDocumentationPage/help_documentation';
// import { MyNotFound } from './components/notfoundPage/Notfound';

import { MyDashboard } from './Pages/platform/dashboardPage/dashboard';
import { MySchedule } from './Pages/platform/schedulePage/schedule';
import { MySettings } from './Pages/platform/settingsPage/settings';
import { MyAiRoadmap } from './Pages/study/aiRoadmapPage/AIRoadmap';
import { MyNotes } from './Pages/study/notesPage/Notes';
import { MyLiveStudyRooms } from './Pages/chat/liveStudyRoomsPage/LiveStudyRooms';
import { MySOCFail2ban } from './Pages/unassigned/socFail2banPage/SOC_and_Fail2ban';
import { MyAccess } from './Pages/unassigned/accessPage/Access';
import { MyProfileFriends } from './Pages/unassigned/profileFriendsPage/Profile_Friends';
import { MyHelpAndDocumentation } from './Pages/unassigned/helpDocumentationPage/help_documentation';
import { MyNotFound } from './Pages/unassigned/notfoundPage/Notfound';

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
