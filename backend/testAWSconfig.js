// Load environment variables from .env file
require('dotenv').config();

const express = require('express');
const AWS = require('aws-sdk');
const bodyParser = require('body-parser');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const app = express();
const port = 4000;


AWS.config.update({
    region: process.env.AWS_REGION || 'ap-south-1',
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
});

const dynamoDB = new AWS.DynamoDB.DocumentClient();

app.use(bodyParser.json());

app.get('/', (req, res) => {
    res.send('Hello World!');
});

app.post('/signup', async (req, res) => {
    const { email, password } = req.body;

    const hashedPassword = await bcrypt.hash(password, 10);

    const params = {
        TableName: 'Users',
        Item: {
            email: email,
            password: hashedPassword, 
        },
    };

    try {
        await dynamoDB.put(params).promise();
        res.json({ message: 'User registered successfully' });
    } catch (err) {
        console.error(err);
        res.status(400).json({ message: 'User registration failed' });
    }
});

app.post('/signin', async (req, res) => {
    const { email, password } = req.body;

    const params = {
        TableName: 'Users',
        Key: {
            email: email,
        },
    };

    try {
        const data = await dynamoDB.get(params).promise();

        if (!data.Item) {
            return res.status(400).json({ message: 'User not found' });
        }

        const isValidPassword = await bcrypt.compare(password, data.Item.password);
        if (!isValidPassword) {
            return res.status(400).json({ message: 'Invalid password' });
        }

        const token = jwt.sign({ email: email }, process.env.JWT_SECRET, { expiresIn: '1h' });

        res.json({
            message: 'Authentication successful',
            token: token,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: 'Authentication failed' });
    }
});

const authenticateToken = (req, res, next) => {
    const token = req.headers['authorization'] && req.headers['authorization'].split(' ')[1];

    if (!token) return res.sendStatus(401);

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

app.get('/users', authenticateToken, async (req, res) => {
    try {
        const params = {
            TableName: 'Users', 
        };

        const data = await dynamoDB.scan(params).promise();
        res.json(data);
    } catch (error) {
        console.error("Error fetching users:", error);
        res.status(500).send('Internal Server Error');
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
    console.log('AWS Region:', process.env.AWS_REGION);
});
