const jwt = require('jsonwebtoken');
const { createUser, getUserByEmail } = require('../models/userModel');
const hashPassword = require('../utils/hashPassword'); 

const JWT_SECRET = 'hZOFR/QhG69u6QrSDBDJIGtwPu0G1gtDfaUQ6FLG';

exports.signup = async (req, res) => {
  const { email, password } = req.body;

  try {
    const hashedPassword = await hashPassword(password);
    const newUser = { email, password: hashedPassword };

    await createUser(newUser);
    res.status(201).json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Signup failed' });
  }
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const user = await getUserByEmail(email);

  if (user && await bcrypt.compare(password, user.password)) {
    const token = jwt.sign({ id: user.email }, JWT_SECRET, { expiresIn: '1h' });
    res.status(200).json({ success: true, token });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
};

