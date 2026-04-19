import { initializeApp } from 'firebase/app';
import { getFirestore, setDoc, doc } from 'firebase/firestore';
import firebaseConfig from './firebase-applet-config.json' assert { type: "json" };

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const MOCK_DATA = {
    opportunities: [
      { id: "opp-1", type: "job", title: "Senior Product Designer", company: "DesignCo", location: "Remote", salary: "$120k - $160k", verified: true, tags: ["UI/UX", "Product", "Figma"], description: "Join our elite design team to build the future of collaborative tools.", price: "Free", status: "open" },
      { id: "opp-2", type: "internship", title: "Software Engineering Intern", company: "TechGiant", location: "San Francisco, CA", salary: "$40/hr", verified: true, tags: ["Node.js", "React", "Cloud"], description: "Summer 2026 internship focused on scalable infrastructure.", price: "Free", status: "open" },
      { id: "opp-3", type: "freelance", title: "Full-stack Developer for Hirex", company: "VentureX", location: "Remote", salary: "$80 - $120/hr", verified: false, tags: ["React", "Express", "PostgreSQL"], description: "Short-term contract to build experimental networking features.", price: "Paid", status: "open" },
      { id: "opp-4", type: "job", title: "AI Infrastructure Engineer", company: "NeuralSystems", location: "Austin, TX / Remote", salary: "$180k - $250k", verified: true, tags: ["PyTorch", "Kubernetes", "CUDA"], description: "Optimize large language model inference at scale.", price: "Free", status: "open" },
      { id: "opp-5", type: "internship", title: "Marketing & Growth Intern", company: "Hirex Pro", location: "London, UK", salary: "£1,200/mo", verified: true, tags: ["Social Media", "SEO", "Analytics"], description: "Learn growth hacking and community management.", price: "Free", status: "open" },
      { id: "opp-6", type: "job", title: "Senior Blockchain Architect", company: "CryptoFlow", location: "Dubai, UAE", salary: "$200k+", verified: true, tags: ["Solidity", "Rust", "L2s"], description: "Design the next generation of decentralized liquidity protocols.", price: "Free", status: "open" }
    ],
    events: [
      { id: "evt-1", type: "hackathon", title: "Build-a-Thon 2026", organizer: "DevX Global", date: "May 15-17, 2026", location: "Online", verified: true, tags: ["AI", "Web3", "Hackathon"], description: "The biggest global AI hackathon with $50k in prizes.", price: "Free", status: "open" },
      { id: "evt-2", type: "workshop", title: "Advanced React Patterns", organizer: "Frontend Masters", date: "June 2, 2026", location: "New York, NY", verified: true, tags: ["React", "Learning"], description: "A deep dive into React 19 and the future of hooks.", price: "$49", status: "open" },
      { id: "evt-3", type: "hackathon", title: "Nexus Offline Hack", organizer: "Nexus Labs", date: "July 10, 2026", location: "Berlin, Germany", verified: true, tags: ["IoT", "Hardware", "C++"], description: "48-hour hardware sprint in the heart of Berlin.", price: "$25 (Food/Swag)", status: "open" },
      { id: "evt-4", type: "webinar", title: "The Future of AI Agents", organizer: "OpenAI Forum", date: "May 20, 2026", location: "Online (Global)", verified: true, tags: ["AI", "Future", "Webinar"], description: "A visionary talk on the impact of autonomous agents in 2027.", price: "Free", status: "open" },
      { id: "evt-5", type: "hackathon", title: "CyberShield Global 3.0", organizer: "DefCon One", date: "August 5-10, 2026", location: "Online", verified: true, tags: ["Cybersecurity", "CTF", "Prizes"], description: "Defensive and offensive security challenges with a $100k prize pool.", price: "Free", status: "open" },
      { id: "evt-6", type: "webinar", title: "Freelancing in 2026", organizer: "Upwork Pro", date: "May 25, 2026", location: "Online", verified: false, tags: ["Business", "Remote", "Freelance"], description: "Strategies to command higher rates in a saturated market.", price: "Free", status: "open" }
    ]
};

async function seed() {
    console.log("Seeding opportunities...");
    for (const opp of MOCK_DATA.opportunities) {
        await setDoc(doc(db, 'opportunities', opp.id), opp);
    }
    console.log("Seeding events...");
    for (const evt of MOCK_DATA.events) {
        await setDoc(doc(db, 'events', evt.id), evt);
    }
    console.log("Seed complete!");
    process.exit(0);
}

seed().catch(err => {
    console.error(err);
    process.exit(1);
});
