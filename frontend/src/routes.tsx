import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Login from './pages/Login';
import HomePage from './pages/Home';
import Signup from './pages/Signup';
import QuizSelectionPage from './pages/QuizSelectionPage';
import ProtectedRoute from './components/ProtectedRoute';
import QuizPage from './pages/QuizPage';


const AppRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/select" element={<QuizSelectionPage />} />
      <Route path="/quiz/:topic" element={<QuizPage />} />
    </Routes>
  );
};

export default AppRoutes;
