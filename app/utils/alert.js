import { Alert, Platform } from 'react-native';

export const showAlert = (title, message, buttons = []) => {
  if (Platform.OS === 'web') {
    // Basic web alert doesn't support complex buttons easily without custom UI
    // So we just show a simple alert. If it's a confirmation, we use window.confirm
    if (buttons && buttons.length > 1) {
      // Find the confirm/destructive button
      const confirmButton = buttons.find(b => b.style === 'destructive' || b.text !== 'Cancel');
      const isConfirmed = window.confirm(`${title}\n\n${message}`);
      if (isConfirmed && confirmButton && confirmButton.onPress) {
        confirmButton.onPress();
      } else {
        const cancelButton = buttons.find(b => b.style === 'cancel' || b.text === 'Cancel');
        if (cancelButton && cancelButton.onPress) cancelButton.onPress();
      }
    } else {
      window.alert(`${title ? title + ': ' : ''}${message}`);
      if (buttons && buttons.length === 1 && buttons[0].onPress) {
        buttons[0].onPress();
      }
    }
  } else {
    Alert.alert(title, message, buttons);
  }
};
