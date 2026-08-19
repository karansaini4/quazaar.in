import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import io from 'socket.io-client';
import '../styles/QuizPage.css';

const socket = io('http://127.0.0.1:4000', {
  transports: ['websocket'],
});

const QuizPage: React.FC = () => {
  const [question, setQuestion] = useState<string>('');
  const [options, setOptions] = useState<string[]>([]);
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [quizStarted, setQuizStarted] = useState<boolean>(false);
  const [waitingMessage, setWaitingMessage] = useState<string>('Waiting for another player...');
  const [winner, setWinner] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [timer, setTimer] = useState<number>(0); 

  const { topic } = useParams();

  useEffect(() => {
    socket.emit('JoinQuiz', topic);

    socket.on('startTimer', (countdown: number) => {
      setTimer(countdown);
    });

    socket.on('startQuiz', (data) => {
      setQuestion(data.question);
      setOptions(data.options);
      setQuizStarted(true);
      setWaitingMessage('');
    });

    socket.on('winner', (winnerMessage: string) => {
      setWinner(winnerMessage);
      setQuizStarted(false);
    });

    socket.on('loser', (loserMessage: string) => {
      alert(loserMessage);
      setQuizStarted(false); 
    });

    socket.on('waiting', (msg: string) => {
      setWaitingMessage(msg);
    });

    socket.on('wrongAnswer', (msg: string) => {
      setErrorMessage(msg);
    });

    socket.on('reset', (msg: string) => {
      setWaitingMessage(msg);
      setQuizStarted(false);
      setWinner(null);
      setQuestion('');
      setOptions([]);
      setUserAnswer('');
      setErrorMessage(null);
    });

    return () => {
      socket.off('startQuiz');
      socket.off('startTimer');
      socket.off('winner');
      socket.off('loser'); 
      socket.off('waiting');
      socket.off('wrongAnswer');
      socket.off('reset');
      socket.emit('leaveQuiz');
    };
  }, [topic]);

  const handleAnswerChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setUserAnswer(event.target.value);
  };

  const handleSubmit = () => {
    socket.emit('answer', userAnswer);
  };

  return (
    <div className="quiz-container">
      <h1 className="quiz-title">Quiz Game</h1>
      {winner ? (
        <h2 className="winner-message">{winner}</h2>
      ) : (
        <>
          {quizStarted ? (
            <>
              <p className="question-text">{question}</p>
              <div className="options-container">
                {options.map((option, index) => (
                  <label key={index} className="option-label">
                    <input
                      type="radio"
                      value={option}
                      checked={userAnswer === option}
                      onChange={handleAnswerChange}
                    />
                    {option}
                  </label>
                ))}
              </div>
              <button onClick={handleSubmit} className="submit-btn">
                Submit Answer
              </button>
              {errorMessage && <p className="error-msg">{errorMessage}</p>}
            </>
          ) : (
            <>
              {timer > 0 ? (
                <p className="waiting-message" style={{ fontSize: '3rem' }}>
                  Get ready! Quiz starts in {timer} seconds...
                </p>
              ) : (
                <p className="waiting-message">{waitingMessage}</p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
};

export default QuizPage;
