require('dotenv').config();
const { Server } = require('socket.io');
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000", 
    methods: ["GET", "POST"]
  }
});

const cors = require('cors');
const PORT = 4000;
const bodyParser = require('body-parser');
const AWS = require('aws-sdk');
const dynamoDB = require('./config/dbConfig'); 
const jwt = require('jsonwebtoken');


app.use(cors());
app.use(bodyParser.json());

app.post('/api/auth/signup', async (req, res) => {
    const { username, email, password, phoneNumber } = req.body;

    // Basic validation
    if (!username || !email || !password || !phoneNumber) {
        return res.status(400).json({ message: 'All fields are required.' });
    }

    const params = {
        TableName: 'Users',
        Item: {
            username,
            email,
            password, 
            phoneNumber,
        },
    };

    try {
        await dynamoDB.put(params).promise();
        res.status(201).json({ message: 'User created successfully.' });
    } catch (error) {
        console.error('Error saving to DynamoDB:', error);
        res.status(500).json({ message: 'Failed to register user.' });
    }
});


app.post('/api/auth/login', async (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
  }

  const params = {
      TableName: 'Users',
      Key: {
          username: identifier,
      },
  };

  try {
      const result = await dynamoDB.get(params).promise();
      const user = result.Item;

      if (!user) {
          return res.status(401).json({ message: 'Invalid credentials' });
      }

      if (user.password !== password) { 
          return res.status(401).json({ message: 'Invalid credentials' });
      }

      res.status(200).json({ message: 'Login successful!' });
  } catch (error) {
      console.error('Error during login:', error);
      res.status(500).json({ message: 'Failed to log in user.' });
  }
});



let rooms = {}; 
let quizStarted = {};
let selectedTopics = {};

const topics = {
  general_knowledge: [
    { question: 'What is the capital of France?', options: ['Paris', 'London', 'Berlin', 'Madrid'], answer: 'Paris' },
    { question: 'Who wrote "Hamlet"?', options: ['Shakespeare', 'Dickens', 'Tolstoy', 'Hemingway'], answer: 'Shakespeare' },
    { question: 'Which planet is known as the Red Planet?', options: ['Earth', 'Venus', 'Mars', 'Jupiter'], answer: 'Mars' },
    { question: 'What is the largest ocean on Earth?', options: ['Atlantic', 'Pacific', 'Indian', 'Arctic'], answer: 'Pacific' },
    { question: 'Who was the first man to walk on the moon?', options: ['Neil Armstrong', 'Buzz Aldrin', 'Yuri Gagarin', 'John Glenn'], answer: 'Neil Armstrong' },
    { question: 'Which country is home to the Great Barrier Reef?', options: ['Australia', 'New Zealand', 'Fiji', 'Indonesia'], answer: 'Australia' },
    { question: 'In which city is the Statue of Liberty located?', options: ['New York', 'Washington, D.C.', 'Chicago', 'Los Angeles'], answer: 'New York' },
    { question: 'What is the currency of Japan?', options: ['Yen', 'Won', 'Dollar', 'Pound'], answer: 'Yen' },
    { question: 'Who painted the Mona Lisa?', options: ['Leonardo da Vinci', 'Michelangelo', 'Vincent van Gogh', 'Pablo Picasso'], answer: 'Leonardo da Vinci' },
    { question: 'Which planet is closest to the sun?', options: ['Mercury', 'Venus', 'Earth', 'Mars'], answer: 'Mercury' },
    { question: 'What is the tallest mountain in the world?', options: ['K2', 'Kangchenjunga', 'Mount Everest', 'Lhotse'], answer: 'Mount Everest' },
    { question: 'Who discovered penicillin?', options: ['Alexander Fleming', 'Marie Curie', 'Isaac Newton', 'Albert Einstein'], answer: 'Alexander Fleming' },
    { question: 'In which year did World War II end?', options: ['1945', '1939', '1918', '1941'], answer: '1945' },
    { question: 'What is the hardest natural substance on Earth?', options: ['Diamond', 'Gold', 'Iron', 'Platinum'], answer: 'Diamond' },
    { question: 'Which country is known as the Land of the Rising Sun?', options: ['China', 'South Korea', 'Japan', 'Thailand'], answer: 'Japan' },
    { question: 'What is the longest river in the world?', options: ['Nile', 'Amazon', 'Yangtze', 'Mississippi'], answer: 'Nile' },
    { question: 'What does the acronym NASA stand for?', options: ['National Aeronautics and Space Administration', 'North American Space Agency', 'National Aerospace and Science Administration', 'North Atlantic Space Agency'], answer: 'National Aeronautics and Space Administration' },
    { question: 'Who invented the telephone?', options: ['Alexander Graham Bell', 'Thomas Edison', 'Nikola Tesla', 'Guglielmo Marconi'], answer: 'Alexander Graham Bell' },
    { question: 'What is the capital city of Canada?', options: ['Toronto', 'Vancouver', 'Montreal', 'Ottawa'], answer: 'Ottawa' },
    { question: 'Which element is represented by the symbol "O"?', options: ['Oxygen', 'Gold', 'Osmium', 'Oganesson'], answer: 'Oxygen' },
  ],
  maths: [
    { question: 'What is 2 + 2?', options: ['3', '4', '5', '6'], answer: '4' },
    { question: 'What is the square root of 16?', options: ['2', '3', '4', '5'], answer: '4' },
    { question: 'What is 10 divided by 2?', options: ['3', '5', '7', '10'], answer: '5' },
    { question: 'What is the value of Pi?', options: ['3.14', '3.15', '3.13', '3.12'], answer: '3.14' },
    { question: 'What is 7 x 8?', options: ['56', '54', '64', '48'], answer: '56' },
    { question: 'What is the perimeter of a rectangle with length 10 and width 5?', options: ['30', '40', '25', '20'], answer: '30' },
    { question: 'What is the area of a circle with radius 3?', options: ['9π', '6π', '3π', 'π'], answer: '9π' },
    { question: 'What is 9 to the power of 2?', options: ['81', '18', '27', '72'], answer: '81' },
    { question: 'What is the cube root of 27?', options: ['3', '9', '4', '7'], answer: '3' },
    { question: 'What is the factorial of 5?', options: ['120', '24', '60', '150'], answer: '120' },
    { question: 'What is 25% of 200?', options: ['50', '40', '45', '60'], answer: '50' },
    { question: 'What is the result of 12 ÷ 4?', options: ['3', '4', '5', '6'], answer: '3' },
    { question: 'If a triangle has two sides of 3 and 4, what is the hypotenuse?', options: ['5', '7', '6', '4'], answer: '5' },
    { question: 'What is the derivative of x²?', options: ['2x', 'x', 'x²', '3x'], answer: '2x' },
    { question: 'Solve: 3x + 5 = 14. What is x?', options: ['3', '2', '4', '5'], answer: '3' },
    { question: 'What is the sum of angles in a triangle?', options: ['180°', '90°', '360°', '270°'], answer: '180°' },
    { question: 'What is the next prime number after 7?', options: ['11', '9', '10', '8'], answer: '11' },
    { question: 'What is the value of 3 factorial (3!)?', options: ['6', '9', '3', '5'], answer: '6' },
    { question: 'What is 15 squared?', options: ['225', '150', '125', '250'], answer: '225' },
    { question: 'What is the volume of a cube with side length 4?', options: ['64', '16', '32', '48'], answer: '64' },
  ],
  physics: [
    { question: 'What is the speed of light?', options: ['300,000 km/s', '150,000 km/s', '400,000 km/s', '250,000 km/s'], answer: '300,000 km/s' },
    { question: 'Who formulated the theory of relativity?', options: ['Isaac Newton', 'Albert Einstein', 'Galileo Galilei', 'Nikola Tesla'], answer: 'Albert Einstein' },
    { question: 'What is Newton’s First Law of Motion?', options: ['An object in motion stays in motion', 'For every action there is an equal and opposite reaction', 'Energy cannot be created or destroyed', 'The rate of change of momentum is proportional to the applied force'], answer: 'An object in motion stays in motion' },
    { question: 'What is the unit of force?', options: ['Newton', 'Pascal', 'Joule', 'Watt'], answer: 'Newton' },
    { question: 'Which planet has the most gravity?', options: ['Jupiter', 'Earth', 'Saturn', 'Mars'], answer: 'Jupiter' },
    { question: 'What is the symbol for gold in the periodic table?', options: ['Au', 'Ag', 'Hg', 'Pt'], answer: 'Au' },
    { question: 'What is the SI unit of electric current?', options: ['Ampere', 'Volt', 'Ohm', 'Watt'], answer: 'Ampere' },
    { question: 'What is the boiling point of water?', options: ['100°C', '50°C', '150°C', '200°C'], answer: '100°C' },
    { question: 'What is the acceleration due to gravity on Earth?', options: ['9.8 m/s²', '8.9 m/s²', '9.1 m/s²', '10 m/s²'], answer: '9.8 m/s²' },
    { question: 'Who discovered the electron?', options: ['J.J. Thomson', 'Rutherford', 'Bohr', 'Faraday'], answer: 'J.J. Thomson' },
    { question: 'What is the charge of an electron?', options: ['Negative', 'Positive', 'Neutral', 'Depends on the atom'], answer: 'Negative' },
    { question: 'Which phenomenon explains the rainbow?', options: ['Refraction', 'Diffraction', 'Reflection', 'Interference'], answer: 'Refraction' },
    { question: 'What is the study of motion called?', options: ['Kinetics', 'Dynamics', 'Statics', 'Electrodynamics'], answer: 'Kinetics' },
    { question: 'What is the SI unit of frequency?', options: ['Hertz', 'Joule', 'Newton', 'Ohm'], answer: 'Hertz' },
    { question: 'Who discovered radioactivity?', options: ['Henri Becquerel', 'Marie Curie', 'Albert Einstein', 'Isaac Newton'], answer: 'Henri Becquerel' },
    { question: 'What is the first element on the periodic table?', options: ['Hydrogen', 'Helium', 'Oxygen', 'Nitrogen'], answer: 'Hydrogen' },
    { question: 'What is the symbol for the element iron?', options: ['Fe', 'Ir', 'In', 'I'], answer: 'Fe' },
    { question: 'What is the unit of power?', options: ['Watt', 'Newton', 'Volt', 'Ampere'], answer: 'Watt' },
    { question: 'Which law states that energy cannot be created or destroyed?', options: ['Law of Conservation of Energy', 'Newton’s First Law', 'Einstein’s Theory of Relativity', 'Law of Thermodynamics'], answer: 'Law of Conservation of Energy' },
    { question: 'What is the name of the force that keeps planets in orbit around the Sun?', options: ['Gravitational force', 'Electromagnetic force', 'Nuclear force', 'Frictional force'], answer: 'Gravitational force' },
  ],
  biology: [
    { question: 'What is the powerhouse of the cell?', options: ['Nucleus', 'Mitochondria', 'Ribosome', 'Chloroplast'], answer: 'Mitochondria' },
    { question: 'What is the human body’s largest organ?', options: ['Liver', 'Heart', 'Skin', 'Lungs'], answer: 'Skin' },
    { question: 'What is the process of converting food into energy called?', options: ['Metabolism', 'Respiration', 'Photosynthesis', 'Fermentation'], answer: 'Metabolism' },
    { question: 'What is the primary pigment used in photosynthesis?', options: ['Chlorophyll', 'Hemoglobin', 'Melanin', 'Keratin'], answer: 'Chlorophyll' },
    { question: 'How many bones are in the human body?', options: ['206', '210', '250', '180'], answer: '206' },
    { question: 'What is the basic unit of life?', options: ['Cell', 'Tissue', 'Organ', 'Organism'], answer: 'Cell' },
    { question: 'What part of the cell contains genetic information?', options: ['Nucleus', 'Cytoplasm', 'Membrane', 'Ribosome'], answer: 'Nucleus' },
    { question: 'What is the process by which plants make food?', options: ['Photosynthesis', 'Respiration', 'Fermentation', 'Osmosis'], answer: 'Photosynthesis' },
    { question: 'Which vitamin is produced by the skin when exposed to sunlight?', options: ['Vitamin D', 'Vitamin A', 'Vitamin C', 'Vitamin B'], answer: 'Vitamin D' },
    { question: 'Which blood type is known as the universal donor?', options: ['O-', 'A', 'B', 'AB+'], answer: 'O-' },
    { question: 'What type of blood cells fight infection?', options: ['White blood cells', 'Red blood cells', 'Platelets', 'Plasma cells'], answer: 'White blood cells' },
    { question: 'What is the term for animals that eat both plants and animals?', options: ['Omnivores', 'Herbivores', 'Carnivores', 'Detritivores'], answer: 'Omnivores' },
    { question: 'What is the name of the fluid that surrounds and protects the brain?', options: ['Cerebrospinal fluid', 'Blood', 'Plasma', 'Lymph'], answer: 'Cerebrospinal fluid' },
    { question: 'How many chambers does the human heart have?', options: ['4', '2', '6', '3'], answer: '4' },
    { question: 'What is the most abundant gas in the Earth’s atmosphere?', options: ['Nitrogen', 'Oxygen', 'Carbon Dioxide', 'Hydrogen'], answer: 'Nitrogen' },
    { question: 'What is the process of cell division called?', options: ['Mitosis', 'Meiosis', 'Fission', 'Budding'], answer: 'Mitosis' },
    { question: 'Which blood cells carry oxygen?', options: ['Red blood cells', 'White blood cells', 'Platelets', 'Plasma cells'], answer: 'Red blood cells' },
    { question: 'What is the smallest unit of matter?', options: ['Atom', 'Molecule', 'Electron', 'Proton'], answer: 'Atom' },
    { question: 'What part of the plant conducts photosynthesis?', options: ['Leaves', 'Roots', 'Stem', 'Flower'], answer: 'Leaves' },
    { question: 'What is the male part of a flower?', options: ['Stamen', 'Pistil', 'Sepal', 'Petal'], answer: 'Stamen' },
  ],
  chemistry: [
    { question: 'What is the chemical symbol for water?', options: ['H2O', 'O2', 'CO2', 'NaCl'], answer: 'H2O' },
    { question: 'What is the pH level of pure water?', options: ['7', '1', '5', '9'], answer: '7' },
    { question: 'Which element is known as the "King of Chemicals"?', options: ['Sulfur', 'Oxygen', 'Hydrogen', 'Chlorine'], answer: 'Sulfur' },
    { question: 'What gas is released during photosynthesis?', options: ['Oxygen', 'Carbon Dioxide', 'Nitrogen', 'Hydrogen'], answer: 'Oxygen' },
    { question: 'What is the chemical symbol for gold?', options: ['Au', 'Ag', 'Fe', 'Pb'], answer: 'Au' },
    { question: 'What is the chemical formula for table salt?', options: ['NaCl', 'KCl', 'NaOH', 'HCl'], answer: 'NaCl' },
    { question: 'Who is known as the father of modern chemistry?', options: ['Antoine Lavoisier', 'Marie Curie', 'Dmitri Mendeleev', 'Isaac Newton'], answer: 'Antoine Lavoisier' },
    { question: 'What is the atomic number of carbon?', options: ['6', '12', '14', '8'], answer: '6' },
    { question: 'What is the main gas found in the air we breathe?', options: ['Nitrogen', 'Oxygen', 'Carbon Dioxide', 'Hydrogen'], answer: 'Nitrogen' },
    { question: 'Which element is used in pencils?', options: ['Graphite', 'Carbon', 'Lead', 'Zinc'], answer: 'Graphite' },
    { question: 'What is the chemical formula for carbon dioxide?', options: ['CO2', 'CO', 'O2', 'H2O'], answer: 'CO2' },
    { question: 'What is the name given to substances that speed up chemical reactions?', options: ['Catalysts', 'Enzymes', 'Reactants', 'Products'], answer: 'Catalysts' },
    { question: 'Which element has the highest atomic number?', options: ['Uranium', 'Hydrogen', 'Oxygen', 'Lithium'], answer: 'Uranium' },
    { question: 'What is the chemical symbol for sodium?', options: ['Na', 'K', 'S', 'C'], answer: 'Na' },
    { question: 'Which gas is responsible for global warming?', options: ['Carbon Dioxide', 'Oxygen', 'Nitrogen', 'Hydrogen'], answer: 'Carbon Dioxide' },
    { question: 'What is the process of converting a solid directly into a gas?', options: ['Sublimation', 'Evaporation', 'Condensation', 'Melting'], answer: 'Sublimation' },
    { question: 'Which element is a liquid at room temperature?', options: ['Mercury', 'Iron', 'Gold', 'Sodium'], answer: 'Mercury' },
    { question: 'What is the hardest natural substance?', options: ['Diamond', 'Gold', 'Silver', 'Iron'], answer: 'Diamond' },
    { question: 'What type of bond involves the sharing of electrons?', options: ['Covalent', 'Ionic', 'Metallic', 'Hydrogen'], answer: 'Covalent' },
    { question: 'What is the name for a solution with a pH less than 7?', options: ['Acid', 'Base', 'Neutral', 'Buffer'], answer: 'Acid' },
  ],
};
const currentQuestions = {};
const currentQuestionIndex = {}; 

const getQuestionsByTopic = (topic) => topics[topic] || topics.general_knowledge;

const shuffleArray = (array) => array.sort(() => Math.random() - 0.5);

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  socket.on('JoinQuiz', (topic) => {
    let room = Object.keys(rooms).find((room) => rooms[room].length === 1);

    if (!room) {
      room = `room-${socket.id}`;
      rooms[room] = [];
    }

    rooms[room].push(socket);
    selectedTopics[socket.id] = topic; 
    socket.join(room);
    console.log(`User ${socket.id} joined ${room} with topic ${topic}`);

    if (rooms[room].length === 2) {
      quizStarted[room] = false;
      io.to(room).emit('waiting', 'Get ready! Starting in 3 seconds...');
      let countdown = 3;

      const countdownInterval = setInterval(() => {
        countdown--;
        io.to(room).emit('startTimer', countdown);
        if (countdown <= 0) {
          clearInterval(countdownInterval);
          quizStarted[room] = true; 

          rooms[room].forEach((userSocket) => {
            const userQuestions = getQuestionsByTopic(selectedTopics[userSocket.id]);
            shuffleArray(userQuestions); 
            currentQuestions[userSocket.id] = userQuestions; 
            currentQuestionIndex[userSocket.id] = 0; 
            userSocket.emit('startQuiz', userQuestions[0]); 
          });
        }
      }, 1000);
    }
  });

  socket.on('answer', (answer) => {
    const room = Object.keys(rooms).find((r) => rooms[r].includes(socket));
    if (!room || !quizStarted[room]) return;

    const userQuestions = currentQuestions[socket.id];
    const index = currentQuestionIndex[socket.id]; 
    const currentQuestion = userQuestions[index]; 
    const correctAnswer = currentQuestion.answer; 

    if (answer === correctAnswer) {
        socket.emit('winner', 'You are the winner! 🎉');

        const opponent = rooms[room].find((user) => user !== socket);
        if (opponent) {
            console.log(`Notifying loser: ${opponent.id}`);
            opponent.emit('loser', 'Sorry! Your opponent answered correctly. You lose!');
            opponent.emit('endQuiz', 'Game over. You lost!'); 
        } else {
            console.error('Opponent not found');
        }

        rooms[room].forEach((userSocket) => {
            userSocket.emit('endQuiz', `Quiz Over! ${socket.id} won!`);
        });

        cleanupRoom(room);
    } else {
        socket.emit('wrongAnswer', 'Wrong answer! Try again.');

        currentQuestionIndex[socket.id]++;
        if (currentQuestionIndex[socket.id] < userQuestions.length) {
            socket.emit('startQuiz', userQuestions[currentQuestionIndex[socket.id]]);
        } else {
            socket.emit('endQuiz', 'You have exhausted all questions. Game Over!');
            
            const opponent = rooms[room].find((user) => user !== socket);
            if (opponent) {
                opponent.emit('winner', 'Your opponent has run out of questions. You are the winner!'); 
                opponent.emit('endQuiz', 'Quiz Over! Your opponent has no more questions.'); 
            }

            cleanupRoom(room);
        }
    }
});

  const cleanupRoom = (room) => {
    delete rooms[room];
    delete quizStarted[room];
    for (const user of rooms[room] || []) {
      delete selectedTopics[user.id];
      delete currentQuestions[user.id];
      delete currentQuestionIndex[user.id];
    }
  };

  socket.on('loser', (message) => {
    alert(message);
  });
  
  socket.on('winner', (message) => {
    alert(message);
  });
  
  socket.on('endQuiz', (message) => {
    alert(message); 
  });
  

  socket.on('leaveQuiz', () => {
    const room = Object.keys(rooms).find((r) => rooms[r].includes(socket));
    if (room) {
      rooms[room] = rooms[room].filter((user) => user !== socket);
      if (rooms[room].length === 0) {
        cleanupRoom(room);
      }
    }
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);

    const room = Object.keys(rooms).find((r) => rooms[r].includes(socket));
    if (room) {
      const remainingUser = rooms[room].find((user) => user !== socket);
      if (remainingUser) {
        remainingUser.emit('winner', 'Your opponent left the game. You are the winner!'); 
        remainingUser.emit('endQuiz', 'Quiz Over! Your opponent left.'); 
      }
      rooms[room] = rooms[room].filter((user) => user !== socket);
      if (rooms[room].length === 0) {
        cleanupRoom(room);
      }
    }
  });
});




server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`);
});
