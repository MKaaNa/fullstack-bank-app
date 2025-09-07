import React from 'react';
import axios from 'axios';
import ReactDOM from 'react-dom/client'; // 'react-dom/client' içeri aktarılır
import AppRouter from './router/AppRouter';
import { Provider } from 'react-redux';
import store from './store/store';
import 'bootstrap/dist/css/bootstrap.min.css';
import './css/main.scss';

// Send the staff member's token with every API request.
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('user_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const rootElement = document.getElementById('root');

const root = ReactDOM.createRoot(rootElement);
root.render(
    <Provider store={store}>
        <AppRouter />
    </Provider>
);
