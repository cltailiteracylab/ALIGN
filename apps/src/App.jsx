import { useState } from "react";
import NavBar from "../../packages/NavBar.jsx";
import ContributionResource from "./components/ContributionResource.jsx";
import MyContributions from "./components/MyContributions.jsx";

export default function App() {
  const [currentPage, setCurrentPage] = useState("contribute-resource");

  const navigate = (page) => {
    const routes = {
      "Contribute a Resource": "contribute-resource",
      "My Contributions": "my-contributions",
    };

    setCurrentPage(routes[page] || page);
  };

  return (
    <>
      <NavBar
        section="faculty"
        currentPage={currentPage}
        onNavigate={navigate}
        onSignOut={() => alert("Sign out is not connected yet.")}
      />
      {currentPage === "contribute-resource" && (
        <ContributionResource onNavigate={navigate} />
      )}
      {currentPage === "my-contributions" && (
        <MyContributions onNavigate={navigate} />
      )}
      {!["contribute-resource", "my-contributions"].includes(currentPage) && (
        <main style={{ padding: "32px" }}>
          <h1>Page not connected yet</h1>
          <p>This page will be added during frontend integration.</p>
        </main>
      )}
    </>
  );
}