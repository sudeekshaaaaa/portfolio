"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";

export default function Home() {
  // ─── STATE MANAGEMENT ──────────────────────────────────────
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [adminSubview, setAdminSubview] = useState("login"); // "login" | "logs"
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState(false);
  const [visitorLogs, setVisitorLogs] = useState([]);
  const [activeSection, setActiveSection] = useState("cover");
  
  // Welcome gate inputs
  const [visitorName, setVisitorName] = useState("");
  const [visitorRelation, setVisitorRelation] = useState("");
  const [gateSubmitting, setGateSubmitting] = useState(false);

  // Contact form inputs
  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMessage, setFormMessage] = useState("");
  const [contactStatus, setContactStatus] = useState("idle"); // "idle" | "submitting" | "success"

  // ─── EFFECTS & UTILITIES ───────────────────────────────────
  
  // Authorization check on load
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      if (urlParams.get("clear") === "true") {
        localStorage.clear();
        sessionStorage.clear();
        window.location.href = "/";
        return;
      }
    }
    const auth = localStorage.getItem("visitorAuthorized") === "true";
    setIsAuthorized(auth);
  }, []);

  // Lock/Unlock body scrolling based on Welcome Gate
  useEffect(() => {
    if (typeof window !== "undefined") {
      document.body.classList.toggle("scroll-locked", !isAuthorized);
    }
  }, [isAuthorized]);

  // Active section tracker (Scrollspy)
  useEffect(() => {
    const handleScroll = () => {
      const sections = ["cover", "about", "education", "skills", "projects", "achievements", "contact"];
      let currentSection = "cover";
      const scrollPosition = window.scrollY + 220; // Trigger threshold

      for (const sectionId of sections) {
        const el = document.getElementById(sectionId);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollPosition >= top && scrollPosition < top + height) {
            currentSection = sectionId;
          }
        }
      }
      setActiveSection(currentSection);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Tagline Typing effect
  const phrases = [
    "web applications.",
    "full-stack solutions.",
    "hardware-software designs.",
    "data visualizations.",
    "computational logic."
  ];
  const [text, setText] = useState("");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [typeSpeed, setTypeSpeed] = useState(80);

  useEffect(() => {
    if (!isAuthorized) return; // Wait for gateway unlock
    
    const currentPhrase = phrases[phraseIndex];
    const timer = setTimeout(() => {
      if (isDeleting) {
        setText(currentPhrase.substring(0, charIndex - 1));
        setCharIndex((prev) => prev - 1);
        setTypeSpeed(40);
      } else {
        setText(currentPhrase.substring(0, charIndex + 1));
        setCharIndex((prev) => prev + 1);
        setTypeSpeed(80);
      }

      if (!isDeleting && charIndex === currentPhrase.length) {
        setIsDeleting(true);
        setTypeSpeed(1800); // Pause at end of phrase
      } else if (isDeleting && charIndex === 0) {
        setIsDeleting(false);
        setPhraseIndex((prev) => (prev + 1) % phrases.length);
        setTypeSpeed(400); // Pause before next phrase
      }
    }, typeSpeed);

    return () => clearTimeout(timer);
  }, [charIndex, isDeleting, phraseIndex, typeSpeed, isAuthorized]);

  // Ambient Particles
  const [particles, setParticles] = useState([]);
  useEffect(() => {
    // Generate initial static batch
    const initial = Array.from({ length: 15 }).map(() => ({
      id: Math.random(),
      left: Math.random() * 100,
      size: Math.random() * 2 + 1,
      duration: Math.random() * 12 + 8,
      delay: Math.random() * 3
    }));
    setParticles(initial);

    // Spawn new ones periodically
    const interval = setInterval(() => {
      setParticles((prev) => [
        ...prev.slice(-20), // Cap max particles
        {
          id: Math.random(),
          left: Math.random() * 100,
          size: Math.random() * 2 + 1,
          duration: Math.random() * 12 + 8,
          delay: 0
        }
      ]);
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  // ─── INTERACTION HANDLERS ──────────────────────────────────

  // Gate submit (Logs visitor)
  const handleGateSubmit = async (e) => {
    e.preventDefault();
    setGateSubmitting(true);

    try {
      const res = await fetch("/api/visitors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: visitorName, relation: visitorRelation })
      });
      
      if (res.ok) {
        localStorage.setItem("visitorAuthorized", "true");
        setIsAuthorized(true);
      } else {
        throw new Error("Failed to log visitor");
      }
    } catch (err) {
      console.warn("Backend error. Simulating local unlock.", err);
      localStorage.setItem("visitorAuthorized", "true");
      setIsAuthorized(true);
    } finally {
      setGateSubmitting(false);
    }
  };

  // Admin login check
  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAdminError(false);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword })
      });

      if (!res.ok) throw new Error("Unauthorized");
      const data = await res.json();

      sessionStorage.setItem("adminToken", data.token);
      setAdminSubview("logs");
      loadVisitorLogs(data.token);
    } catch (err) {
      setAdminError(true);
    }
  };

  // Fetch logged visitors
  const loadVisitorLogs = async (token) => {
    try {
      const res = await fetch("/api/visitors", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setVisitorLogs(data);
      }
    } catch (err) {
      console.error("Failed to load logs:", err);
    }
  };

  // Clear logs
  const handleClearLogs = async () => {
    if (!confirm("Are you sure you want to clear all logs?")) return;
    const token = sessionStorage.getItem("adminToken");
    
    try {
      const res = await fetch("/api/visitors/clear", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setVisitorLogs([]);
      }
    } catch (err) {
      console.error("Failed to clear logs:", err);
    }
  };

  // Contact form submission feedback
  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setContactStatus("submitting");

    // Mimic API delay
    setTimeout(() => {
      setContactStatus("success");
      setFormName("");
      setFormEmail("");
      setFormMessage("");
      
      setTimeout(() => {
        setContactStatus("idle");
      }, 3000);
    }, 1000);
  };

  // Custom smooth scrolling offset jump
  const scrollToSection = (id) => {
    const targetEl = document.getElementById(id);
    if (targetEl) {
      const yOffset = -90; // Offset to clear navbar
      const y = targetEl.getBoundingClientRect().top + window.scrollY + yOffset;
      window.scrollTo({ top: y, behavior: "smooth" });
    }
  };

  const handleResumeClick = (e) => {
    e.preventDefault();
    alert(
      "Sudeeksha's Resume:\nOpening 'resume.pdf'... (In a production deployment, this will link to your resume document)."
    );
  };

  // Parallax Scroll values for Cover Graphic
  const coverRef = useRef(null);
  const { scrollYProgress: coverScrollProgress } = useScroll({
    target: coverRef,
    offset: ["start start", "end start"]
  });
  const graphicY = useTransform(coverScrollProgress, [0, 1], [0, 100]);

  return (<>

      {/* ======== WELCOME GATEWAY MODAL (Framer Motion Exit) ======== */}
      <AnimatePresence>
        {!isAuthorized ? (
          <motion.div
            className="gate-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5 } }}
          >
            <motion.div
              className="gate-card"
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0, transition: { duration: 0.4 } }}
              transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.6 }}
            >
              <div className="gate-card__header">
                <span className="gate-card__edition">Portfolio Access Gateway</span>
                <motion.h2 className="gate-card__title" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "anticipate" }}>S. Sudeeksha</motion.h2>
                <p className="gate-card__subtitle">
                  Please introduce yourself to review the work timeline, projects, and certifications.
                </p>
              </div>
              <form onSubmit={handleGateSubmit} className="form-editorial">
                <div className="form-group-editorial">
                  <input
                    type="text"
                    id="visitorName"
                    className="form-input-editorial"
                    placeholder=" "
                    required
                    autoComplete="name"
                    value={visitorName}
                    onChange={(e) => setVisitorName(e.target.value)}
                  />
                  <label htmlFor="visitorName" className="form-label-editorial">Your Name</label>
                </div>
                <div className="form-group-editorial" style={{ borderBottom: "none", marginTop: "15px" }}>
                  <label htmlFor="visitorRelation" className="form-label-editorial-select">
                    Association / Relationship
                  </label>
                  <select
                    id="visitorRelation"
                    className="form-select-editorial"
                    required
                    value={visitorRelation}
                    onChange={(e) => setVisitorRelation(e.target.value)}
                  >
                    <option value="" disabled>Select relationship...</option>
                    <option value="Recruiter">Recruiter / Talent Acquisition</option>
                    <option value="Interviewer">Interviewer / Engineering Lead</option>
                    <option value="Peer">VIT Classmate / Academic Peer</option>
                    <option value="Faculty">VIT Professor / Faculty Mentor</option>
                    <option value="Friend">Friend / Family</option>
                    <option value="Other">Other visitor</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="form-btn-editorial"
                  style={{ marginTop: "25px", width: "100%" }}
                  disabled={gateSubmitting}
                >
                  <span>{gateSubmitting ? "Entering..." : "Enter Portfolio"}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </button>
              </form>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ======== ADMIN DASHBOARD LOGS OVERLAY (Framer Motion) ======== */}
      <AnimatePresence>
        {isAdminOpen && (
          <motion.div
            className="admin-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              setIsAdminOpen(false);
              setAdminPassword("");
              setAdminError(false);
            }}
          >
            <motion.div
              className="admin-card"
              initial={{ scale: 0.95, y: 30, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.95, y: 30, opacity: 0 }}
              transition={{ ease: [0.16, 1, 0.3, 1], duration: 0.5 }}
              onClick={(e) => e.stopPropagation()} // Stop overlay click
            >
              {/* Close Button */}
              <button
                onClick={() => {
                  setIsAdminOpen(false);
                  setAdminPassword("");
                  setAdminError(false);
                }}
                className="admin-close-btn"
                aria-label="Close Admin Dashboard"
              >
                ×
              </button>

              {/* Login View */}
              {adminSubview === "login" ? (
                <div className="admin-subview">
                  <h3 className="admin-card__title">Admin Authentication</h3>
                  <p className="admin-card__subtitle">Enter passcode to check logged visitor records.</p>
                  <form onSubmit={handleAdminLogin} className="form-editorial">
                    <div className="form-group-editorial">
                      <input
                        type="password"
                        id="adminPassword"
                        className="form-input-editorial"
                        placeholder=" "
                        required
                        autoComplete="current-password"
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                      />
                      <label htmlFor="adminPassword" className="form-label-editorial">Passcode</label>
                    </div>
                    <button type="submit" className="form-btn-editorial" style={{ marginTop: "20px", width: "100%" }}>
                      Verify Passcode
                    </button>
                    {adminError && <p className="admin-error-msg">Invalid credentials. Please try again.</p>}
                  </form>
                </div>
              ) : (
                /* Logs Table View */
                <div className="admin-subview">
                  <div className="admin-logs-header">
                    <h3 className="admin-card__title">Visitor Traffic Log</h3>
                    <button onClick={handleClearLogs} className="form-btn-editorial form-btn-editorial--danger">
                      Clear Data
                    </button>
                  </div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Association</th>
                          <th>Date/Time</th>
                          <th>Metadata (IP & Browser)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visitorLogs.length === 0 ? (
                          <tr>
                            <td colSpan="4" style={{ textAlign: "center", color: "var(--ink-muted)" }}>
                              No visitors logged yet.
                            </td>
                          </tr>
                        ) : (
                          visitorLogs.map((v) => (
                            <tr key={v.id}>
                              <td><strong>{v.name}</strong></td>
                              <td>
                                <span
                                  className="skill-tag-editorial"
                                  style={{ borderColor: "var(--accent-gold)", color: "var(--accent-gold)" }}
                                >
                                  {v.relation}
                                </span>
                              </td>
                              <td>{new Date(v.timestamp).toLocaleString()}</td>
                              <td>IP: {v.ip}<br />UA: {v.userAgent}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ======== BACKGROUND ELEMENTS ======== */}
      <div className="cursor-glow" id="cursorGlow"></div>
      
      {/* Ambient particles container (React mapped render) */}
      <div className="hero__particles">
        {particles.map((p) => (
          <div
            key={p.id}
            className="particle"
            style={{
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDuration: `${p.duration}s`,
              animationDelay: `${p.delay}s`
            }}
          />
        ))}
      </div>

      {/* ======== MAGAZINE NAVIGATION HEADER ======== */}
      <nav className="nav" id="navbar">
        <a href="#cover" className="nav__logo" onClick={(e) => { e.preventDefault(); scrollToSection("cover"); }}>
          S<span>.</span>Sudeeksha
        </a>
        <ul className="nav__links" id="navLinks">
          {["about", "education", "skills", "projects", "achievements", "contact"].map((sec) => (
            <li key={sec}>
              <a
                className={`nav__link ${activeSection === sec ? "nav__link--active" : ""}`}
                href={`#${sec}`}
                onClick={(e) => { e.preventDefault(); scrollToSection(sec); }}
              >
                {sec}
              </a>
            </li>
          ))}
          <li>
            <a className="nav__link nav__link--resume" href="#" onClick={handleResumeClick}>
              Resume
            </a>
          </li>
        </ul>
      </nav>

      {/* ======== MAIN MAGAZINE LAYOUT (Vertical Stack) ======== */}
      <motion.main className="magazine-layout" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8, ease: "anticipate" }}>
        <div className="magazine-scroll-container">

          {/* 1. COVER PAGE (Parallax Graphic and Entrance reveal) */}
          <section id="cover" className="magazine-page cover-page" ref={coverRef}>
            <div className="page-content">
              <motion.div 
                className="cover-header"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="cover-header__volume">Issue 01 // 2026</span>
                <h1 className="cover-header__title">ECSE Chronicles</h1>
              </motion.div>

              <div className="cover-body">
                {/* Parallax SVG Graphic */}
                <motion.svg 
                  className="cover-body__graphic" 
                  viewBox="0 0 100 100" 
                  fill="none" 
                  stroke="currentColor"
                  strokeWidth="1.5" 
                  strokeLinecap="round" 
                  strokeLinejoin="round"
                  style={{ y: graphicY }}
                >
                  <rect x="20" y="20" width="60" height="60" rx="10"></rect>
                  <path d="M50 20v60"></path>
                  <path d="M20 50h60"></path>
                  <circle cx="50" cy="50" r="15" fill="#16161c" stroke="currentColor" strokeWidth="2"></circle>
                  <path d="M45 45l10 10"></path>
                  <path d="M55 45l-10 10"></path>
                </motion.svg>
                
                <motion.h2 
                  className="cover-body__name"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                >
                  S Sudeeksha
                </motion.h2>
                
                <motion.div 
                  className="cover-body__tagline"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: 0.2 }}
                >
                  I build <span>{text}</span>
                  <span className="cover-body__typing-cursor">|</span>
                </motion.div>
              </div>

              <motion.div 
                className="cover-footer"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 1.0, delay: 0.3 }}
              >
                <span className="cover-footer__item">B.Tech VIT Vellore</span>
                <a href="#about" className="cover-footer__btn" onClick={(e) => { e.preventDefault(); scrollToSection("about"); }}>
                  <span>Explore Portfolio</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <polyline points="9 18 15 12 9 6"></polyline>
                  </svg>
                </a>
              </motion.div>
            </div>
          </section>

          {/* Reusable parallax section wrapper */}
          <SectionWrapper id="about" bgNumber="01" headerLabel="01 — About Me">
            <motion.div 
              className="about-grid"
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="editorial-title">The Mind Behind The <span className="gradient-text">System</span>.</h2>
              <p className="about-text drop-cap">
                I am S Sudeeksha, a B.Tech student in Electrical &amp; Computer Science Engineering
                at VIT Vellore (2024–2028). I focus heavily on hardware-software co-design,
                exploring how computational logic interfaces with physical systems.
              </p>
              <p className="about-text">
                My goal is to leverage CS fundamentals to optimize electrical system automation and
                smart grid technologies. I enjoy building responsive frontends, designing databases,
                and competitive programming.
              </p>
              
              <div className="about-info-editorial">
                <div className="about-info-item">
                  <span className="about-info-label">Name</span>
                  <span className="about-info-value">S Sudeeksha</span>
                </div>
                <div className="about-info-item">
                  <span className="about-info-label">Email</span>
                  <span className="about-info-value">sudeekshavit@gmail.com</span>
                </div>
                <div className="about-info-item">
                  <span className="about-info-label">Current Institute</span>
                  <span className="about-info-value">VIT Vellore</span>
                </div>
                <div className="about-info-item">
                  <span className="about-info-label">Status</span>
                  <span className="about-info-value status--available">Open to opportunities</span>
                </div>
              </div>

              <div className="about-socials-editorial">
                <span className="about-info-label">Profiles</span>
                <div className="about-social-links">
                  <a href="https://github.com/sudeekshavit" target="_blank" rel="noreferrer" className="about-social-link">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
                    GitHub
                  </a>
                  <a href="https://linkedin.com/in/sudeekshavit" target="_blank" rel="noreferrer" className="about-social-link">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
                    LinkedIn
                  </a>
                  <a href="https://leetcode.com/sudeekshavit" target="_blank" rel="noreferrer" className="about-social-link">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
                    LeetCode
                  </a>
                </div>
              </div>
            </motion.div>
          </SectionWrapper>

          {/* 3. EDUCATION & EXPERIENCE PAGE */}
          <SectionWrapper id="education" bgNumber="02" headerLabel="02 — Education &amp; Activities">
            <motion.div 
              className="timeline-editorial"
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="editorial-title">Academic &amp; Co-Curricular <span className="gradient-text">Timeline</span>.</h2>

              <div className="timeline-card-editorial">
                <span className="timeline-date-editorial">2024 — 2028 (Expected)</span>
                <h3 className="timeline-role-editorial">B.Tech in Electrical &amp; CS Engineering</h3>
                <span className="timeline-company-editorial">Vellore Institute of Technology (VIT), Vellore</span>
                <ul className="timeline-list-editorial">
                  <li>Focus: Hardware-software co-design &amp; smart grid computing.</li>
                  <li>Relevant coursework: DSA, Digital Logic, Network Theory, OOP.</li>
                </ul>
              </div>

              <div className="timeline-card-editorial">
                <span className="timeline-date-editorial">2024 — Present</span>
                <h3 className="timeline-role-editorial">Technical Core Committee Member</h3>
                <span className="timeline-company-editorial">IEEE Student Branch &amp; Robotics Club, VIT Vellore</span>
                <ul className="timeline-list-editorial">
                  <li>Co-designing embedded logic systems and implementing microcontroller automation.</li>
                  <li>Organized and facilitated multiple coding and engineering workshops on campus.</li>
                </ul>
              </div>

              <div className="timeline-card-editorial">
                <span className="timeline-date-editorial">2022 — 2024</span>
                <h3 className="timeline-role-editorial">Higher Secondary (PCM)</h3>
                <span className="timeline-company-editorial">Maharishi Int. School, Chennai (FIITJEE Program)</span>
                <ul className="timeline-list-editorial">
                  <li>Physics, Chemistry, Math &amp; competitive exam training.</li>
                </ul>
              </div>

              <div className="timeline-card-editorial">
                <span className="timeline-date-editorial">2012 — 2022</span>
                <h3 className="timeline-role-editorial">Secondary Education</h3>
                <span className="timeline-company-editorial">Kendriya Vidyalaya, Tiruvannamalai</span>
                <ul className="timeline-list-editorial">
                  <li>Strong foundation, top percentile academic performance.</li>
                </ul>
              </div>
            </motion.div>
          </SectionWrapper>

          {/* 4. SKILLS PAGE */}
          <SectionWrapper id="skills" bgNumber="03" headerLabel="03 — Skills">
            <motion.div 
              className="skills-grid-editorial"
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="skills-card-editorial">
                <h3 className="skills-title-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 18 22 12 16 6"></polyline><polyline points="8 6 2 12 8 18"></polyline></svg>
                  Programming
                </h3>
                <div className="skills-tags-editorial">
                  <span className="skill-tag-editorial skill-tag-editorial--highlight">Python</span>
                  <span className="skill-tag-editorial">SQL</span>
                  <span className="skill-tag-editorial">C++</span>
                  <span className="skill-tag-editorial">JavaScript</span>
                </div>
                <span className="skill-note-editorial">Python: Proficient | SQL: Intermediate</span>
              </div>

              <div className="skills-card-editorial">
                <h3 className="skills-title-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
                  Web Dev
                </h3>
                <div className="skills-tags-editorial">
                  <span className="skill-tag-editorial">HTML5</span>
                  <span className="skill-tag-editorial">CSS3</span>
                  <span className="skill-tag-editorial">Bootstrap</span>
                  <span className="skill-tag-editorial">React (Basics)</span>
                </div>
              </div>

              <div className="skills-card-editorial">
                <h3 className="skills-title-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="16"></line><line x1="8" y1="12" x2="16" y2="12"></line></svg>
                  Tools &amp; Software
                </h3>
                <div className="skills-tags-editorial">
                  <span className="skill-tag-editorial">MATLAB</span>
                  <span className="skill-tag-editorial">RStudio</span>
                  <span className="skill-tag-editorial">MS Excel</span>
                  <span className="skill-tag-editorial">Oracle DB</span>
                </div>
              </div>

              <div className="skills-card-editorial">
                <h3 className="skills-title-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5z"></path><path d="M2 17l10 5 10-5"></path><path d="M2 12l10 5 10-5"></path></svg>
                  Core
                </h3>
                <div className="skills-tags-editorial">
                  <span className="skill-tag-editorial">RDBMS</span>
                  <span className="skill-tag-editorial">Logic Design</span>
                  <span className="skill-tag-editorial">SDLC</span>
                  <span className="skill-tag-editorial">Data Viz</span>
                </div>
              </div>

              <div className="skills-card-editorial skills-card-editorial--wide" style={{ gridColumn: "span 2" }}>
                <h3 className="skills-title-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                  Academic Specializations &amp; Coursework
                </h3>
                <div className="skills-tags-editorial">
                  <span className="skill-tag-editorial">Data Structures &amp; Algorithms</span>
                  <span className="skill-tag-editorial">Embedded Systems</span>
                  <span className="skill-tag-editorial font-serif">Digital Logic Design</span>
                  <span className="skill-tag-editorial">Microprocessors &amp; Microcontrollers</span>
                  <span className="skill-tag-editorial">Database Management Systems</span>
                  <span className="skill-tag-editorial">Object Oriented Programming</span>
                  <span className="skill-tag-editorial">Network Theory</span>
                </div>
              </div>
            </motion.div>
          </SectionWrapper>

          {/* 5. PROJECTS PAGE */}
          <SectionWrapper id="projects" bgNumber="04" headerLabel="04 — Projects">
            <motion.div 
              className="projects-editorial"
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="editorial-title">Engineered <span className="gradient-text">Feats</span>.</h2>

              <div className="project-card-editorial">
                <div className="project-meta-editorial">
                  <span className="project-cat-editorial">Hardware-Software Co-Design</span>
                  <a href="https://github.com/sudeekshavit/smart-grid-iot" className="project-link-editorial" aria-label="Github link" target="_blank" rel="noreferrer">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
                  </a>
                </div>
                <h3 className="project-title-editorial">IoT Smart Grid Monitor</h3>
                <p className="project-desc-editorial">A hardware-software co-design using Raspberry Pi and Python to monitor smart grid distribution, communication via MQTT protocol, and web dashboard visualization.</p>
                <div className="project-tags-editorial">
                  <span>Raspberry Pi</span>
                  <span>Python</span>
                  <span>MQTT</span>
                  <span>Data Viz</span>
                </div>
              </div>

              <div className="project-card-editorial">
                <div className="project-meta-editorial">
                  <span className="project-cat-editorial">Full Stack Desktop</span>
                  <a href="https://github.com/sudeekshavit/student-crud" className="project-link-editorial" aria-label="Github link" target="_blank" rel="noreferrer">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
                  </a>
                </div>
                <h3 className="project-title-editorial">Student CRUD System</h3>
                <p className="project-desc-editorial">Full-stack desktop records administration in Python and MySQL, with SQL injection protection, transaction controls, and robust error-handling blocks.</p>
                <div className="project-tags-editorial">
                  <span>Python</span>
                  <span>MySQL</span>
                  <span>Tkinter</span>
                  <span>Database Security</span>
                </div>
              </div>

              <div className="project-card-editorial">
                <div className="project-meta-editorial">
                  <span className="project-cat-editorial">Frontend Interface</span>
                  <a href="https://github.com/sudeekshavit/ecommerce-prototype" className="project-link-editorial" aria-label="Web link" target="_blank" rel="noreferrer">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"></path></svg>
                  </a>
                </div>
                <h3 className="project-title-editorial">E-commerce Prototype</h3>
                <p className="project-desc-editorial">Responsive digital marketplace built in HTML5/CSS3/JS, with live cart filter features, interactive carousels, and asset size optimizations.</p>
                <div className="project-tags-editorial">
                  <span>HTML5/CSS3</span>
                  <span>Vanilla JS</span>
                  <span>Responsive design</span>
                  <span>UI/UX</span>
                </div>
              </div>

              <div className="project-card-editorial">
                <div className="project-meta-editorial">
                  <span className="project-cat-editorial">Data Analytics</span>
                </div>
                <h3 className="project-title-editorial">Sales Analytics Dashboard</h3>
                <p className="project-desc-editorial">Processed large transaction datasets using Microsoft Excel formulas (VLOOKUP, Index-Match, Pivot Tables) to visualize margins.</p>
                <div className="project-tags-editorial">
                  <span>MS Excel</span>
                  <span>Data Viz</span>
                  <span>VLOOKUP</span>
                  <span>Business Intelligence</span>
                </div>
              </div>
            </motion.div>
          </SectionWrapper>

          {/* 6. ACHIEVEMENTS PAGE */}
          <SectionWrapper id="achievements" bgNumber="05" headerLabel="05 — Laurels">
            <motion.div 
              className="achievements-editorial"
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="achievement-card-editorial">
                <div className="achievement-icon-editorial">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline></svg>
                </div>
                <h3 className="achievement-title-editorial">Certified Python Dev</h3>
                <p className="achievement-desc-editorial">Mastered decorators, generators, &amp; structures via 40+ hours Udemy course.</p>
              </div>

              <div className="achievement-card-editorial">
                <div className="achievement-icon-editorial">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                </div>
                <h3 className="achievement-title-editorial">DSA Workshop</h3>
                <p className="achievement-desc-editorial">Intensive 2-day deep dive into arrays, lists, &amp; tree traversal structures.</p>
              </div>

              <div className="achievement-card-editorial">
                <div className="achievement-icon-editorial">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"></polyline><polyline points="16 7 22 7 22 13"></polyline></svg>
                </div>
                <h3 className="achievement-title-editorial">Competitive CP</h3>
                <p className="achievement-desc-editorial">Solved 150+ logic/math problems on HackerRank and Programiz.</p>
              </div>

              <div className="achievement-card-editorial">
                <div className="achievement-icon-editorial">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                </div>
                <h3 className="achievement-title-editorial">Academic Honor</h3>
                <p className="achievement-desc-editorial">Consistently recognized in Math and CS throughout schooling.</p>
              </div>
            </motion.div>
          </SectionWrapper>

          {/* 7. CONTACT PAGE */}
          <SectionWrapper id="contact" bgNumber="06" headerLabel="06 — Contact">
            <motion.div 
              className="contact-editorial"
              initial={{ opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="editorial-title">Get In <span className="gradient-text">Touch</span>.</h2>

              <div className="contact-cards-editorial">
                <div className="contact-card-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
                  <div>
                    <span className="contact-card-label">Email</span>
                    <a href="mailto:sudeekshavit@gmail.com" className="contact-card-value">sudeekshavit@gmail.com</a>
                  </div>
                </div>
                <div className="contact-card-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                  <div>
                    <span className="contact-card-label">Phone</span>
                    <a href="tel:+919444406909" className="contact-card-value">+91 9444406909</a>
                  </div>
                </div>
                <div className="contact-card-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
                  <div>
                    <span className="contact-card-label">LinkedIn</span>
                    <a href="https://linkedin.com/in/sudeekshavit" target="_blank" rel="noreferrer" className="contact-card-value">linkedin.com/in/sudeekshavit</a>
                  </div>
                </div>
                <div className="contact-card-editorial">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"></path></svg>
                  <div>
                    <span className="contact-card-label">GitHub</span>
                    <a href="https://github.com/sudeekshavit" target="_blank" rel="noreferrer" className="contact-card-value">github.com/sudeekshavit</a>
                  </div>
                </div>
              </div>

              <form onSubmit={handleContactSubmit} className="form-editorial" id="contactForm">
                <div className="form-group-editorial">
                  <input 
                    type="text" 
                    id="formName" 
                    className="form-input-editorial" 
                    placeholder=" " 
                    required
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                  />
                  <label htmlFor="formName" className="form-label-editorial">Your Name</label>
                </div>
                <div className="form-group-editorial">
                  <input 
                    type="email" 
                    id="formEmail" 
                    className="form-input-editorial" 
                    placeholder=" " 
                    required
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                  />
                  <label htmlFor="formEmail" className="form-label-editorial">Your Email</label>
                </div>
                <div className="form-group-editorial">
                  <textarea 
                    id="formMessage" 
                    className="form-input-editorial" 
                    placeholder=" " 
                    rows="3" 
                    required
                    value={formMessage}
                    onChange={(e) => setFormMessage(e.target.value)}
                  ></textarea>
                  <label htmlFor="formMessage" className="form-label-editorial">Your Message</label>
                </div>
                
                <button type="submit" className="form-btn-editorial" id="submitBtn">
                  <span>{contactStatus === "submitting" ? "Sending..." : contactStatus === "success" ? "Inquiry Sent! ✓" : "Send Inquiry"}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </button>
              </form>
            </motion.div>
          </SectionWrapper>

          {/* 8. BACK COVER PAGE */}
          <section id="back-cover" className="magazine-page back-cover-page">
            <div className="page-content">
              <div className="back-cover-body">
                <h2 className="back-cover-logo">S<span>.</span>Sudeeksha</h2>
                <p className="back-cover-thanks">Thank you for reading.</p>
                <div className="back-cover-details">
                  <p>Electrical &amp; Computer Science Student</p>
                  <p>VIT Vellore, India</p>
                  <p>Issue 01 • Portfolio Edition</p>
                </div>
              </div>

              <div className="back-cover-credits">
                <p>
                  © 2026 S Sudeeksha. Design Inspired by Print Magazines.
                  <button 
                    onClick={() => { setIsAdminOpen(true); setAdminSubview("login"); }}
                    className="admin-trigger-btn" 
                    aria-label="Admin Dashboard"
                    title="Admin Dashboard"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                      <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                    </svg>
                  </button>
                </p>
              </div>
            </div>
          </section>

        </div>
        </motion.main>

  );
}

// ─── REUSABLE SECTION WRAPPER WITH PARALLAX ────────────────
function SectionWrapper({ children, id, bgNumber, headerLabel }) {
  const ref = useRef(null);
  
  // Track scroll position of section relative to viewport
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"]
  });

  // Background page number drifts slower (parallax factor)
  const bgY = useTransform(scrollYProgress, [0, 1], [-80, 80]);

  return (
    <section id={id} className="magazine-page" ref={ref}>
      {bgNumber && (
        <motion.div 
          className="page-bg-number"
          style={{ y: bgY }}
        >
          {bgNumber}
        </motion.div>
      )}
      <div className="page-content">
        <div className="page-header">
          <span className="page-header__issue">Issue 01</span>
          <span className="page-header__section">{headerLabel}</span>
        </div>
        {children}
        <div className="page-footer">
          <span className="page-footer__brand">ECSE Chronicles</span>
          <span className="page-footer__number">PAGE {bgNumber}</span>
        </div>
      </div>
    </section>
  );
}
