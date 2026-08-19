import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Home.css';

const HomePage: React.FC = () => {
  const navigate = useNavigate();

  const isAuthenticated = !!localStorage.getItem('token'); 

  const handleStartQuiz = () => {
    if (isAuthenticated) {
      navigate('/select'); 
    } else {
      navigate('/select'); 
    }
  };


  return (
    <div className="home-container">
      

      <h1>Welcome to the Quiz Game!</h1>
      

      <p>Challenge your knowledge and compete with others!</p>
      <button onClick={handleStartQuiz} className="start-quiz-button">
        Start Quiz
      </button>
      <div className="features">
        <h2>Features</h2>
        <ul>
          <li>Play with friends or random players</li>
          <li>Compete in different quiz categories</li>
          <li>Enjoy a user-friendly interface</li>
        </ul>
      </div>
    </div>
  );
};

export default HomePage;
