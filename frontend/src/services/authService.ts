import axios from 'axios';

const API_URL = 'http://localhost:4000/api/auth';

interface AuthData {
  email: string;
  password: string;
}

export const loginUser = async (data: AuthData) => {
  try {
    const response = await axios.post(`${API_URL}/login`, data);
    return response.data.success;
  } catch (error) {
    console.error(error);
    return false;
  }
};

export const signupUser = async (data: AuthData) => {
  try {
    const response = await axios.post(`${API_URL}/signup`, data);
    return response.data.success;
  } catch (error) {
    console.error(error);
    return false;
  }
};
