import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './chat.css';
import '../../../i18n/config';
import { LiveStudyRooms } from './LiveStudyRoom.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LiveStudyRooms />
  </StrictMode>,
);
