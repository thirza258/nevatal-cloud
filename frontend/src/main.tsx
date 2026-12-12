import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { ThemeProvider } from './design-system';
import { ToastProvider } from './components/ui/Toast';
import { AuthProvider } from './context/AuthContext';
import { SystemConfigProvider } from './context/SystemConfigContext';
import { LocaleProvider } from './i18n';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocaleProvider>
      <ThemeProvider>
        <ToastProvider>
          <SystemConfigProvider>
            <AuthProvider>
              <App />
            </AuthProvider>
          </SystemConfigProvider>
        </ToastProvider>
      </ThemeProvider>
    </LocaleProvider>
  </React.StrictMode>
);
