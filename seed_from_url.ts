import { initializeApp } from 'firebase/app';
import { getFirestore, setDoc, doc } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json' assert { type: "json" };

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const URL_DATA = {
  hackathons: [{"details":"A fast-paced, team-based hackathon focused on practical AI products. Build an end-to-end prototype with a crisp pitch and measurable impact.","domain":["AI","Product","LLMs"],"duration":"36 hours","fee":499,"id":"hx-hack-neoai","mode":"offline","reviews":[{"name":"Shivam","rating":5,"text":"Great event, well organized. Mentors were super helpful."},{"name":"Aryan","rating":4,"text":"Solid problems and smooth registration process."},{"name":"Mayuresh","rating":5,"text":"Loved the venue and the judging quality."},{"name":"Shradha","rating":4,"text":"Well-managed schedule and good networking."}],"startAt":"2026-04-24T10:00:00Z","teamSize":"2\u20134","title":"NeoAI Build Sprint","trust":92,"type":"hackathon","venue":"Bengaluru \u2022 Hirex Arena","verified":true},{"details":"A clean, web-first hackathon with starter kits and short technical workshops. Great for students who want a realistic sprint experience.","domain":["Web","DevTools","Open Source"],"duration":"24 hours","fee":0,"id":"hx-hack-blueweb","mode":"online","reviews":[{"name":"M.S.Dhoni","rating":5,"text":"Very useful workshop + hack combo. Great resources."},{"name":"Virat Kohli","rating":4,"text":"Smooth and beginner-friendly. Good pacing."},{"name":"Rohit Sharma","rating":4,"text":"Loved the project themes and quick feedback."}],"startAt":"2026-04-21T10:00:00Z","teamSize":"1\u20133","title":"BlueWeb Hackfest","trust":88,"type":"hackathon","venue":"Online \u2022 Live Rooms","verified":true},{"details":"Build secure fintech workflows\u2014onboarding, fraud checks, and reconciliation. Includes a product track and a security track with focused evaluations.","domain":["FinTech","Data","Security"],"duration":"48 hours","fee":799,"id":"hx-hack-fintech","mode":"offline","reviews":[{"name":"Ishaan Gupta","rating":4,"text":"Challenging tracks, good judges, realistic use-cases."},{"name":"Meera Nair","rating":3,"text":"Great content, though onboarding could be tighter."}],"startAt":"2026-04-30T10:00:00Z","teamSize":"3\u20135","title":"FinTech Forge Weekend","trust":79,"type":"hackathon","venue":"Mumbai \u2022 Skyline Hub","verified":false}],
  seminars: [{"details":"A structured seminar on portfolios, interview prep, and building momentum with consistent projects.","duration":"75 mins","fee":0,"host":"Hirex Community","id":"hx-sem-career","mode":"online","organizer":"TechTalks India","reviews":[{"name":"Ananya","rating":5,"text":"Great clarity and actionable steps."},{"name":"Vikram","rating":4,"text":"Very helpful Q&A session."}],"startAt":"2026-04-19T10:00:00Z","title":"Career Roadmaps: From Student to SDE","trust":90,"type":"seminar","verified":true},{"details":"Learn realistic threat modeling in small steps and apply it to common product features.","duration":"90 mins","fee":299,"host":"SecureOps Guild","id":"hx-sem-cyber","mode":"offline","organizer":"SecureOps Guild","reviews":[{"name":"Harsh","rating":4,"text":"Good examples and simple frameworks."},{"name":"Nidhi","rating":4,"text":"Made security feel approachable."}],"startAt":"2026-04-25T10:00:00Z","title":"Security for Builders: Practical Threat Modeling","trust":82,"type":"seminar","verified":false}],
  workshops: [{"details":"Learn spacing, hierarchy, and component thinking. Includes a mini design-audit framework and practical templates.","domain":["UI/UX","Design Systems"],"duration":"2 hours","fee":199,"id":"hx-ws-uiux","mode":"online","organizer":"Hirex Studio","reviews":[{"name":"Priya","rating":5,"text":"Very useful workshop. Clear structure and examples."},{"name":"Kabir","rating":4,"text":"Great pacing and hands-on exercises."},{"name":"Sanjay","rating":5,"text":"Clean explanations and super practical tips."}],"startAt":"2026-04-20T10:00:00Z","title":"Modern UI/UX for Product Teams","trust":94,"type":"workshop","verified":true},{"details":"A practical workshop covering deployment patterns, monitoring signals, and reliability basics for ML systems.","domain":["AI","MLOps","Cloud"],"duration":"4 hours","fee":0,"id":"hx-ws-mlops","mode":"offline","organizer":"CloudCraft Academy","reviews":[{"name":"Tanvi","rating":4,"text":"Good hands-on labs. Helpful instructor."},{"name":"Rohit","rating":4,"text":"Solid intro and realistic deployment scenarios."}],"startAt":"2026-04-27T10:00:00Z","title":"MLOps Starter: Deploy & Monitor","trust":87,"type":"workshop","verified":true}],
  opportunities: {
    freelancing: [{"budget":12000,"company":"NovaMart","details":"Audit spacing, hierarchy, and conversion flow. Deliver a refreshed UI with 3 sections, responsive layout, and component guidelines.","domain":["UI/UX","Web"],"duration":"1 week","fee":0,"id":"hx-free-ui-audit","reviews":[{"name":"Farhan","rating":5,"text":"The client brief was clear; proposal submission was smooth."},{"name":"Shreya","rating":4,"text":"Good listing quality and quick responses."}],"title":"Landing Page UI Audit + Refresh","trust":93,"type":"freelance","verified":true},{"budget":18000,"company":"FinSight","details":"Integrate a mock payment provider and implement basic receipt email simulation (no real emails).","domain":["Backend","API"],"duration":"10 days","fee":0,"id":"hx-free-backend-api","reviews":[{"name":"Akash","rating":4,"text":"Budget and duration were realistic."}],"title":"API Integration (Payments Mock)","trust":77,"type":"freelance","verified":false},{"budget":25000,"company":"QuickStart Tech","details":"Fix 3 specific bugs in an existing React Native codebase and deploy to TestFlight.","domain":["Mobile","React Native"],"duration":"2 weeks","fee":0,"id":"hx-free-mobile-app","reviews":[{"name":"Sneha","rating":4,"text":"Clear instructions, prompt payment."},{"name":"Arjun","rating":5,"text":"Excellent client to work with."}],"title":"React Native App Fixes","trust":88,"type":"freelance","verified":true}],
    internships: [{"company":"CloudCraft Academy","details":"Build datasets, train baseline models, and help with evaluation harnesses. Weekly mentor check-ins.","domain":["AI","Data"],"fee":0,"id":"hx-int-ml","location":"Online","mode":"online","paid":true,"reviews":[{"name":"Pooja","rating":5,"text":"Great mentorship and clear tasks."},{"name":"Yash","rating":4,"text":"Good learning curve and friendly team."}],"schedule":"Part-time","stipend":15000,"title":"ML Intern","trust":89,"type":"internship","verified":true},{"company":"Hirex Studio","details":"Help run user interviews, convert insights into specs, and support experiments on onboarding flows.","domain":["Product","Research"],"fee":0,"id":"hx-int-product","location":"Delhi (On-site)","mode":"offline","paid":false,"reviews":[{"name":"Srishti","rating":4,"text":"Great exposure to real product work."}],"schedule":"Full-time","stipend":0,"title":"Product Intern","trust":86,"type":"internship","verified":true},{"company":"Creative Minds","details":"Assist our lead designers in creating sleek mobile interfaces. Great opportunity for building your portfolio.","domain":["Design","Figma"],"fee":0,"id":"hx-int-design","location":"Remote","mode":"online","paid":true,"reviews":[{"name":"Neha","rating":5,"text":"Very supportive leads and flexible hours."}],"schedule":"Part-time","stipend":10000,"title":"UI/UX Design Intern","trust":92,"type":"internship","verified":true},{"company":"BrandBoosters","details":"Help curate content and manage campaigns. Unpaid, but offers a strong recommendation letter and hands-on experience.","domain":["Marketing","Social Media"],"fee":0,"id":"hx-int-marketing","location":"Mumbai (Hybrid)","mode":"offline","paid":false,"reviews":[{"name":"Rahul","rating":3,"text":"Unpaid, but good for raw experience."}],"schedule":"Part-time","stipend":0,"title":"Social Media Intern","trust":75,"type":"internship","verified":false}],
    jobs: [{"company":"BluePeak Labs","details":"Build crisp UI experiences with strong component discipline. You'll collaborate with designers and ship weekly improvements.","domain":["Web","UI"],"fee":0,"id":"hx-job-frontend","location":"Remote (India)","reviews":[{"name":"Nitin","rating":5,"text":"Quick application flow and transparent updates."},{"name":"Ira","rating":4,"text":"Clear role description and responsive recruiter."}],"salaryMaxLPA":14,"salaryMinLPA":8,"title":"Frontend Engineer (React)","trust":91,"type":"job","verified":true},{"company":"FinSight","details":"Work on dashboards and insights that power product decisions. Strong SQL + visualization focus.","domain":["Data","BI"],"fee":0,"id":"hx-job-data","location":"Pune (Hybrid)","reviews":[{"name":"Madhav","rating":4,"text":"The requirements were realistic and well scoped."}],"salaryMaxLPA":10,"salaryMinLPA":6,"title":"Data Analyst","trust":78,"type":"job","verified":false},{"company":"NextGen AI","details":"Design scalable microservices and integrate LLM models into production APIs. Requires strong system design skills.","domain":["Backend","AI"],"fee":0,"id":"hx-job-backend","location":"Bengaluru (On-site)","reviews":[{"name":"Aditya","rating":5,"text":"Challenging interview but a great team to work with."}],"salaryMaxLPA":20,"salaryMinLPA":12,"title":"Backend Developer (Python/Django)","trust":95,"type":"job","verified":true}]
  },
  people: [{"id":"usr-1","mutual":14,"name":"Aditi Sharma","role":"Product Manager","skills":["Product","Growth","Analytics"],"status":"none","avatar":"https://picsum.photos/seed/aditi/200/200"},{"id":"usr-2","mutual":9,"name":"Kunal Mehta","role":"Software Engineer","skills":["Backend","API","Python"],"status":"connected","avatar":"https://picsum.photos/seed/kunal/200/200"},{"id":"usr-3","mutual":5,"name":"Riya Singh","role":"Data Analyst","skills":["SQL","Power BI","Finance"],"status":"incoming","avatar":"https://picsum.photos/seed/riya/200/200"},{"id":"usr-4","mutual":11,"name":"Dev Patel","role":"UI/UX Designer","skills":["Figma","Design Systems","Research"],"status":"none","avatar":"https://picsum.photos/seed/dev/200/200"},{"id":"usr-5","mutual":6,"name":"Meera Nair","role":"Marketing Specialist","skills":["Marketing","Content","Brand"],"status":"none","avatar":"https://picsum.photos/seed/meera/200/200"},{"id":"usr-6","mutual":4,"name":"Harsh Verma","role":"Cybersecurity Engineer","skills":["Security","SOC","Cloud"],"status":"connected","avatar":"https://picsum.photos/seed/harsh/200/200"}],
  feed: [{"at":"2026-04-18T23:16:49.874439Z","breaking":true,"category":"markets","id":"nx1","ticker":"APOLLO +18%","title":"Apollo Micro Systems surged 18% on a government license for missile manufacturing"},{"at":"2026-04-18T23:14:49.874482Z","breaking":true,"category":"markets","id":"nx2","ticker":"GUJGAS +8%","title":"Gujarat Gas jumped 8% following a rating upgrade to 'buy'"},{"at":"2026-04-18T23:12:49.874488Z","breaking":true,"category":"markets","id":"n1","ticker":"NIFTY 50 +0.58%","title":"Nifty reclaims 24,200 as IT majors lift benchmarks"},{"at":"2026-04-18T22:59:49.874492Z","breaking":false,"category":"markets","id":"n2","ticker":"SENSEX +0.41%","title":"Sensex extends gains; investors watch currency and crude"},{"at":"2026-04-18T23:10:49.874496Z","breaking":true,"category":"tech","id":"n5","ticker":"AI HUB","title":"Chip majors signal sustained AI accelerator demand through 2026"}],
  posts: [{"company":"BluePeak Labs","description":"Need strong React fundamentals, API integration.","id":"req-1","kind":"Job","title":"Hiring: Junior Frontend Engineer"},{"company":"NovaMart","description":"Looking for UI experts to audit journeys.","id":"req-2","kind":"Service","title":"Need UI Audit Consultant"},{"company":"FinSight","description":"Internship role for dashboarding, reporting.","id":"op-1","kind":"Hiring need","title":"Hiring Need: Data Intern"},{"company":"SecureOps Guild","description":"Entry role for threat detection.","id":"op-2","kind":"Job","title":"Open Requirement: Security Analyst"}]
};

async function seed() {
  console.log("Seeding new data from reference URL...");

  // Seed Feed
  for (const f of URL_DATA.feed) {
    await setDoc(doc(db, 'feed', f.id), f);
  }

  // Seed Posts
  for (const p of URL_DATA.posts) {
    await setDoc(doc(db, 'networking_posts', p.id), p);
  }

  // Seed Events
  for (const h of URL_DATA.hackathons) {
    await setDoc(doc(db, 'events', h.id), {
      id: h.id,
      type: 'hackathon',
      title: h.title,
      organizer: h.venue.split(' \u2022 ')[0],
      date: h.startAt,
      location: h.venue,
      verified: h.verified,
      tags: h.domain,
      description: h.details,
      price: h.fee === 0 ? "Free" : `\u20b9${h.fee}`,
      status: "open"
    });
  }

  for (const s of URL_DATA.seminars) {
    await setDoc(doc(db, 'events', s.id), {
      id: s.id,
      type: 'webinar',
      title: s.title,
      organizer: s.organizer,
      date: s.startAt,
      location: s.host,
      verified: s.verified,
      tags: ["Career", "Seminar"],
      description: s.details,
      price: s.fee === 0 ? "Free" : `\u20b9${s.fee}`,
      status: "open"
    });
  }

  for (const w of URL_DATA.workshops) {
    await setDoc(doc(db, 'events', w.id), {
      id: w.id,
      type: 'workshop',
      title: w.title,
      organizer: w.organizer,
      date: w.startAt,
      location: w.mode === 'online' ? 'Online' : 'Offline',
      verified: w.verified,
      tags: w.domain,
      description: w.details,
      price: w.fee === 0 ? "Free" : `\u20b9${w.fee}`,
      status: "open"
    });
  }

  // Seed Opportunities
  for (const j of URL_DATA.opportunities.jobs) {
    await setDoc(doc(db, 'opportunities', j.id), {
      id: j.id,
      type: 'job',
      title: j.title,
      company: j.company,
      location: j.location,
      verified: j.verified,
      tags: j.domain,
      description: j.details,
      price: "Free",
      salary: `\u20b9${j.salaryMinLPA}L - \u20b9${j.salaryMaxLPA}L`,
      status: "open"
    });
  }

  for (const i of URL_DATA.opportunities.internships) {
    await setDoc(doc(db, 'opportunities', i.id), {
      id: i.id,
      type: 'internship',
      title: i.title,
      company: i.company,
      location: i.location,
      verified: i.verified,
      tags: i.domain,
      description: i.details,
      price: "Free",
      salary: i.stipend === 0 ? "Unpaid" : `\u20b9${i.stipend}/mo`,
      status: "open"
    });
  }

  for (const f of URL_DATA.opportunities.freelancing) {
    await setDoc(doc(db, 'opportunities', f.id), {
      id: f.id,
      type: 'freelance',
      title: f.title,
      company: f.company,
      location: f.domain.join(', '),
      verified: f.verified,
      tags: f.domain,
      description: f.details,
      price: "Paid",
      salary: `\u20b9${f.budget}`,
      status: "open"
    });
  }

  // Seed Network
  for (const p of URL_DATA.people) {
    await setDoc(doc(db, 'people', p.id), p);
  }

  console.log("Seed complete!");
  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
