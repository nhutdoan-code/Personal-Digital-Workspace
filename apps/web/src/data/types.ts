export type Visibility = 'public' | 'draft' | 'private'

export type ProjectStatus = 'active' | 'completed' | 'archived' | 'paused'
export type ProjectKind = 'personal' | 'coursework' | 'team' | 'research'
export type TaskStatus = 'todo' | 'doing' | 'done'

/** assignee (v0.3.0, server only): null, 'owner' or 'collab:<invite id>'. */
export type Task = { id: string; title: string; status: TaskStatus; created: string; assignee?: string | null; assigneeName?: string | null }

export type CaseStudy = {
  problem: string
  motivation: string
  objectives: string[]
  architecture: string // markdown
  decisions: string[]
  challenges: { challenge: string; solution: string }[]
  features: string[]
  lessons: string[]
  future: string[]
}

/** One page of a project's docs hub. Body is Markdown; ```mermaid blocks draw diagrams. */
export type DocPage = { id: string; title: string; body: string; updated: string }

export type Project = {
  id: string
  name: string
  summary: string
  status: ProjectStatus
  kind: ProjectKind
  start: string
  updated: string
  stack: string[]
  repo?: string
  demo?: string
  role: string
  visibility: Visibility
  tags: string[]
  objective: string
  caseStudy: CaseStudy
  tasks: Task[]
  /** Main project document (README). Shown as the first page of the docs hub. */
  docs: string
  /** More doc pages (v0.3.1): guides, conventions, diagrams. Never public. */
  pages?: DocPage[]
  diagram?: 'zenith' | 'pdw' | 'commerce' | 'phonenest'
  /** English translation of the text fields; missing fields fall back to Vietnamese. */
  en?: ProjectText
}

export type ProjectText = Partial<Pick<Project, 'name' | 'summary' | 'role' | 'objective'>> & { caseStudy?: Partial<CaseStudy> }

export type Note = {
  id: string
  title: string
  folder: string
  tags: string[]
  created: string
  updated: string
  visibility: Visibility
  pinned: boolean
  body: string
  projects: string[]
}

export type EntryType = 'daily' | 'reflection' | 'essay' | 'learning' | 'devlog' | 'story' | 'personal'
export type Entry = {
  id: string
  title: string
  date: string
  type: EntryType
  tags: string[]
  body: string
  visibility: Visibility
  project?: string
}

export type JobStatus = 'interested' | 'preparing' | 'applied' | 'screening' | 'interview' | 'offer' | 'rejected' | 'withdrawn'
export type Job = {
  id: string
  company: string
  position: string
  link: string
  applied?: string
  deadline?: string
  status: JobStatus
  contact: string
  notes: string
  cvVersion: string
  interview?: string
}

export type CvSectionKey = 'summary' | 'education' | 'experience' | 'projects' | 'skills' | 'languages' | 'certifications' | 'activities'
export type CvVersion = { id: string; name: string; target: string; summary: string; order: CvSectionKey[]; hidden: CvSectionKey[]; projectIds: string[] }
export type Cv = {
  name: string
  title: string
  email: string
  phone: string
  location: string
  links: { label: string; url: string }[]
  education: { school: string; degree: string; years: string; detail: string }[]
  experience: { role: string; org: string; years: string; bullets: string[] }[]
  skills: { group: string; items: string[] }[]
  languages: string[]
  certifications: string[]
  activities: string[]
  /** English translation of display fields; missing fields fall back to Vietnamese. */
  en?: Partial<Pick<Cv, 'title' | 'location' | 'education' | 'experience' | 'skills' | 'languages' | 'certifications'>>
}

export type Article = {
  id: string
  source: string
  region: 'vn' | 'world'
  title: string
  published: string
  category: string
  summary: string
  url: string
  read: boolean
  saved: boolean
  note: string
}

export type StudioKind = 'markdown' | 'code' | 'note' | 'board' | 'scratch'
export type StudioFile = { id: string; name: string; kind: StudioKind; lang?: string; content: string; updated: string }

export type Activity = { id: string; at: string; kind: 'project' | 'note' | 'journal' | 'career' | 'studio' | 'news' | 'system'; text: string; to?: string }

export type Link = { label: string; url: string; kind: 'github' | 'linkedin' | 'email' | 'phone' | 'facebook' | 'website' }
