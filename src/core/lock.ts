import * as Keychain from 'react-native-keychain';

/** PIN and fingerprint of the app lock, in the device keystore. Nothing leaves the phone. */
const PIN = 'com.farmx.vet.pin';
const BIOMETRIC = 'com.farmx.vet.biometric';

export interface PromptCopy {
  title: string;
  subtitle?: string;
  cancel: string;
}

export const savePin = async (pin: string) => {
  await Keychain.setGenericPassword('pin', pin, {service: PIN, accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY});
};

export const checkPin = async (pin: string) => {
  const saved = await Keychain.getGenericPassword({service: PIN});
  return !!saved && saved.password === pin;
};

/** False when the PIN is gone (restored phone, cleared keystore): the lock must then be set up again. */
export const hasPin = async () => {
  try {
    return !!(await Keychain.getGenericPassword({service: PIN}));
  } catch {
    return false;
  }
};

export const canUseBiometrics = async () => {
  try {
    return !!(await Keychain.getSupportedBiometryType());
  } catch {
    return false;
  }
};

/** True only when the phone itself confirmed the person. */
export const askBiometrics = async (prompt: PromptCopy) => {
  try {
    return !!(await Keychain.getGenericPassword({
      service: BIOMETRIC,
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
      authenticationPrompt: prompt,
    }));
  } catch {
    return false;
  }
};

/** Writing the protected entry shows the phone's own prompt, so this also proves the person. */
export const enableBiometrics = async (prompt: PromptCopy) => {
  try {
    await Keychain.setGenericPassword('biometric', String(Date.now()), {
      service: BIOMETRIC,
      accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
      accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      authenticationPrompt: prompt,
    });
    return await askBiometrics(prompt);
  } catch {
    return false;
  }
};

export const clearLock = async () => {
  await Promise.all([Keychain.resetGenericPassword({service: PIN}), Keychain.resetGenericPassword({service: BIOMETRIC})]).catch(() => undefined);
};
