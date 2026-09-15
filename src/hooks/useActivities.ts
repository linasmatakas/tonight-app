import { useContext } from 'react';
import { ActivitiesContext } from '../context/activitiesContextDef';

export const useActivities = () => {
  const context = useContext(ActivitiesContext);
  if (!context) {
    throw new Error('useActivities must be used within an ActivitiesProvider');
  }
  return context;
};
