const AWS = require('aws-sdk');
const dynamoDB = new AWS.DynamoDB.DocumentClient();
const TABLE_NAME = 'Users'; 


const createUser = async (userData) => {
  const params = {
    TableName: TABLE_NAME,
    Item: userData,
  };
  await dynamoDB.put(params).promise();
  return userData;
};


const getUserByEmail = async (email) => {
  const params = {
    TableName: TABLE_NAME,
    Key: { email },
  };
  const result = await dynamoDB.get(params).promise();
  return result.Item;
};

module.exports = { createUser, getUserByEmail };
