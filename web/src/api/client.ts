import axios from 'axios';

const API_URL = 'https://d79c6d70d35b51bc-120-32-148-241.serveousercontent.com/api';

const client = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// 添加请求拦截器，自动携带 token
client.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export default client;
