'use strict';

/* ------------------------------------------------------------------
   SITE CONFIG — change these values in ONE place.
   ------------------------------------------------------------------ */
const SITE_CONFIG = {
  // UPI account that receives registration fees (Phase 5 / DECISIONS: update when official account is confirmed).
  upiId: 'muhammedshabeebkt2016@oksbi',
  payeeName: 'ASCEND 26 DCMS',
  // Google Apps Script web-app URL (see apps-script/Code.gs)
  sheetEndpoint: 'https://script.google.com/macros/s/AKfycbzDXStAGPsAlhsW3fO6YVZhhYrnUywlbFb1K6_Ylver3bQHfA5Mb192SXvIiH1uDgaT1g/exec',
  coordinatorWhatsApp: '919744011164',
  feePerPerson: true,
  maxRoster: 4,

  // ---- Event dates & venue (TENTATIVE — update here once final dates are confirmed) ----
  eventDatesLabel: 'January 18 & 19, 2027',
  eventStartsAt: '2027-01-18T09:00:00+05:30',
  datesTentative: true,
  venueShort: 'DCMS, University of Calicut, Thenhipalam, Malappuram',
  directionsUrl: 'https://www.google.com/maps/search/?api=1&query=Department+of+Commerce+and+Management+Studies+University+of+Calicut+Thenhipalam+Kerala+673635',

  // ---- Verified public metadata (fill from DECISIONS; null/TODO hides unverified stats) ----
  verifiedStats: null,
  instagramHandle: '@ascend__25',
  instagramUrl: 'https://www.instagram.com/ascend__25/',
  publicContact: {
    email: 'dcms.ascend26@gmail.com',
    phone: 'TODO: official contact phone',
    name: 'TODO: official contact name'
  },

  // ---- Registration switch ----
  registrationOpen: true,
  registrationClosesAt: ''
};

const EVENTS_DATA = [
  {
    id: 'best-manager',
    title: 'Best Manager',
    category: 'Management',
    icon: 'award',
    format: 'Individual Participation',
    isTeam: false,
    fee: 500,
    minTeam: 1,
    maxTeam: 1,
    desc: 'Handle stress interviews, case studies, and live crisis rounds on your own.',
    rulesSummary: [
      'Open to individual UG and PG students from any discipline.',
      'Formal business attire and a personal laptop with internet are mandatory.',
      'External help is prohibited; late arrivals receive no extra time.'
    ],
    rules: [
      'Best Manager is an individual event. Students from all disciplines (UG & PG) can participate in the event.',
      'Participants must be dressed in formal business attire for all rounds.',
      'Participants must bring a personal laptop with a stable internet connection.',
      'As an individual event, any form of external help or assistance is strictly prohibited unless a round specifically demands collaboration.',
      'Time limits for each round must be strictly followed; reporting late to any round may result in loss of marks or disqualification.',
      'No additional time will be given for late arrivals.',
      'The panel\'s evaluation and decision are non-negotiable and final. Any misconduct or argument will result in instant disqualification.'
    ]
  },
  {
    id: 'best-management-team',
    title: 'Best Management Team',
    category: 'Management',
    icon: 'users',
    format: 'Team of 4 Members',
    isTeam: true,
    fee: 250,
    minTeam: 4,
    maxTeam: 4,
    desc: 'Work together across business simulations testing strategy, turnaround, and board pitches.',
    rulesSummary: [
      'Teams of 4 from the same institution; multiple teams per college allowed.',
      'Formal business attire, college ID, and a team laptop with internet are required.',
      'Round formats are disclosed on the day of the event.'
    ],
    rules: [
      'Students from all disciplines (UG & PG) are eligible to participate.',
      'Each team must consist of 4 members from the same institution; once registered, no changes are allowed.',
      'There is no limit to the number of teams that can participate from a single college.',
      'Formal business attire is mandatory for all participants.',
      'College ID card is mandatory and must be presented when required.',
      'Each team must bring a laptop with a stable internet connection for the event.',
      'Teams must maintain professionalism and discipline throughout the event; any unfair practice will lead to disqualification.',
      'The structure and format of each round will be revealed only on the day of the event or during the course of the event.',
      'Time limits must be strictly followed in each round; late reporting may result in penalties.',
      'Judges\' decisions are final and binding, and organizers reserve the right to modify rules if necessary.'
    ]
  },
  {
    id: 'finance-game',
    title: 'Finance Game',
    category: 'Management',
    icon: 'trending-up',
    format: 'Team of 4 Members',
    isTeam: true,
    fee: 250,
    minTeam: 4,
    maxTeam: 4,
    desc: 'Tackle asset valuation, mock stock trading, and capital allocation rounds as a team.',
    rulesSummary: [
      'Teams of 4 from the same institution; no member swapping after registration.',
      'Bring a laptop with internet, a non-scientific calculator, and wear formal attire.',
      'Malpractice or late reporting leads to immediate disqualification.'
    ],
    rules: [
      'Participants must be in formal business attire.',
      'Each team shall consist of 4 members from the same institution. Multiple teams from the same institution may participate.',
      'Team composition cannot be altered once registration is completed; member swapping between teams is not permitted.',
      'Each team must bring: (a) a laptop with a stable internet connection, and (b) a non-scientific calculator.',
      'Any form of malpractice, unethical behavior, or late reporting will lead to immediate disqualification.',
      'The decision of the judges and organizers will be final, and organizers reserve the right to modify rules or event structure if required.'
    ]
  },
  {
    id: 'marketing-game',
    title: 'Marketing Game',
    category: 'Management',
    icon: 'megaphone',
    format: 'Team of 4 Members',
    isTeam: true,
    fee: 250,
    minTeam: 4,
    maxTeam: 4,
    desc: 'Build brand positioning, consumer insights, and go-to-market pitches under tight deadlines.',
    rulesSummary: [
      'Teams of 4 from any discipline representing the same college.',
      'Formal attire and a laptop with strong internet are compulsory.',
      'Strict round time limits apply; no extra time for late arrivals.'
    ],
    rules: [
      'Participants must be in formal attire.',
      'Each team shall consist of 4 members from the same institution. Multiple teams from the same college may participate.',
      'Students from all disciplines are eligible to participate, with no restriction on the number of teams representing a single college.',
      'A laptop with strong internet connection is compulsory for each team.',
      'Time limits for each round must be strictly adhered to.',
      'Late reporting may lead to loss of marks or disqualification, and no extra time will be granted for late arrivals.',
      'The Game Masters\' and judges\' evaluation and decisions are non-negotiable and final. Any misconduct or argument will result in instant disqualification.',
      'The organizers reserve the right to make changes to the rules or event structure if necessary.'
    ]
  },
  {
    id: 'hr-game',
    title: 'HR Game',
    category: 'Management',
    icon: 'briefcase',
    format: 'Team of 4 Members',
    isTeam: true,
    fee: 250,
    minTeam: 4,
    maxTeam: 4,
    desc: 'Solve people-management cases covering talent retention, negotiation, and workplace policy.',
    rulesSummary: [
      'Teams of 4 from the same college; composition is locked after registration.',
      'Formal business attire and a laptop with internet are mandatory.',
      'Multiple rounds test HR analytical, communication, and decision skills.'
    ],
    rules: [
      'All participants must be in formal business attire throughout the event.',
      'Each team shall consist of 4 members from the same institution, and multiple teams from the same institution may participate.',
      'Once registration is completed, team composition cannot be changed, and member swapping between teams is strictly prohibited.',
      'Each team must bring a laptop with a stable internet connection for the event.',
      'The event consists of multiple rounds testing participants\' HR knowledge, analytical thinking, communication skills, creativity, decision-making, and teamwork.',
      'Participants must strictly follow time limits and instructions given in each round. Late reporting will lead to loss of marks or disqualification, and no extra time will be provided.',
      'Any form of malpractice, unethical behavior, or misconduct will lead to immediate disqualification.',
      'The panel\'s evaluation and decision are non-negotiable and final.'
    ]
  },
  {
    id: 'business-quiz',
    title: 'Business Quiz',
    category: 'Management',
    icon: 'help-circle',
    format: 'Team of 2 Members',
    isTeam: true,
    fee: 250,
    minTeam: 2,
    maxTeam: 2,
    desc: 'Test your knowledge of global markets, brands, business history, and current affairs.',
    rulesSummary: [
      'One-day event conducted on Day 2 of ASCEND.',
      'Teams of 2 from the same college (single player allowed at own risk).',
      'Mobile phones and electronic devices are prohibited during quiz rounds.'
    ],
    rules: [
      'The Business Quiz will be a one-day event conducted on Day 2 of ASCEND.',
      'Students from any discipline can participate. Multiple teams from the same institution may participate.',
      'The event consists of teams with 2 members each. Both members must be from the same college/institution.',
      'Single player may be permitted at participant\'s own risk.',
      'The use of mobile phones and electronic devices is strictly prohibited during the quiz rounds.',
      'Details and rules of individual rounds will be communicated by the Quizmaster during the event.'
    ]
  },
  {
    id: 'ipl-auction',
    title: 'IPL Auction',
    category: 'Non-Management',
    icon: 'gavel',
    format: 'Team of 4 Members',
    isTeam: true,
    fee: 250,
    minTeam: 4,
    maxTeam: 4,
    maxTeams: 30,
    desc: 'Draft a balanced cricket squad using a virtual purse and tactical bidding.',
    rulesSummary: [
      'One-day event on Day 1; capped strictly at the first 30 registered teams.',
      'Teams of 4 from the same institution with college ID and formal attire.',
      'At least one mobile phone with stable internet is required per team.'
    ],
    rules: [
      'One-day event conducted on Day 1 of ASCEND.',
      'A team must consist of 4 members from the same institution. All UG and PG students from any stream and affiliated colleges are eligible.',
      'All participants must bring their college ID and be dressed in formal attire.',
      'Capped Entry: Only the first 30 registered teams will be accepted, based strictly on the order in which registrations are received.',
      'Participants should have a sound knowledge about cricket, players, and franchise strategy.',
      'Each team should have at least one mobile phone with a stable internet connection for the event.',
      'Details regarding auction rounds and virtual purses will be disclosed during the event.',
      'Address all questions or doubts before each round begins. Misconduct or malpractice will result in disqualification.',
      'Decisions by the organizing panel will be final.'
    ]
  },
  {
    id: 'treasure-hunt',
    title: 'Treasure Hunt',
    category: 'Non-Management',
    icon: 'compass',
    format: 'Team of 4 Members',
    isTeam: true,
    fee: 250,
    minTeam: 4,
    maxTeam: 4,
    desc: 'Decode clues and complete campus-wide tasks across the University of Calicut.',
    rulesSummary: [
      'One-day event on Day 1 across the University of Calicut campus.',
      'Teams of 4; vehicles, phones, internet, and smartwatches are not allowed.',
      'Do not disturb ongoing classes or damage campus property.'
    ],
    rules: [
      'One-day event conducted on Day 1 of ASCEND across the University of Calicut campus.',
      'Students of any discipline can participate in teams of 4 members.',
      'Follow all instructions carefully and complete tasks as given. Submit items, photos, and videos within the time limit; late submissions will not be accepted.',
      'Use of vehicles, personal mobile phones, internet, smart watches, or any other gadgets is not allowed unless specifically instructed to do so.',
      'Do not disturb ongoing classes, university staff, or campus activities while completing tasks.',
      'Ensure safety at all times; do not damage university property or cause inconvenience to anyone.',
      'No copying or interfering with other teams; cheating leads to instant disqualification.',
      'Volunteers will verify submissions; the Event Head\'s decision is final. Maintain team spirit and cooperate with volunteers.'
    ]
  },
  {
    id: 'reel-making',
    title: 'Reel Making',
    category: 'Non-Management',
    icon: 'video',
    format: 'Individual Participation',
    isTeam: false,
    fee: 150,
    minTeam: 1,
    maxTeam: 1,
    desc: 'Shoot and edit a 30-60 second vertical reel capturing the campus energy of ASCEND.',
    rulesSummary: [
      'Individual event; one entry per participant, shot and edited on campus.',
      'Vertical 9:16 video (30-60 seconds) in HD submitted before the deadline.',
      'Complimentary lunch is not included (optional ₹100 add-on available).'
    ],
    rules: [
      'Open to students of any discipline as an individual event. Each participant can submit only one entry.',
      'All footage must be captured and edited on campus within the designated event time schedule.',
      'Entries must be submitted within the given deadline. Late submissions will not be accepted.',
      'Video format: Vertical 9:16 aspect ratio (30 to 60 seconds) exported in high definition.',
      'Judged on visual storytelling, creativity, transitions, audio sync, and festival vibrancy.'
    ]
  },
  {
    id: 'spot-games',
    title: 'E Football/PES',
    category: 'Non-Management',
    icon: 'gamepad',
    format: 'Individual Participation',
    isTeam: false,
    fee: 150,
    minTeam: 1,
    maxTeam: 1,
    desc: 'Compete head-to-head in mobile E Football/PES knockout matches on campus.',
    rulesSummary: [
      'Individual event; bring your own phone with the game installed.',
      'Authentic Mode only, 6-minute matches, 5 substitutions, preset form.',
      'Complimentary lunch is not included (optional ₹100 add-on available).'
    ],
    rules: [
      'Open to individual participants. Participants must bring their own mobile phone with the game installed (no borrowing during the event).',
      'The game can only be played in Authentic Mode. Total number of substitutions is 5. Default match time is 6 minutes.',
      'Players should only use the recommended player form settings announced before the match. A walkover will be awarded against anyone who alters the form of the players.',
      'If the connection is lost in between, aggregate match score will be considered and remaining time will be given.',
      'The decision taken by tournament admins and judges will be final and binding. Sports keeps discipline, so play fair.'
    ]
  }
];

const GENERAL_GUIDELINES = [
  {
    title: 'Eligibility',
    desc: 'All undergraduate and postgraduate students from any stream/discipline and recognized affiliated colleges are eligible to participate. Students enrolled in professional courses (such as ACCA, CA, CMA, CS, etc.) are also eligible.'
  },
  {
    title: 'College ID & Verification',
    desc: 'A valid College ID card or an official authorization letter from the college authority is mandatory for each participant during spot verification. All members of a team must belong to the same college/institution. There is no restriction on the number of teams/delegates representing a single college.'
  },
  {
    title: 'Event Duration & Schedule',
    desc: 'All core competitions are 2-day events, except Treasure Hunt and IPL Auction (conducted on Day 1), and Business Quiz (conducted on Day 2). Teams failing to report at the specified venue within the stipulated time will be disqualified. Team composition cannot be modified after registration.'
  },
  {
    title: 'Food (Lunch) & Accommodation',
    desc: 'Complimentary lunch and accommodation are provided only to participants of registered main competitions (excluding E-Football/PES and Reel Making). Complimentary accommodation is provided to participants/teams who qualify for Day 2. Paid campus accommodation before Day 1 or for non-qualifiers is ₹100 per person. For E-Football/PES and Reel Making, lunch is an optional ₹100 add-on.'
  },
  {
    title: 'Gadgets & Equipment',
    desc: 'Laptops, mobile phones, chargers, and USB cables will not be provided by the institute. Participants are required to bring their own devices wherever specified in event rules. Writing materials and basic stationery will be provided.'
  },
  {
    title: 'Code of Conduct & Discipline',
    desc: 'The use of cigarettes, alcohol, profanity, catcalling, aggressive behavior, or any form of malpractice or misconduct is strictly prohibited and will result in immediate disqualification. Scorecards will not be disclosed, and decisions of judges and the organizing committee are final and non-negotiable.'
  },
  {
    title: 'Certification',
    desc: 'All registered participants will be awarded an official participation e-certificate within 10 days of the conclusion of the event.'
  }
];

const FACULTY_DATA = [
  { name: 'Dr. Sreesha C H', badge: 'Head of the Department', role: 'Head of the Department & Associate Professor, DCMS', photo: 'assets/faculty/dr-sreesha-ch.webp', highlight: true },
  { name: 'Dr. E. K. Satheesh', badge: 'Senior Professor', role: 'Senior Professor, DCMS, Former Registrar, UoC', photo: 'assets/faculty/prof-ek-satheesh.webp' },
  { name: 'Mr. Hari Kumar C', badge: "Faculty Coordinator • ASCEND '26", role: 'Assistant Professor, DCMS', photo: 'assets/faculty/hari-kumar-c.webp' },
  { name: 'Dr. Natasha P', badge: 'Faculty', role: 'Assistant Professor, DCMS', photo: 'assets/faculty/dr-natasha-p.webp' },
  { name: 'Dr. Aparna Sajeev', badge: 'Faculty', role: 'Assistant Professor, DCMS', photo: 'assets/faculty/dr-aparna-sajeev.webp' },
  { name: 'Dr. Sreedevi E S', badge: 'Guest Faculty', role: 'Guest Lecturer, DCMS', photo: 'assets/faculty/dr-sreedevi-es.webp' },
  { name: 'Dr. Preethi T M', badge: 'Guest Faculty', role: 'Guest Lecturer, DCMS', photo: 'assets/faculty/dr-preethi-tm.webp' },
  { name: 'Dr. Anson C J', badge: 'Guest Faculty', role: 'Guest Lecturer, DCMS', photo: 'assets/faculty/dr-anson-cj.webp' }
];

const FAQ_DATA = [
  {
    q: 'Who can participate in ASCEND \'26?',
    a: 'Undergraduate and postgraduate students from any stream, as well as students in professional courses (ACCA, CA, CMA, CS), from recognized colleges and institutions can participate. A valid college ID card is mandatory at verification.'
  },
  {
    q: 'What are the team sizes and can one college send multiple teams?',
    a: 'Best Manager, Reel Making, and E Football/PES are individual events. Business Quiz is a team of 2, and Best Management Team, Finance Game, Marketing Game, HR Game, IPL Auction, and Treasure Hunt are teams of 4. All members of a team must be from the same institution, and multiple teams per college are allowed.'
  },
  {
    q: 'How much are the registration fees?',
    a: 'Best Manager is ₹500 per participant. Team events are ₹250 per participant (₹500 for Business Quiz; ₹1,000 for 4-member events). Reel Making and E Football/PES are ₹150 per participant.'
  },
  {
    q: 'Are lunch and campus accommodation included?',
    a: 'Complimentary lunch is included for all competitions except Reel Making and E Football/PES (where lunch is an optional ₹100 add-on). Complimentary Day 2 stay is provided for teams/participants who qualify for Day 2; paid campus stay before Day 1 or for non-qualifiers is ₹100 per person.'
  },
  {
    q: 'Are the January 18 & 19, 2027 dates final?',
    a: 'No — those dates are tentative and subject to official confirmation from DCMS, University of Calicut.'
  },
  {
    q: 'How do UPI payment and pass confirmation work?',
    a: 'Submit the registration form to receive your Reference ID (ASC26-XXXXXXX) and UPI QR code. Pay the exact amount, enter your 12-digit UTR number, and submit for desk verification. Once the desk verifies your payment, your pass updates to Confirmed and you receive an email with your PDF pass.'
  }
];

const TEAM_DATA = [
  { name: 'Mohammed Irfan C', role: 'Co-ordinator', category: 'Core Committee', photo: 'assets/team/mohammed-irfan.webp' },
  { name: 'Nandana K U', role: 'Joint Co-ordinator', category: 'Core Committee', photo: 'assets/team/nandana-ku.webp' },
  { name: 'Mukhthar T P', role: 'Convenor', category: 'Core Committee', photo: 'assets/team/mukhthar-tp.webp' },
  { name: 'Fathima Rushda A K', role: 'Joint Convenor', category: 'Core Committee', photo: 'assets/team/fathima-rushda.webp' },
  { name: 'Rohan A', role: 'Finance Lead', category: 'Core Committee', photo: 'assets/team/rohan-a.webp' },
  { name: 'Anagha M V', role: 'Event Manager', category: 'Core Committee', photo: 'assets/team/anagha-mv.webp' },
  { name: 'Ajaydas H', role: 'Promotion Lead', category: 'Core Committee', photo: 'assets/team/ajay-das.webp' },
  { name: 'Anugrah A M', role: 'Invitation Lead', category: 'Core Committee', photo: 'assets/team/anugrah-m.webp' },
  { name: 'Aswathi A K', role: 'Program Co-ordinator', category: 'Core Committee', photo: 'assets/team/aswathi-ak.webp' },
  { name: 'Muhammed Shabeeb K T', role: 'Sponsorship Lead', category: 'Core Committee', photo: 'assets/team/muhammed-shabeeb.webp' },

  { name: 'Hiba Hashim M', role: 'Best Manager Head', category: 'Event Heads', photo: 'assets/team/hiba-hashim.webp' },
  { name: 'Afra T C', role: 'Best Management Team Head', category: 'Event Heads', photo: 'assets/team/afra-tc.webp' },
  { name: 'Shifa Hasain K', role: 'Finance Game Head', category: 'Event Heads', photo: 'assets/team/shifa-hasain.webp' },
  { name: 'Asna Fathima S', role: 'Marketing Game Head', category: 'Event Heads', photo: 'assets/team/asna-fathima.webp' },
  { name: 'Aparna M P', role: 'HR Game Head', category: 'Event Heads', photo: 'assets/team/aparna-mp.webp' },
  { name: 'Adhyasree P', role: 'Business Quiz Head', category: 'Event Heads', photo: 'assets/team/adhyasree-p.webp' },
  { name: 'Jubin Thomas', role: 'IPL Auction Head', category: 'Event Heads', photo: 'assets/team/jubin-thomas.webp' },
  { name: 'Amalnath S', role: 'Treasure Hunt Head', category: 'Event Heads', photo: 'assets/team/amalnath-s.webp' },
  { name: 'Mahitha S', role: 'Reel Making Head', category: 'Event Heads', photo: 'assets/team/mahitha-s.webp' },
  { name: 'Shibin C', role: 'E-Football Head', category: 'Event Heads', photo: 'assets/team/shibin-c.webp' },
  { name: 'Ansaf K', role: 'Spot Games Head', category: 'Event Heads', photo: 'assets/team/ansaf-k.webp' },

  { name: 'Steljo P S', role: 'Volunteer Head', category: 'Committee Heads', photo: 'assets/team/steljo-ps.webp' },
  { name: 'Muhammed Shakir Sadah P P', role: 'Food Head', category: 'Committee Heads', photo: 'assets/team/muhammed-shakir.webp' },
  { name: 'Nidhi Gopinath C', role: 'Judges Head', category: 'Committee Heads', photo: 'assets/team/nidhi-gopinath.webp' },
  { name: 'Muhammed Shabeeb K T', role: 'Technical Head', category: 'Committee Heads', photo: 'assets/team/muhammed-shabeeb.webp' },
  { name: 'Alan Antony E A', role: 'Venue Head', category: 'Committee Heads', photo: 'assets/team/alan-antony.webp' },
  { name: 'Nandhana N', role: 'Cultural Head', category: 'Committee Heads', photo: 'assets/team/nandhana-n.webp' },
  { name: 'Thejus Parol', role: 'Transportation Head', category: 'Committee Heads', photo: 'assets/team/thejus-parol.webp' },
  { name: 'Krishna K R', role: 'Decoration Head', category: 'Committee Heads', photo: 'assets/team/krishna-kr.webp' },
  { name: 'Fathimathul Safa K (MBA)', role: 'Grievance Head', category: 'Committee Heads', photo: 'assets/team/fathimathul-safa.webp' },
  { name: 'Mohammed Shameem V (M.Com)', role: 'Grievance Head', category: 'Committee Heads', photo: 'assets/team/mohammed-shameem.webp' },
  { name: 'Sasma K', role: 'Hospitality Head', category: 'Committee Heads', photo: 'assets/team/sasma-k.webp' }
];

const PAST_SPONSORS = [
  { name: 'State Bank of India (SBI)', logo: 'assets/sponsors/sbi.png' },
  { name: 'Mathrubhumi', logo: 'assets/sponsors/mathrubhumi.png' },
  { name: 'myG Digital Hub', logo: 'assets/sponsors/myg.png' },
  { name: 'Media One', logo: 'assets/sponsors/media-one.png' },
  { name: 'South Indian Bank', logo: 'assets/sponsors/south-indian-bank.png' },
  { name: 'Walkaroo', logo: 'assets/sponsors/walkaroo.png' },
  { name: 'Red FM 93.5', logo: 'assets/sponsors/red-fm.png' },
  { name: 'Club FM', logo: 'assets/sponsors/club-fm.png' },
  { name: 'Salpido', logo: 'assets/sponsors/salpido.png' },
  { name: 'Veranda RACE', logo: 'assets/sponsors/veranda-race.png' },
  { name: 'Rapidrops Fire Protection', logo: 'assets/sponsors/rapidrops.png' },
  { name: 'Skyford Aviation', logo: 'assets/sponsors/skyford.png' },
  { name: 'Santa Monica Study Abroad', logo: 'assets/sponsors/santa-monica.png' },
  { name: 'Leadz Study Abroad', logo: 'assets/sponsors/leadz.png' },
  { name: 'Gadpro', logo: 'assets/sponsors/gadpro.png' },
  { name: 'Trazi Digital Academy', logo: 'assets/sponsors/trazi.png' },
  { name: 'EduIncept', logo: 'assets/sponsors/eduincept.png' },
  { name: 'Algate', logo: 'assets/sponsors/algate.png' },
  { name: 'Ledgergate Academy', logo: 'assets/sponsors/ledgergate.png' },
  { name: 'Gravity Family Salon', logo: 'assets/sponsors/gravity-salon.png' },
  { name: 'Holy Mont International', logo: 'assets/sponsors/holymont.png' },
  { name: 'Mother Rehab Hospital', logo: 'assets/sponsors/mother-rehab.png' },
  { name: 'The Mojito Club', logo: 'assets/sponsors/mojito-club.png' },
  { name: 'Ikkayees', logo: 'assets/sponsors/ikkayees.png' },
  { name: 'UET Entrance Tips', logo: 'assets/sponsors/uet.png' },
  { name: 'Grande Luxe', logo: 'assets/sponsors/grande-luxe.png' },
  { name: 'Lekshya', logo: 'assets/sponsors/lekshya.png' },
  { name: 'Royal Farm Fresh Dairy', logo: 'assets/sponsors/royal-dairy.png' },
  { name: 'Canine Heaven', logo: 'assets/sponsors/canine-heaven.png' },
  { name: 'Real Ice', logo: 'assets/sponsors/real-ice.png' }
];


/* Compact home-page event list. Used at runtime (app.js) and at build time (scripts/build.mjs)
   so the event names are present in the static HTML for search engines. */
function renderHomeEventsList(events) {
  const groups = ['Management', 'Non-Management'];
  const teamLabel = (ev) =>
    ev.maxTeam > 1
      ? (ev.minTeam && ev.minTeam !== ev.maxTeam ? `Team of ${ev.minTeam}\u2013${ev.maxTeam}` : `Team of ${ev.maxTeam}`)
      : 'Individual';
  const feeLabel = (ev) => (ev.maxTeam > 1 ? `\u20B9${ev.fee}/person` : `\u20B9${ev.fee}`);
  return groups
    .map((g) => {
      const items = events.filter((ev) => ev.category === g);
      if (!items.length) return '';
      const rows = items
        .map(
          (ev) => `
        <li>
          <a href="events.html#event-${ev.id}" class="home-event-row">
            <span class="home-event-name">${ev.title}</span>
            <span class="home-event-meta">${teamLabel(ev)} <span aria-hidden="true">\u00B7</span> <strong>${feeLabel(ev)}</strong></span>
          </a>
        </li>`
        )
        .join('');
      return `
      <div class="home-event-group">
        <h3 class="home-event-group-title">${g} (${items.length})</h3>
        <ul class="home-event-list">${rows}
        </ul>
      </div>`;
    })
    .join('');
}
