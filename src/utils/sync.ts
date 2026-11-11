import { useEffect } from 'react';

/**
 * Triggers a global event so all charts and components across the site
 * (StudyDashboard, AnalyticsView, QuestionsTracker, Flashcards, SubjectTracker)
 * reload their storage data and stay 100% synchronized in real time.
 */
export function notifyGlobalDataUpdate() {
  try {
    window.dispatchEvent(new CustomEvent('everest_data_updated'));
  } catch (e) {
    console.error('Failed to dispatch global sync event:', e);
  }
}

/**
 * Custom React hook to listen for real-time data sync updates
 */
export function useGlobalSync(callback: () => void) {
  useEffect(() => {
    const handler = () => {
      callback();
    };
    window.addEventListener('everest_data_updated', handler);
    return () => {
      window.removeEventListener('everest_data_updated', handler);
    };
  }, [callback]);
}
