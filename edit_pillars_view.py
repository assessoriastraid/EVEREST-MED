import re

with open('src/components/PillarsView.tsx', 'r') as f:
    content = f.read()

# Replace import
content = content.replace("import { SUBJECTS_PILLARS_DATA, SubjectInfo } from '../data/subjectPillarsData';", "import { SubjectInfo, SubjectLevel } from '../data/subjectPillarsData';\nimport { useSubjectPillars } from '../hooks/useSubjectPillars';\nimport { Plus, Edit2, Check, X, Trash2 } from 'lucide-react';")

# Replace inside component
hook_call = """  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('biologia');"""
hook_call_new = """  const { pillarsData, savePillars } = useSubjectPillars();
  const SUBJECTS_PILLARS_DATA = pillarsData;
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('biologia');
  
  // EDIT STATE
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editingLevels, setEditingLevels] = useState<SubjectLevel[]>([]);
  const [editingTitle, setEditingTitle] = useState('');
"""
content = content.replace(hook_call, hook_call_new)

with open('src/components/PillarsView.tsx', 'w') as f:
    f.write(content)
