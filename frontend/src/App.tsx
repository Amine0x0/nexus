import {NoteTakerPage} from './pages/NoteTaker';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import './App.css'

function App() {
  return (
      <BrowserRouter>
        <Routes>
          <Route path="/notetaker" element={<NoteTakerPage />} />
          <Route path="/" element={<Navigate to="/notetaker" replace />} />
        </Routes>
      </BrowserRouter>
    );
}

export default App
