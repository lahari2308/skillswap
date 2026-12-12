// Skill catalogue. Later: replace with a `skills` table in Supabase.
export const CATEGORIES = ['Programming', 'Design', 'Communication', 'Photography', 'Academics', 'Business']

export const SKILLS = {
  Programming: ['Java', 'Python', 'JavaScript', 'React', 'C++', 'SQL', 'Data Structures'],
  Design: ['UI/UX', 'Figma', 'Graphic Design', 'Video Editing'],
  Communication: ['Public Speaking', 'Content Writing', 'Interview Prep'],
  Photography: ['Portrait Photography', 'Photo Editing', 'Videography'],
  Academics: ['Calculus', 'Physics', 'Statistics', 'Research Writing'],
  Business: ['Marketing', 'Finance Basics', 'Startup Pitching'],
}

export const LEVELS = ['Beginner', 'Intermediate', 'Advanced']
export const ALL_SKILLS = Object.entries(SKILLS).flatMap(([category, list]) => list.map((name) => ({ name, category })))
export const categoryOf = (skill) => ALL_SKILLS.find((s) => s.name === skill)?.category || 'Other'
