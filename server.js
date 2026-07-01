const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = process.env.PORT || 3000;
const isVercel = process.env.VERCEL || process.env.NODE_ENV === 'production';
const DB_PATH = isVercel ? path.join('/tmp', 'db.json') : path.join(__dirname, 'db.json');
const UPLOADS_DIR = isVercel ? path.join('/tmp', 'uploads') : path.join(__dirname, 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR));

// ─── Multer Setup ────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${safeName}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = ['.pdf', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowed.includes(ext)) cb(null, true);
  else cb(new Error('Only PDF, DOC, and DOCX files are allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// ─── Database Seed ───────────────────────────────────────────────────────────
const seedData = {
  users: [
    {
      id: 'usr-1',
      name: 'Priya Sharma',
      email: 'priya@techcorp.com',
      password: 'password123',
      company: 'TechCorp Solutions',
      companySettings: {
        name: 'TechCorp Solutions',
        industry: 'Engineering / Software',
        size: '51-200',
        website: 'https://techcorp.io',
        description: 'Building next-generation SaaS tools for Indian retail shops.',
        city: 'Mumbai',
        brandColor: '#2B4FFF',
        tagline: "We're hiring! Join our team.",
        logo: ''
      }
    }
  ],
  jobs: [
    {
      id: 'job-1',
      userId: 'usr-1',
      title: 'Senior React Developer',
      department: 'Engineering',
      location: 'Mumbai',
      type: 'Full-time',
      mode: 'Remote',
      minExperience: 4,
      salaryMin: '800000',
      salaryMax: '1400000',
      hideSalary: false,
      requiredSkills: ['React.js', 'TypeScript', 'Node.js'],
      preferredSkills: ['GraphQL', 'Docker', 'AWS'],
      description: 'We are looking for a Senior React Developer to join our growing tech team. You will lead the development of our customer-facing web applications, collaborate with designers, and mentor junior developers.',
      responsibilities: [
        'Develop scalable, performant React applications',
        'Mentor a team of 3 junior front-end engineers',
        'Optimize application performance and code quality'
      ],
      qualifications: 'B.Tech/BE in Computer Science or equivalent. Must have a strong portfolio of React applications.',
      status: 'Active',
      posted: '2026-06-14T08:00:00Z',
      deadline: '2026-07-31',
      clicks: 89
    },
    {
      id: 'job-2',
      userId: 'usr-1',
      title: 'HR Operations Manager',
      department: 'Human Resources',
      location: 'Mumbai',
      type: 'Full-time',
      mode: 'On-site',
      minExperience: 5,
      salaryMin: '600000',
      salaryMax: '1000000',
      hideSalary: false,
      requiredSkills: ['HR Operations', 'Recruiting', 'Employee Engagement'],
      preferredSkills: ['WorkIndia', 'Payroll Management', 'HRIS'],
      description: 'Manage end-to-end recruitment and HR operations for our manufacturing division.',
      responsibilities: [
        'Handle full-cycle recruitment',
        'Manage employee records and payroll',
        'Drive monthly engagement initiatives'
      ],
      qualifications: 'MBA in HR or equivalent. Manufacturing industry experience is a plus.',
      status: 'Active',
      posted: '2026-06-16T08:00:00Z',
      deadline: '2026-07-15',
      clicks: 42
    }
  ],
  candidates: [
    {
      id: 'c-1',
      jobId: 'job-1',
      name: 'Rahul Sharma',
      email: 'rahul.sharma@example.com',
      phone: '+91 98765 43210',
      location: 'Mumbai',
      currentCompany: 'WebCraft Technologies',
      currentDesignation: 'React Developer',
      experienceYears: 5,
      currentSalary: '900000',
      expectedSalary: '1200000',
      noticePeriod: '30 days',
      linkedinUrl: 'https://linkedin.com/in/rahulsharma',
      resumePath: '',
      resumeOriginalName: '',
      appliedDate: '2026-06-20T10:00:00Z',
      status: 'Shortlisted',
      notes: 'Excellent React portfolio. Strong technical skills. Recommend for interview.',
      aiResult: {
        overall_score: 91,
        match_label: 'Strong Match',
        summary: 'Rahul is a highly qualified Senior React Developer with 5 years of production experience. He has led a team of 3 front-end developers and has deep TypeScript and Node.js proficiency. His notice period is manageable and salary expectations fall within range.',
        skills_match: [
          { skill: 'React.js', matched: true, evidence: '5 years production React.js experience' },
          { skill: 'TypeScript', matched: true, evidence: 'Mentioned in current role and projects' },
          { skill: 'Node.js', matched: true, evidence: '3 years backend Node.js experience' }
        ],
        extracted_info: {
          skills: ['React.js', 'TypeScript', 'Node.js', 'Redux', 'Git', 'CSS', 'Firebase'],
          experience: '5 years',
          education: 'B.Tech Computer Science, VIT University 2019',
          certifications: ['AWS Certified Developer'],
          previous_companies: ['WebCraft Technologies', 'TechStartup Pvt Ltd']
        },
        score_breakdown: { skills: 94, experience: 90, education: 85, communication: 82 },
        red_flags: [],
        standout_positives: ['5 years React production experience', 'Led team of 3 developers', 'AWS certified']
      }
    },
    {
      id: 'c-2',
      jobId: 'job-1',
      name: 'Sneha Patel',
      email: 'sneha.patel@example.com',
      phone: '+91 97777 66666',
      location: 'Pune',
      currentCompany: 'FigmaStudio',
      currentDesignation: 'UI Developer',
      experienceYears: 3,
      currentSalary: '650000',
      expectedSalary: '900000',
      noticePeriod: '15 days',
      linkedinUrl: '',
      resumePath: '',
      resumeOriginalName: '',
      appliedDate: '2026-06-21T11:00:00Z',
      status: 'New',
      notes: '',
      aiResult: {
        overall_score: 74,
        match_label: 'Good Match',
        summary: 'Sneha has 3 years of UI development experience with strong React fundamentals. Her TypeScript depth is limited, and she lacks Node.js backend experience. However, her short notice period and proactive portfolio are positives.',
        skills_match: [
          { skill: 'React.js', matched: true, evidence: 'React.js used in 3 portfolio projects' },
          { skill: 'TypeScript', matched: false, evidence: 'Not mentioned explicitly in resume' },
          { skill: 'Node.js', matched: false, evidence: 'No backend experience mentioned' }
        ],
        extracted_info: {
          skills: ['React.js', 'Figma', 'HTML', 'CSS', 'Photoshop', 'JavaScript'],
          experience: '3 years',
          education: 'BFA Graphic Design, Pune University 2022',
          certifications: [],
          previous_companies: ['FigmaStudio', 'DesignHouse']
        },
        score_breakdown: { skills: 68, experience: 72, education: 78, communication: 85 },
        red_flags: ['Lacks TypeScript and backend experience for senior role'],
        standout_positives: ['Strong UI/UX portfolio', '15-day notice period', 'React fundamentals solid']
      }
    },
    {
      id: 'c-3',
      jobId: 'job-2',
      name: 'Meera Nair',
      email: 'meera.nair@example.com',
      phone: '+91 99887 56789',
      location: 'Bangalore',
      currentCompany: 'IndusInd HR Services',
      currentDesignation: 'HR Manager',
      experienceYears: 6,
      currentSalary: '750000',
      expectedSalary: '950000',
      noticePeriod: '30 days',
      linkedinUrl: 'https://linkedin.com/in/meeranair',
      resumePath: '',
      resumeOriginalName: '',
      appliedDate: '2026-06-22T09:00:00Z',
      status: 'New',
      notes: '',
      aiResult: {
        overall_score: 88,
        match_label: 'Strong Match',
        summary: 'Meera brings 6 years of end-to-end HR operations experience with a proven track record in recruitment, payroll, and employee relations. Her manufacturing industry exposure is highly relevant. Salary expectations are within budget.',
        skills_match: [
          { skill: 'HR Operations', matched: true, evidence: '6 years HR operations experience' },
          { skill: 'Recruiting', matched: true, evidence: 'Full-cycle recruitment at IndusInd' },
          { skill: 'Employee Engagement', matched: true, evidence: 'Led 5+ engagement programs annually' }
        ],
        extracted_info: {
          skills: ['HR Operations', 'Recruiting', 'Employee Relations', 'Payroll', 'HRIS', 'WorkIndia'],
          experience: '6 years',
          education: 'MBA Human Resources, Symbiosis University 2020',
          certifications: ['SHRM-CP'],
          previous_companies: ['IndusInd HR Services', 'Manpower Group']
        },
        score_breakdown: { skills: 90, experience: 88, education: 92, communication: 85 },
        red_flags: [],
        standout_positives: ['6 years HR experience', 'MBA in HR from top university', 'SHRM certified']
      }
    }
  ],
  interviewSlots: [
    { id: 'slot-1', userId: 'usr-1', date: '2026-06-28', time: '10:00 AM', duration: '45 min', status: 'Available', candidateId: '', candidateName: '', jobId: '' },
    { id: 'slot-2', userId: 'usr-1', date: '2026-06-28', time: '11:00 AM', duration: '45 min', status: 'Booked', candidateId: 'c-1', candidateName: 'Rahul Sharma', jobId: 'job-1' },
    { id: 'slot-3', userId: 'usr-1', date: '2026-06-29', time: '02:00 PM', duration: '60 min', status: 'Available', candidateId: '', candidateName: '', jobId: '' }
  ]
};

// ─── DB Helpers ───────────────────────────────────────────────────────────────
function readDB() {
  try {
    if (!fs.existsSync(DB_PATH)) {
      let initialData = seedData;
      const originalDbPath = path.join(__dirname, 'db.json');
      if (fs.existsSync(originalDbPath)) {
        try {
          initialData = JSON.parse(fs.readFileSync(originalDbPath, 'utf8'));
        } catch (e) {
          console.error('Error reading original db.json:', e.message);
        }
      }
      writeDB(initialData);
      return JSON.parse(JSON.stringify(initialData));
    }
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
  } catch (err) {
    console.error('DB read error:', err.message);
    return JSON.parse(JSON.stringify(seedData));
  }
}

function writeDB(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// ─── AI Scoring Engine ────────────────────────────────────────────────────────
const SKILL_KEYWORDS = [
  'react', 'angular', 'vue', 'javascript', 'typescript', 'node.js', 'nodejs', 'python', 'java', 'php',
  'laravel', 'django', 'flask', 'spring', 'express', 'next.js', 'nuxt', 'svelte', 'redux', 'graphql',
  'rest api', 'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'docker', 'kubernetes', 'aws', 'azure',
  'gcp', 'git', 'ci/cd', 'jenkins', 'figma', 'photoshop', 'illustrator', 'ui/ux', 'html', 'css', 'sass',
  'tailwind', 'bootstrap', 'hr operations', 'recruiting', 'payroll', 'employee engagement', 'hris',
  'workindia', 'sales', 'cold calling', 'crm', 'excel', 'tally', 'accounting', 'bookkeeping',
  'communication', 'leadership', 'team management', 'project management', 'agile', 'scrum'
];

const CERT_KEYWORDS = ['aws certified', 'azure certified', 'gcp certified', 'pmp', 'shrm', 'cpa',
  'cisco', 'ccna', 'itil', 'six sigma', 'scrum master', 'safe', 'google analytics', 'hubspot',
  'salesforce certified', 'comptia'];

const EDU_LEVELS = [
  { keywords: ['phd', 'doctorate', 'ph.d'], level: 'PhD', score: 100 },
  { keywords: ['mba', 'master', 'm.tech', 'm.sc', 'mca', 'mba'], level: 'Masters', score: 92 },
  { keywords: ['b.tech', 'be ', 'btech', 'b.e.', 'bca', 'b.sc', 'bsc', 'bachelor', 'b.com', 'bba', 'ba '], level: 'Bachelors', score: 80 },
  { keywords: ['diploma', '12th', 'hsc', 'polytechnic'], level: 'Diploma', score: 60 }
];

function extractSkillsFromText(text) {
  const lower = text.toLowerCase();
  return SKILL_KEYWORDS.filter(skill => lower.includes(skill.toLowerCase()));
}

function extractCertifications(text) {
  const lower = text.toLowerCase();
  return CERT_KEYWORDS.filter(cert => lower.includes(cert.toLowerCase()));
}

function extractEducation(text) {
  const lower = text.toLowerCase();
  for (const edu of EDU_LEVELS) {
    if (edu.keywords.some(k => lower.includes(k))) {
      return { level: edu.level, score: edu.score };
    }
  }
  return { level: 'Not specified', score: 60 };
}

function extractPreviousCompanies(text) {
  const companies = [];
  const patterns = [
    /(?:at|@)\s+([A-Z][a-zA-Z\s&.,-]{2,30}?)(?:\s+(?:from|\d{4}|–|-|,|\.|and))/g,
    /(?:worked at|employed at|joined)\s+([A-Z][a-zA-Z\s&.,-]{2,30})/gi
  ];
  for (const pattern of patterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const co = match[1].trim();
      if (co.length > 2 && co.length < 40) companies.push(co);
    }
  }
  return [...new Set(companies)].slice(0, 3);
}

function generateSummary(candidateName, experienceYears, jobTitle, overallScore, skillsMatched, extractedEdu, certifications, redFlags) {
  const exp = parseInt(experienceYears) || 0;
  let summary = `${candidateName} is a `;
  if (exp >= 8) summary += `highly experienced professional with ${exp} years`;
  else if (exp >= 4) summary += `mid-to-senior professional with ${exp} years`;
  else if (exp >= 1) summary += `junior-to-mid professional with ${exp} years`;
  else summary += `fresher with minimal work`;
  summary += ` of experience`;

  if (skillsMatched.length > 0) {
    summary += `, skilled in ${skillsMatched.slice(0, 3).join(', ')}`;
  }
  summary += '. ';

  if (overallScore >= 80) {
    summary += `This candidate is a strong match for the ${jobTitle} position and is recommended for screening.`;
  } else if (overallScore >= 60) {
    summary += `This candidate shows good potential for the ${jobTitle} role with some skill gaps to address.`;
  } else {
    summary += `This candidate has limited alignment with the ${jobTitle} requirements but may be considered for other roles.`;
  }

  if (certifications.length > 0) {
    summary += ` Holds ${certifications.slice(0, 2).join(', ')} certification(s).`;
  }
  if (redFlags.length > 0) {
    summary += ` Note: ${redFlags[0]}.`;
  }

  return summary;
}

function runAIScoringServer(job, candidateData, resumeText) {
  const text = `${resumeText} ${candidateData.currentRole || ''} ${candidateData.currentDesignation || ''} ${candidateData.name}`.toLowerCase();
  const fullText = `${resumeText} ${candidateData.currentDesignation || ''}`;

  const required = job.requiredSkills || [];
  const preferred = job.preferredSkills || [];
  const candidateExp = parseInt(candidateData.experienceYears) || 0;
  const minExp = parseInt(job.minExperience) || 0;

  // Skills match scoring
  let matchedRequired = 0;
  const skillsMatch = required.map(skill => {
    const matched = text.includes(skill.toLowerCase());
    if (matched) matchedRequired++;
    return { skill, matched, evidence: matched ? `Found in resume/profile` : `Not mentioned in resume` };
  });

  const skillsScore = required.length > 0
    ? Math.min(Math.round(20 + (matchedRequired / required.length) * 75), 100)
    : 70;

  // Check preferred skills
  const preferredMatched = preferred.filter(s => text.includes(s.toLowerCase())).length;
  const preferredBonus = preferred.length > 0 ? Math.round((preferredMatched / preferred.length) * 10) : 0;

  // Experience scoring
  let experienceScore;
  if (candidateExp >= minExp) {
    experienceScore = Math.min(90 + Math.min((candidateExp - minExp) * 2, 10), 100);
  } else {
    experienceScore = Math.max(50 - (minExp - candidateExp) * 15, 10);
  }

  // Education scoring
  const { level: eduLevel, score: educationScore } = extractEducation(fullText);

  // Communication/presentation scoring (based on resume length and structure)
  let communicationScore = 75;
  if (resumeText.length > 500) communicationScore = 82;
  if (resumeText.length > 1000) communicationScore = 88;
  if (resumeText.length < 100) communicationScore = 55;

  // Extract rich info
  const extractedSkills = extractSkillsFromText(resumeText);
  const certifications = extractCertifications(resumeText);
  const previousCompanies = extractPreviousCompanies(resumeText);

  // Weighted final score
  const rawScore = (skillsScore * 0.45) + (experienceScore * 0.30) + (educationScore * 0.15) + (communicationScore * 0.10) + preferredBonus;
  const overallScore = Math.min(Math.round(rawScore), 99);

  // Match label
  let matchLabel = 'Low Match';
  if (overallScore >= 85) matchLabel = 'Strong Match';
  else if (overallScore >= 70) matchLabel = 'Good Match';
  else if (overallScore >= 50) matchLabel = 'Partial Match';

  // Red flags
  const redFlags = [];
  if (candidateExp < minExp) redFlags.push(`Experience (${candidateExp} yrs) below requirement (${minExp} yrs)`);
  if (skillsScore < 40) redFlags.push('Lacks most required core skills');
  if (resumeText.length < 100) redFlags.push('Resume content is very limited');

  // Standout positives
  const standoutPositives = [];
  if (candidateExp > minExp + 1) standoutPositives.push(`Exceeds experience requirement by ${candidateExp - minExp} years`);
  if (matchedRequired === required.length && required.length > 0) standoutPositives.push('Meets all required skill criteria');
  if (certifications.length > 0) standoutPositives.push(`Professional certifications: ${certifications[0]}`);
  if (candidateData.noticePeriod && candidateData.noticePeriod.toLowerCase().includes('immediate')) standoutPositives.push('Immediately available');
  if (standoutPositives.length === 0) standoutPositives.push('Formally structured application');

  const summary = generateSummary(
    candidateData.name,
    candidateExp,
    job.title,
    overallScore,
    extractedSkills.slice(0, 5),
    eduLevel,
    certifications,
    redFlags
  );

  return {
    overall_score: overallScore,
    match_label: matchLabel,
    summary,
    skills_match: skillsMatch,
    extracted_info: {
      skills: extractedSkills.length > 0 ? extractedSkills : required.slice(0, 3),
      experience: `${candidateExp} years`,
      education: eduLevel,
      certifications,
      previous_companies: previousCompanies
    },
    score_breakdown: {
      skills: skillsScore,
      experience: experienceScore,
      education: educationScore,
      communication: communicationScore
    },
    red_flags: redFlags,
    standout_positives: standoutPositives
  };
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
const sessions = {}; // token -> userId

function genToken() {
  return 'tok-' + Date.now() + '-' + Math.random().toString(36).substring(2, 10);
}

function authenticateToken(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ error: 'Unauthorized: Missing token' });
  const userId = sessions[token];
  if (!userId) return res.status(401).json({ error: 'Unauthorized: Session expired or invalid' });
  const db = readDB();
  const user = db.users.find(u => u.id === userId);
  if (!user) return res.status(401).json({ error: 'Unauthorized: User not found' });
  req.user = user;
  req.token = token;
  next();
}

// ─── Auth Routes ──────────────────────────────────────────────────────────────

app.post('/api/auth/signup', (req, res) => {
  const { name, email, password, company } = req.body;
  if (!name || !email || !password || !company) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  const db = readDB();
  if (db.users.find(u => u.email === email)) {
    return res.status(400).json({ error: 'An account with this email already exists' });
  }
  const newUser = {
    id: `usr-${Date.now()}`,
    name, email, password,
    company,
    companySettings: {
      name: company, industry: 'Not specified', size: '1-10',
      website: '', description: '', city: '', brandColor: '#2B4FFF', tagline: "We're hiring!", logo: ''
    }
  };
  db.users.push(newUser);
  writeDB(db);
  const token = genToken();
  sessions[token] = newUser.id;
  res.json({ success: true, token, user: { id: newUser.id, name, email, company } });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(401).json({ error: 'Invalid email or password' });
  const token = genToken();
  sessions[token] = user.id;
  res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, company: user.company } });
});

app.post('/api/auth/forgot-password', (req, res) => {
  const { email } = req.body;
  const db = readDB();
  const user = db.users.find(u => u.email === email);
  if (!user) return res.status(404).json({ error: 'No account found with this email address' });
  // In a real app, this would send an email. For MVP, we return a new temp password.
  const tempPassword = 'Reset@' + Math.floor(100000 + Math.random() * 900000);
  user.password = tempPassword;
  writeDB(db);
  res.json({ success: true, message: 'Password reset successful', tempPassword });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, company: req.user.company } });
});

app.post('/api/auth/logout', authenticateToken, (req, res) => {
  delete sessions[req.token];
  res.json({ success: true });
});

// ─── Dashboard ────────────────────────────────────────────────────────────────
app.get('/api/dashboard', authenticateToken, (req, res) => {
  const db = readDB();
  const myJobs = db.jobs.filter(j => j.userId === req.user.id);
  const myJobIds = myJobs.map(j => j.id);
  const myCandidates = db.candidates.filter(c => myJobIds.includes(c.jobId));
  const mySlots = db.interviewSlots.filter(s => s.userId === req.user.id);

  res.json({
    stats: {
      activeJobs: myJobs.filter(j => j.status === 'Active').length,
      totalApplicants: myCandidates.length,
      aiShortlisted: myCandidates.filter(c => c.status === 'Shortlisted').length,
      interviewsScheduled: mySlots.filter(s => s.status === 'Booked' || s.status === 'Confirmed').length
    },
    recentJobs: myJobs.slice(-3).reverse(),
    recentCandidates: myCandidates.slice(-5).reverse().map(c => ({
      id: c.id, name: c.name, jobId: c.jobId, status: c.status,
      score: c.aiResult ? c.aiResult.overall_score : null,
      matchLabel: c.aiResult ? c.aiResult.match_label : null,
      appliedDate: c.appliedDate
    }))
  });
});

// ─── Jobs Routes ──────────────────────────────────────────────────────────────
app.get('/api/jobs', authenticateToken, (req, res) => {
  const db = readDB();
  const myJobs = db.jobs.filter(j => j.userId === req.user.id);
  // Augment with candidate count
  const result = myJobs.map(job => ({
    ...job,
    candidateCount: db.candidates.filter(c => c.jobId === job.id).length
  }));
  res.json(result);
});

app.get('/api/jobs/public/:id', (req, res) => {
  const db = readDB();
  const job = db.jobs.find(j => j.id === req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found or link has expired' });
  job.clicks = (job.clicks || 0) + 1;
  writeDB(db);
  const creator = db.users.find(u => u.id === job.userId);
  res.json({ ...job, companySettings: creator ? creator.companySettings : {} });
});

app.get('/api/jobs/:id', authenticateToken, (req, res) => {
  const db = readDB();
  const job = db.jobs.find(j => j.id === req.params.id && j.userId === req.user.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  res.json(job);
});

app.post('/api/jobs', authenticateToken, (req, res) => {
  const db = readDB();
  const { title, department, location, type, mode, minExperience, salaryMin, salaryMax,
    hideSalary, requiredSkills, preferredSkills, description, responsibilities, qualifications, deadline } = req.body;

  if (!title) return res.status(400).json({ error: 'Job title is required' });

  const newJob = {
    id: `job-${Date.now()}`,
    userId: req.user.id,
    title, department: department || '', location: location || '',
    type: type || 'Full-time', mode: mode || 'On-site',
    minExperience: parseInt(minExperience) || 0,
    salaryMin: salaryMin || '', salaryMax: salaryMax || '',
    hideSalary: !!hideSalary,
    requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : (requiredSkills ? requiredSkills.split(',').map(s => s.trim()) : []),
    preferredSkills: Array.isArray(preferredSkills) ? preferredSkills : (preferredSkills ? preferredSkills.split(',').map(s => s.trim()) : []),
    description: description || '', responsibilities: Array.isArray(responsibilities) ? responsibilities : [],
    qualifications: qualifications || '', status: 'Active',
    posted: new Date().toISOString(), deadline: deadline || '', clicks: 0
  };
  db.jobs.push(newJob);
  writeDB(db);
  res.json(newJob);
});

app.put('/api/jobs/:id', authenticateToken, (req, res) => {
  const db = readDB();
  const job = db.jobs.find(j => j.id === req.params.id && j.userId === req.user.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  const updatable = ['title', 'department', 'location', 'type', 'mode', 'minExperience',
    'salaryMin', 'salaryMax', 'hideSalary', 'requiredSkills', 'preferredSkills',
    'description', 'responsibilities', 'qualifications', 'deadline', 'status'];
  updatable.forEach(k => { if (req.body[k] !== undefined) job[k] = req.body[k]; });
  writeDB(db);
  res.json(job);
});

app.delete('/api/jobs/:id', authenticateToken, (req, res) => {
  const db = readDB();
  const idx = db.jobs.findIndex(j => j.id === req.params.id && j.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Job not found' });
  db.jobs.splice(idx, 1);
  db.candidates = db.candidates.filter(c => c.jobId !== req.params.id);
  writeDB(db);
  res.json({ success: true });
});

// ─── Candidates Routes ────────────────────────────────────────────────────────
app.get('/api/candidates', authenticateToken, (req, res) => {
  const db = readDB();
  const myJobIds = db.jobs.filter(j => j.userId === req.user.id).map(j => j.id);
  let candidates = db.candidates.filter(c => myJobIds.includes(c.jobId));

  // Filtering
  if (req.query.jobId) candidates = candidates.filter(c => c.jobId === req.query.jobId);
  if (req.query.status) candidates = candidates.filter(c => c.status === req.query.status);
  if (req.query.minScore) candidates = candidates.filter(c => c.aiResult && c.aiResult.overall_score >= parseInt(req.query.minScore));

  // Sort by score descending by default
  candidates.sort((a, b) => (b.aiResult?.overall_score || 0) - (a.aiResult?.overall_score || 0));

  res.json(candidates.map(c => ({
    ...c, resumeText: undefined // Don't send full resume text in list view
  })));
});

app.get('/api/candidates/:id', authenticateToken, (req, res) => {
  const db = readDB();
  const myJobIds = db.jobs.filter(j => j.userId === req.user.id).map(j => j.id);
  const candidate = db.candidates.find(c => c.id === req.params.id && myJobIds.includes(c.jobId));
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
  res.json(candidate);
});

// Public candidate application endpoint with file upload
app.post('/api/candidates', upload.single('resume'), (req, res) => {
  const db = readDB();
  const { jobId, name, email, phone, location, currentCompany, currentDesignation,
    experienceYears, currentSalary, expectedSalary, noticePeriod, linkedinUrl, resumeText, skills } = req.body;

  const job = db.jobs.find(j => j.id === jobId);
  if (!job) return res.status(404).json({ error: 'Job not found. Link may be invalid.' });

  if (!name || !email || !phone) {
    return res.status(400).json({ error: 'Name, email, and phone are required' });
  }

  const resumePath = req.file ? `uploads/${req.file.filename}` : '';
  const resumeOriginalName = req.file ? req.file.originalname : '';
  const resumeContent = (skills ? 'Skills: ' + skills + '\n' : '') + (resumeText || `${name} ${currentDesignation || ''} ${currentCompany || ''} ${experienceYears || 0} years`);

  const candidateData = { name, email, phone, location, currentCompany, currentDesignation, experienceYears, noticePeriod };
  const aiResult = runAIScoringServer(job, candidateData, resumeContent);

  const newCandidate = {
    id: `c-${Date.now()}`,
    jobId, name, email, phone,
    location: location || '',
    currentCompany: currentCompany || '',
    currentDesignation: currentDesignation || '',
    experienceYears: parseInt(experienceYears) || 0,
    currentSalary: currentSalary || '',
    expectedSalary: expectedSalary || '',
    noticePeriod: noticePeriod || '',
    linkedinUrl: linkedinUrl || '',
    skills: skills || '',
    resumePath,
    resumeOriginalName,
    resumeText: resumeContent,
    appliedDate: new Date().toISOString(),
    status: 'New',
    notes: '',
    aiResult
  };

  db.candidates.unshift(newCandidate);
  writeDB(db);
  res.json({ success: true, candidateId: newCandidate.id, aiScore: aiResult.overall_score });
});

app.put('/api/candidates/:id/status', authenticateToken, (req, res) => {
  const db = readDB();
  const myJobIds = db.jobs.filter(j => j.userId === req.user.id).map(j => j.id);
  const candidate = db.candidates.find(c => c.id === req.params.id && myJobIds.includes(c.jobId));
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
  candidate.status = req.body.status;
  writeDB(db);
  res.json({ success: true, status: candidate.status });
});

app.put('/api/candidates/:id/notes', authenticateToken, (req, res) => {
  const db = readDB();
  const myJobIds = db.jobs.filter(j => j.userId === req.user.id).map(j => j.id);
  const candidate = db.candidates.find(c => c.id === req.params.id && myJobIds.includes(c.jobId));
  if (!candidate) return res.status(404).json({ error: 'Candidate not found' });
  candidate.notes = req.body.notes || '';
  writeDB(db);
  res.json({ success: true });
});

// ─── Interview Slots Routes ────────────────────────────────────────────────────
app.get('/api/slots', authenticateToken, (req, res) => {
  const db = readDB();
  const mySlots = db.interviewSlots.filter(s => s.userId === req.user.id);
  res.json(mySlots);
});

app.post('/api/slots', authenticateToken, (req, res) => {
  const { date, time, duration } = req.body;
  if (!date || !time) return res.status(400).json({ error: 'Date and time are required' });
  const db = readDB();
  const newSlot = {
    id: `slot-${Date.now()}`,
    userId: req.user.id,
    date, time, duration: duration || '30 min',
    status: 'Available', candidateId: '', candidateName: '', jobId: ''
  };
  db.interviewSlots.push(newSlot);
  writeDB(db);
  res.json(newSlot);
});

app.put('/api/slots/:id', authenticateToken, (req, res) => {
  const db = readDB();
  const slot = db.interviewSlots.find(s => s.id === req.params.id && s.userId === req.user.id);
  if (!slot) return res.status(404).json({ error: 'Slot not found' });

  if (req.body.candidateId !== undefined) {
    slot.candidateId = req.body.candidateId;
    slot.candidateName = req.body.candidateName || '';
    slot.jobId = req.body.jobId || '';
    slot.status = req.body.candidateId ? 'Booked' : 'Available';

    // Update candidate status if assigned
    if (req.body.candidateId) {
      const cand = db.candidates.find(c => c.id === req.body.candidateId);
      if (cand) cand.status = 'Interview Scheduled';
    }
  }
  if (req.body.status) slot.status = req.body.status;
  writeDB(db);
  res.json(slot);
});

app.delete('/api/slots/:id', authenticateToken, (req, res) => {
  const db = readDB();
  const idx = db.interviewSlots.findIndex(s => s.id === req.params.id && s.userId === req.user.id);
  if (idx === -1) return res.status(404).json({ error: 'Slot not found' });
  db.interviewSlots.splice(idx, 1);
  writeDB(db);
  res.json({ success: true });
});

// ─── Settings Routes ───────────────────────────────────────────────────────────
app.get('/api/settings', authenticateToken, (req, res) => {
  res.json(req.user.companySettings || {});
});

app.put('/api/settings', authenticateToken, (req, res) => {
  const db = readDB();
  const user = db.users.find(u => u.id === req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  user.companySettings = { ...(user.companySettings || {}), ...req.body };
  if (req.body.name) user.company = req.body.name;
  writeDB(db);
  res.json(user.companySettings);
});

// ─── Static Files & SPA Fallback ──────────────────────────────────────────────
app.use(express.static(__dirname));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

// ─── Start Server ──────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Hiring — AI Recruitment Platform`);
  console.log(`   Running at: http://localhost:${PORT}`);
  console.log(`   Demo login: priya@techcorp.com / password123\n`);
});
