export type Candidate = {
  id: string | number;
  name: string;
  programme: string;
  level: string;
  number: number;
  initials: string;
  color: string;
  slogan?: string;
  photoUrl?: string;
};

export type Category = {
  id: string | number;
  title: string;
  description: string;
  candidates: Candidate[];
  abstain: boolean;
};

export const categories: Category[] = [
  {
    id: 'president',
    title: 'President',
    description: 'Select one candidate for SRC President',
    abstain: true,
    candidates: [
      {
        id: 'kwame',
        name: 'Kwame Boateng',
        programme: 'B.Ed. Mathematics',
        level: 'Level 300',
        number: 1,
        initials: 'KB',
        color: '#d8e2fd',
        slogan: 'Progress through purpose.',
      },
      {
        id: 'ama',
        name: 'Ama Owusu',
        programme: 'B.Ed. English',
        level: 'Level 300',
        number: 2,
        initials: 'AO',
        color: '#d9f8e9',
        slogan: 'Every student, every voice.',
      },
    ],
  },
  {
    id: 'vice-president',
    title: 'Vice President',
    description: 'Select one candidate for SRC Vice President',
    abstain: true,
    candidates: [
      {
        id: 'liam',
        name: 'Liam Chen',
        programme: 'B.Sc. Computer Science',
        level: 'Level 300',
        number: 1,
        initials: 'LC',
        color: '#fde8cf',
        slogan: 'Together, we deliver.',
      },
      {
        id: 'efua',
        name: 'Efua Addo',
        programme: 'B.A. Communication',
        level: 'Level 200',
        number: 2,
        initials: 'EA',
        color: '#eadffd',
        slogan: 'A campus that listens.',
      },
    ],
  },
  {
    id: 'secretary',
    title: 'General Secretary',
    description: 'Select one candidate or choose to abstain',
    abstain: true,
    candidates: [
      {
        id: 'abena',
        name: 'Abena Mensah',
        programme: 'B.Ed. Social Studies',
        level: 'Level 300',
        number: 1,
        initials: 'AM',
        color: '#f9dfe6',
        slogan: 'Clarity. Service. Results.',
      },
      {
        id: 'kojo',
        name: 'Kojo Ansah',
        programme: 'B.Sc. Administration',
        level: 'Level 300',
        number: 2,
        initials: 'KA',
        color: '#dcebec',
        slogan: 'Accountable to you.',
      },
    ],
  },
];

export const activity = [
  ['Election status changed to Open', 'System automation', '08:00'],
  ['Voter list import completed', '1,240 records added', 'Yesterday'],
  ['Candidate profile updated', 'Presidential category', '2 days ago'],
];
