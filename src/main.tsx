import React from 'react';
import ReactDOM from 'react-dom/client';
import { createHashRouter, RouterProvider } from 'react-router-dom';
import './styles.css';
import HomePage from './pages/HomePage';
import BuilderPage from './pages/BuilderPage';
import ReviewPage from './pages/ReviewPage';

const router = createHashRouter([
  { path: '/', element: <HomePage /> },
  { path: '/build/:projectId', element: <BuilderPage /> },
  { path: '/review/:projectId', element: <ReviewPage /> },
]);

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
);
