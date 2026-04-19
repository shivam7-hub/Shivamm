import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // --- Mock Database ---
  const MOCK_DATA = {
    opportunities: [
      {
        id: "opp-1",
        type: "job",
        title: "Senior Product Designer",
        company: "DesignCo",
        location: "Remote",
        salary: "$120k - $160k",
        verified: true,
        tags: ["UI/UX", "Product", "Figma"],
        description: "Join our elite design team to build the future of collaborative tools.",
        price: "Free",
        status: "open"
      },
      {
        id: "opp-2",
        type: "internship",
        title: "Software Engineering Intern",
        company: "TechGiant",
        location: "San Francisco, CA",
        salary: "$40/hr",
        verified: true,
        tags: ["Node.js", "React", "Cloud"],
        description: "Summer 2026 internship focused on scalable infrastructure.",
        price: "Free",
        status: "open"
      },
      {
        id: "opp-3",
        type: "freelance",
        title: "Full-stack Developer for Hirex",
        company: "VentureX",
        location: "Remote",
        salary: "$80 - $120/hr",
        verified: false,
        tags: ["React", "Express", "PostgreSQL"],
        description: "Short-term contract to build experimental networking features.",
        price: "Paid",
        status: "open"
      },
      {
        id: "opp-4",
        type: "job",
        title: "AI Infrastructure Engineer",
        company: "NeuralSystems",
        location: "Austin, TX / Remote",
        salary: "$180k - $250k",
        verified: true,
        tags: ["PyTorch", "Kubernetes", "CUDA"],
        description: "Optimize large language model inference at scale.",
        price: "Free",
        status: "open"
      },
      {
        id: "opp-5",
        type: "internship",
        title: "Marketing & Growth Intern",
        company: "Hirex Pro",
        location: "London, UK",
        salary: "£1,200/mo",
        verified: true,
        tags: ["Social Media", "SEO", "Analytics"],
        description: "Learn growth hacking and community management.",
        price: "Free",
        status: "open"
      },
      {
        id: "opp-6",
        type: "job",
        title: "Senior Blockchain Architect",
        company: "CryptoFlow",
        location: "Dubai, UAE",
        salary: "$200k+",
        verified: true,
        tags: ["Solidity", "Rust", "L2s"],
        description: "Design the next generation of decentralized liquidity protocols.",
        price: "Free",
        status: "open"
      }
    ],
    events: [
      {
        id: "evt-1",
        type: "hackathon",
        title: "Build-a-Thon 2026",
        organizer: "DevX Global",
        date: "May 15-17, 2026",
        location: "Online",
        verified: true,
        tags: ["AI", "Web3", "Hackathon"],
        description: "The biggest global AI hackathon with $50k in prizes.",
        price: "Free",
        status: "open"
      },
      {
        id: "evt-2",
        type: "workshop",
        title: "Advanced React Patterns",
        organizer: "Frontend Masters",
        date: "June 2, 2026",
        location: "New York, NY",
        verified: true,
        tags: ["React", "Learning"],
        description: "A deep dive into React 19 and the future of hooks.",
        price: "$49",
        status: "open"
      },
      {
        id: "evt-3",
        type: "hackathon",
        title: "Nexus Offline Hack",
        organizer: "Nexus Labs",
        date: "July 10, 2026",
        location: "Berlin, Germany",
        verified: true,
        tags: ["IoT", "Hardware", "C++"],
        description: "48-hour hardware sprint in the heart of Berlin.",
        price: "$25 (Food/Swag)",
        status: "open"
      },
      {
        id: "evt-4",
        type: "webinar",
        title: "The Future of AI Agents",
        organizer: "OpenAI Forum",
        date: "May 20, 2026",
        location: "Online (Global)",
        verified: true,
        tags: ["AI", "Future", "Webinar"],
        description: "A visionary talk on the impact of autonomous agents in 2027.",
        price: "Free",
        status: "open"
      },
      {
        id: "evt-5",
        type: "hackathon",
        title: "CyberShield Global 3.0",
        organizer: "DefCon One",
        date: "August 5-10, 2026",
        location: "Online",
        verified: true,
        tags: ["Cybersecurity", "CTF", "Prizes"],
        description: "Defensive and offensive security challenges with a $100k prize pool.",
        price: "Free",
        status: "open"
      },
      {
        id: "evt-6",
        type: "webinar",
        title: "Freelancing in 2026",
        organizer: "Upwork Pro",
        date: "May 25, 2026",
        location: "Online",
        verified: false,
        tags: ["Business", "Remote", "Freelance"],
        description: "Strategies to command higher rates in a saturated market.",
        price: "Free",
        status: "open"
      }
    ],
    network: {
      me: {
        name: "Alex Reed",
        role: "Full-stack Developer",
        company: "Freelance",
        connections: 842,
        verified: true,
        avatar: "https://picsum.photos/seed/alex/200/200"
      },
      people: [
        { id: "p1", name: "Sarah Chen", role: "Software Engineer @ Google", status: "connected", avatar: "https://picsum.photos/seed/sarah/200/200" },
        { id: "p2", name: "Marcus Thorne", role: "VP of Product @ Stripe", status: "incoming", avatar: "https://picsum.photos/seed/marcus/200/200" },
        { id: "p3", name: "Alisha Kumar", role: "UI Designer @ Apple", status: "unconnected", avatar: "https://picsum.photos/seed/alisha/200/200" },
        { id: "p4", name: "Jordan Smith", role: "CTO @ StartupX", status: "unconnected", avatar: "https://picsum.photos/seed/jordan/200/200" },
        { id: "p5", name: "Elena Rossi", role: "AI Researcher @ DeepMind", status: "unconnected", avatar: "https://picsum.photos/seed/elena/200/200" },
        { id: "p6", name: "David Kim", role: "Venture Capitalist", status: "unconnected", avatar: "https://picsum.photos/seed/david/200/200" }
      ],
      feed: [
        { id: "f1", category: "markets", title: "APOLLO +18% following quarterly earnings surprise.", ticker: "APOLLO +18%", type: "breaking" },
        { id: "f2", category: "tech", title: "Gemini 3.0 Ultra released with 10M token context window.", type: "tech" },
        { id: "f3", category: "markets", title: "FED keeps rates steady as inflation cools to 2.1%.", ticker: "DOW +1.2%", type: "breaking" }
      ],
      companyPosts: [
        { id: "cp1", company: "Tesla", content: "Excited to announce our new battery tech.", date: "2h ago" }
      ],
      opportunityPosts: [
        { id: "op1", title: "Looking for a mentor in AI Safety", author: "Sarah Chen", date: "4h ago" }
      ]
    }
  };

  let USER_STATE = {
    isAuthenticated: false,
    hasVerifiedHuman: false,
    profileComplete: false,
    registrations: {}, // { itemId: timestamp }
    saves: {}, // { itemId: boolean }
    applications: {} // { itemId: timestamp }
  };

  // --- API Routes ---

  app.get("/api/data", (req, res) => {
    res.json(MOCK_DATA);
  });

  app.get("/api/state", (req, res) => {
    res.json(USER_STATE);
  });

  app.post("/api/auth/verify-human", (req, res) => {
    // Simulate process
    USER_STATE.hasVerifiedHuman = true;
    res.json({ success: true, state: USER_STATE });
  });

  app.post("/api/auth/login", (req, res) => {
    const { email } = req.body;
    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Invalid email" });
    }
    // Simple mock auth
    USER_STATE.isAuthenticated = true;
    res.json({ success: true, state: USER_STATE });
  });

  app.post("/api/auth/onboard", (req, res) => {
    const { name, role } = req.body;
    if (!name || !role) {
      return res.status(400).json({ error: "Name and role are required" });
    }
    
    // Update both global state and session-ish data
    MOCK_DATA.network.me.name = name;
    MOCK_DATA.network.me.role = role;
    USER_STATE.profileComplete = true;
    
    res.json({ success: true, state: USER_STATE, me: MOCK_DATA.network.me });
  });

  app.post("/api/auth/logout", (req, res) => {
    USER_STATE = {
      isAuthenticated: false,
      hasVerifiedHuman: false,
      profileComplete: false,
      registrations: {},
      saves: {},
      applications: {}
    };
    res.json({ success: true, state: USER_STATE });
  });

  app.post("/api/register", (req, res) => {
    const { itemId } = req.body;
    if (!itemId) return res.status(400).json({ error: "No item ID" });
    USER_STATE.registrations[itemId] = new Date().toISOString();
    res.json({ success: true, state: USER_STATE, receipt: `RX-${Math.random().toString(36).substr(2, 9).toUpperCase()}` });
  });

  app.post("/api/apply", (req, res) => {
    const { itemId } = req.body;
    if (!itemId) return res.status(400).json({ error: "No item ID" });
    USER_STATE.applications[itemId] = new Date().toISOString();
    res.json({ success: true, state: USER_STATE, receipt: `APP-${Math.random().toString(36).substr(2, 9).toUpperCase()}` });
  });

  app.post("/api/save", (req, res) => {
    const { itemId, save } = req.body;
    if (!itemId) return res.status(400).json({ error: "No item ID" });
    USER_STATE.saves[itemId] = save;
    res.json({ success: true, state: USER_STATE });
  });

  app.post("/api/cancel", (req, res) => {
    const { itemId } = req.body;
    if (USER_STATE.registrations[itemId]) {
      delete USER_STATE.registrations[itemId];
      return res.json({ success: true, state: USER_STATE, message: "Registration cancelled. Refund initiated." });
    }
    if (USER_STATE.applications[itemId]) {
      delete USER_STATE.applications[itemId];
      return res.json({ success: true, state: USER_STATE, message: "Application withdrawn." });
    }
    res.status(404).json({ error: "Not found" });
  });

  // --- Vite / Static Handling ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hirex Server running on http://localhost:${PORT}`);
  });
}

startServer();
