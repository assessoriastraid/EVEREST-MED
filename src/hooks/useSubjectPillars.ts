import { useState, useEffect } from 'react';
import { SUBJECTS_PILLARS_DATA, SubjectInfo } from '../data/subjectPillarsData';

export function useSubjectPillars() {
  const [pillarsData, setPillarsData] = useState<SubjectInfo[]>(() => {
    try {
      const saved = localStorage.getItem('everest_pillars_data');
      return saved ? JSON.parse(saved) : SUBJECTS_PILLARS_DATA;
    } catch (e) {
      return SUBJECTS_PILLARS_DATA;
    }
  });

  const savePillars = (newData: SubjectInfo[]) => {
    setPillarsData(newData);
    try {
      localStorage.setItem('everest_pillars_data', JSON.stringify(newData));
    } catch (e) {
      console.error(e);
    }
  };

  return { pillarsData, savePillars };
}
