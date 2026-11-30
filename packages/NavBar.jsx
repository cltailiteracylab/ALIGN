
import { useState, useRef, useEffect } from "react";
import alignLogo from "../src/assets/align-logo.svg";
import "./NavBar.css";

export default function NavBar({
  currentPage,
  onNavigate,
  onSignOut,
  section = "learner",
  userName = "",
}) {
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  /* =====================================
     USER INITIALS
  ===================================== */

  function getInitials(name) {
    if (typeof name !== "string" || !name.trim()) {
      return "U";
    }

    const parts = name.trim().split(/\s+/);

    const first = parts[0][0];
    const last =
      parts.length > 1
        ? parts[parts.length - 1][0]
        : "";

    return (first + last).toUpperCase();
  }

  const initials = getInitials(userName);

  /* =====================================
     NAVIGATION LINKS
  ===================================== */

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

  const learningPages = [
    "dashboard",
    "learning-path",
    "module-overview",
    "lesson-content",
    "knowledge-check",
    "module-review",
    "self-assessment",
    "assessment-results",
  ];

  const links =
    section === "faculty" ? facultyLinks : learnerLinks;

  /* =====================================
     PROFILE DROPDOWN
  ===================================== */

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

  function handleNavigate(page) {
    setProfileOpen(false);
    onNavigate?.(page);
  }

  function handleSignOut() {
    setProfileOpen(false);
    onSignOut?.();
  }

  /* ------- */

  return (
    <header className="learner-navbar">
      <div className="learner-navbar__container">

        {/* ALIGN BRAND */}

        <button
          type="button"
          className="learner-navbar__brand"
          onClick={() => handleNavigate("dashboard")}
          aria-label="ALIGN Dashboard"
        >
          <img src={alignLogo} alt="" />

          <span className="learner-navbar__brand-text">
            <strong>ALIGN</strong>
          </span>
        </button>

        {/* NAVIGATION */}

        <nav
          className="learner-navbar__links"
          aria-label={
            section === "faculty"
              ? "Faculty navigation"
              : "Learner navigation"
          }
        >
          {links.map(({ label, page }) => {
            const active =
              section === "learner" && page === "dashboard"
                ? learningPages.includes(currentPage)
                : currentPage === page;

            return (
              <button
                key={page}
                type="button"
                className={`learner-navbar__link ${
                  active ? "active" : ""
                }`}
                onClick={() => handleNavigate(page)}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* PROFILE */}

        <div className="learner-navbar__actions">
          <div
            className="learner-navbar__profile"
            ref={profileRef}
          >
            <button
              type="button"
              className="learner-navbar__profile-button"
              onClick={() =>
                setProfileOpen((previous) => !previous)
              }
              aria-expanded={profileOpen}
              aria-label="Account menu"
            >
              <span className="learner-navbar__avatar">
                {initials}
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
                  onClick={handleSignOut}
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
