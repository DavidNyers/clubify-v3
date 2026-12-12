import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNativePlatform = () => Capacitor.isNativePlatform();

export async function hapticTap(style: 'light' | 'medium' | 'heavy' = 'light') {
  try {
    if (isNativePlatform()) {
      const map = {
        light: ImpactStyle.Light,
        medium: ImpactStyle.Medium,
        heavy: ImpactStyle.Heavy,
      };
      await Haptics.impact({ style: map[style] });
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(style === 'heavy' ? 28 : style === 'medium' ? 16 : 8);
    }
  } catch {
    // ignore on unsupported devices
  }
}

export async function hapticNotification(type: 'success' | 'error' | 'warning') {
  try {
    if (isNativePlatform()) {
      const map = {
        success: NotificationType.Success,
        error: NotificationType.Error,
        warning: NotificationType.Warning,
      };
      await Haptics.notification({ type: map[type] });
    } else if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(type === 'success' ? [20, 40, 20] : [60, 40, 60]);
    }
  } catch {
    // ignore
  }
}

export async function syncNativeStatusBar(theme: 'dark' | 'light') {
  if (!isNativePlatform()) return;
  try {
    await StatusBar.setStyle({ style: theme === 'dark' ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: theme === 'dark' ? '#07070B' : '#F6F6FB' });
  } catch {
    // ignore
  }
}
