import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/QuizSelectionPage.css';

const QuizSelectionPage: React.FC = () => {
  const navigate = useNavigate();

  const handleTopicClick = (topic: string) => {
    navigate(`/quiz/${topic}`); 
  };

  const topics = ['Physics', 'Maths', 'Chemistry', 'Biology', 'General Knowledge'];

  return (
    <div className="quiz-selection-container">
      <h1>Select a Quiz Subject</h1>
      <div className="topic-cards">
        {topics.map((topic) => (
          <div
            key={topic}
            className="topic-card"
            onClick={() => handleTopicClick(topic.toLowerCase())} 
          >
            {topic}
          </div>
        ))}
      </div>
    </div>
  );
};

export default QuizSelectionPage;
