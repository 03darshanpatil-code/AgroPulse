import { useTranslation } from 'react-i18next';
import { ServiceError } from '../services/storage';

/**
 * Returns the translated message for a failed sign-in attempt.
 *
 * Authentication failures get a specific message. Other failures get a
 * message that tells the user whether the server could not be reached, or
 * that something went wrong on the server. The raw server error is never
 * shown to the user.
 */
export function useAuthErrorText(): (caught: unknown) => string {
  const { t } = useTranslation();

  return (caught: unknown): string => {
    if (caught instanceof ServiceError) {
      switch (caught.code) {
        case 'invalidCredentials':
          return t('errors.invalidCredentials');
        case 'accountInactive':
          return t('errors.accountInactive');
        case 'network':
          return t('errors.network');
        case 'unauthorized':
          return t('errors.unauthorized');
        default:
          return t('errors.generic');
      }
    }
    return t('errors.generic');
  };
}
