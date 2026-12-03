/* 
  Provides a shared navigation bar for both faculty and learner interfaces.
  Handles section-specific navigation links, active page highlighting, and the profile dropdown with sign-out functionality.
*/

import { useState, useRef, useEffect } from "react";
//import alignLogo from "../assets/align-logo.svg";
import "./NavBar.css";

export default function NavBar({
  currentPage,
  onNavigate,
  onSignOut,
  section = "learner",
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const isLearningPage = [
    "dashboard",
    "learning-path",
    "lesson-content",
    "knowledge-check",
  ].includes(currentPage);

  const facultyLinks = [
    { label: "Dashboard", page: "dashboard" },
    { label: "Materials Repository", page: "materials-repository" },
    { label: "Saved Resources", page: "saved-resources" },
    { label: "Contribute a Resource", page: "contribute-resource" },
    { label: "My Contributions", page: "my-contributions" },
  ];

  const learnerLinks = [
    { label: "My Learning", page: "dashboard" },
    { label: "AI Assistant", page: "ai-assistant" },
  ];

  const links = section === "faculty" ? facultyLinks : learnerLinks;

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    }

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, []);

  return (
    <header className="learner-navbar">
      <div className="learner-navbar__container">
        {/* ALIGN BRAND 
        <button
          type="button"
          className="learner-navbar__brand"
          onClick={() => onNavigate("dashboard")}
        >
          <img src={alignLogo} alt="" />
          <span className="learner-navbar__brand-text">
            <strong>ALIGN</strong>
          </span>
        </button>
        */}

        {/* NAVIGATION */}
        <nav className="learner-navbar__links" aria-label="Main navigation">
          {links.map(({ label, page }) => {
            const active =
              section === "learner" && page === "dashboard"
                ? isLearningPage
                : currentPage === page;

            return (
              <button
                key={page}
                type="button"
                className={`learner-navbar__link ${active ? "active" : ""}`}
                onClick={() => onNavigate(page)}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* RIGHT SIDE */}
        <div className="learner-navbar__actions">
          {/* PROFILE DROPDOWN */}
          <div
            className="learner-navbar__profile"
            ref={profileRef}
          >
            <button
              type="button"
              className="learner-navbar__profile-button"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-expanded={profileOpen}
              aria-label="Account menu"
            >
              <span className="learner-navbar__avatar">
                AD
              </span>
              <svg
                className={profileOpen ? "rotated" : ""}
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {profileOpen && (
              <div className="learner-navbar__dropdown">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut?.();
                  }}
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
