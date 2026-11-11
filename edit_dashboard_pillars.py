import re

with open('src/components/StudyDashboard.tsx', 'r') as f:
    content = f.read()

# Add hook import
content = content.replace("import { SUBJECTS_PILLARS_DATA } from '../data/subjectPillarsData';", "import { useSubjectPillars } from '../hooks/useSubjectPillars';")

# Add hook call in component
hook_call = """  // Daily Questions Counter State & History Map"""
hook_call_new = """  const { pillarsData: SUBJECTS_PILLARS_DATA } = useSubjectPillars();
  // Daily Questions Counter State & History Map"""
content = content.replace(hook_call, hook_call_new)

with open('src/components/StudyDashboard.tsx', 'w') as f:
    f.write(content)
