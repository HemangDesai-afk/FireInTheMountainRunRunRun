import React, { useEffect } from 'react';

const NotificationBar = ({ isVisible, message, type, onClose }) => {
  // Auto-dismiss timer based on type
  useEffect(() => {
    if (isVisible) {
      const dismissTime = type === 'success' ? 3000 : 5000; // 3s for success, 5s for error
      const timer = setTimeout(() => {
        onClose();
      }, dismissTime);
      
      return () => clearTimeout(timer);
    }
  }, [isVisible, type, onClose]);

  if (!isVisible) return null;

  const notificationClass = type === 'success' ? 'notification-success' : 'notification-error';

  return (
    <div className={`notification-bar ${notificationClass}`}>
      <span>{message}</span>
    </div>
  );
};

export default NotificationBar;
