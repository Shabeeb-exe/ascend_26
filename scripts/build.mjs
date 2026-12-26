import fs from 'fs';
import path from 'path';
import vm from 'vm';

const ROOT = process.cwd();
const SRC = path.join(ROOT, 'src');
const PAGES_DIR = path.join(SRC, 'pages');
const PARTIALS_DIR = path.join(SRC, 'partials');

const headerTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'header.html'), 'utf8');
const footerTpl = fs.readFileSync(path.join(PARTIALS_DIR, 'footer.html'), 'utf8');

const PAGES = [
  {
    file: 'index.html',
    nav: 'home',
    canonical: 'https://ascend26.vercel.app/',
    title: "ASCEND '26 | 27th National Level Management Fest — DCMS, University of Calicut",
    description: "ASCEND '26 is the 27th National Level Management Fest hosted by the Department of Commerce and Management Studies (DCMS), University of Calicut.",
    includeEventJsonLd: true
  },
  {
    file: 'events.html',
    nav: 'events',
    canonical: 'https://ascend26.vercel.app/events',
    title: "Competitions & Rules | ASCEND '26 — DCMS, University of Calicut",
    description: 'Explore all 10 management and non-management competitions, entry fees, team sizes, and official rules for ASCEND 26.'
  },
  {
    file: 'register.html',
    nav: 'register',
    canonical: 'https://ascend26.vercel.app/register',
    title: "Register & Check Pass | ASCEND '26 — DCMS, University of Calicut",
    description: "Register your individual or college team entry, calculate fees, pay via UPI, and check your ASCEND '26 pass status."
  },
  {
    file: 'sponsors.html',
    nav: 'sponsors',
    canonical: 'https://ascend26.vercel.app/sponsors',
    title: "Sponsors & Partners | ASCEND '26 — DCMS, University of Calicut",
    description: "Partner with ASCEND '26 at the Department of Commerce and Management Studies, University of Calicut."
  },
  {
    file: 'about.html',
    nav: 'about',
    canonical: 'https://ascend26.vercel.app/about',
    title: "About DCMS, Faculty & Team | ASCEND '26 — University of Calicut",
    description: "Meet the Department of Commerce and Management Studies (DCMS) faculty and the student organizing team behind ASCEND '26."
  },
  {
    file: 'contact.html',
    nav: 'contact',
    canonical: 'https://ascend26.vercel.app/contact',
    title: "Contact & Directions | ASCEND '26 — DCMS, University of Calicut",
    description: "Contact details and campus directions for ASCEND '26 at DCMS, University of Calicut, Thenhipalam, Kerala."
  },
  {
    file: 'policies.html',
    nav: 'policies',
    canonical: 'https://ascend26.vercel.app/policies',
    title: "Policies & Terms | ASCEND '26 — DCMS, University of Calicut",
    description: "Refund, cancellation, privacy, and festival policies for ASCEND '26."
  }
];

const EVENT_JSON_LD = `<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Event",
  "name": "ASCEND '26 — 27th National Level Management Fest",
  "description": "27th National Level Management Fest hosted by the Department of Commerce and Management Studies (DCMS), University of Calicut.",
  "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
  "eventStatus": "https://schema.org/EventScheduled",
  "startDate": "2027-02-01T09:00:00+05:30",
  "endDate": "2027-02-02",
  "location": {
    "@type": "Place",
    "name": "Department of Commerce and Management Studies (DCMS), University of Calicut",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Thenhipalam",
      "addressLocality": "Malappuram",
      "addressRegion": "Kerala",
      "postalCode": "673635",
      "addressCountry": "IN"
    }
  },
  "organizer": {
    "@type": "Organization",
    "name": "Department of Commerce and Management Studies (DCMS), University of Calicut",
    "url": "https://ascend26.vercel.app/"
  },
  "image": "https://ascend26.vercel.app/og-image.png",
  "url": "https://ascend26.vercel.app/"
}
</script>`;

const dataSandbox = {};
vm.createContext(dataSandbox);
vm.runInContext(
  fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8') + '\n;this.__out = { EVENTS_DATA, renderHomeEventsList };',
  dataSandbox
);
const HOME_EVENTS_HTML = dataSandbox.__out.renderHomeEventsList(dataSandbox.__out.EVENTS_DATA);

for (const page of PAGES) {
  const mainHtml = fs.readFileSync(path.join(PAGES_DIR, page.file), 'utf8').replaceAll('{{HOME_EVENTS_LIST}}', HOME_EVENTS_HTML);
  const activeAttr = (key) => (page.nav === key ? ' aria-current="page" class="nav-link is-active"' : ' class="nav-link"');

  const header = headerTpl
    .replaceAll('{{NAV_EVENTS_ATTR}}', activeAttr('events'))
    .replaceAll('{{NAV_REGISTER_ATTR}}', activeAttr('register'))
    .replaceAll('{{NAV_SPONSORS_ATTR}}', activeAttr('sponsors'))
    .replaceAll('{{NAV_ABOUT_ATTR}}', activeAttr('about'))
    .replaceAll('{{NAV_CONTACT_ATTR}}', activeAttr('contact'));

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${page.title}</title>
  <meta name="description" content="${page.description}" />
  <link rel="canonical" href="${page.canonical}" />
  <link rel="preload" href="assets/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="css/styles.css?v=4.0" />
  <link rel="stylesheet" href="css/tailwind.css?v=4.0" />
  <meta name="theme-color" content="#FAF7F2" />
  <link rel="icon" type="image/svg+xml" href="favicon.svg" />
  <link rel="apple-touch-icon" href="apple-touch-icon.png" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="ASCEND '26" />
  <meta property="og:title" content="${page.title}" />
  <meta property="og:description" content="${page.description}" />
  <meta property="og:url" content="${page.canonical}" />
  <meta property="og:image" content="https://ascend26.vercel.app/og-image.png" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${page.title}" />
  <meta name="twitter:description" content="${page.description}" />
  <meta name="twitter:image" content="https://ascend26.vercel.app/og-image.png" />
  ${page.includeEventJsonLd ? EVENT_JSON_LD : ''}
</head>
<body data-page="${page.nav}">
  <a href="#main-content" class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded focus:bg-amber-500 focus:text-black focus:font-bold">Skip to content</a>
${header}
  <main id="main-content" class="flex-grow">
${mainHtml}
  </main>
${footerTpl}
  <div id="toast" role="status" aria-live="polite">
    <svg class="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
    </svg>
    <span id="toastText">Done</span>
  </div>
  <script src="js/vendor/qrcode.js"></script>
  <script src="js/data.js?v=4.0"></script>
  <script src="js/app.js?v=4.0"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(ROOT, page.file), html, 'utf8');
  console.log('Built', page.file);
}
