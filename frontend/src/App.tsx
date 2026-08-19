// App.tsx
import React from 'react';
import { BrowserRouter as Router } from 'react-router-dom';
import Header from './components/Header'; 
import Footer from './components/Footer'; 
import AppRoutes from './routes'; 
import '../src/components/styles.css'
import '../src/styles/App.css'
import '../src/styles/Home.css'

const App: React.FC = () => {
  return (
    <Router>
      <Header />
      <AppRoutes />
      <Footer /> 
    </Router>
  );
};

export default App;
