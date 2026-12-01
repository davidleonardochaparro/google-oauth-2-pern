// Node modules
import { Route, Routes } from "react-router";

// Custom modules
import "./App.css";
// Import the home element and make a route to it
// Import the auth element and make a route to it
import Auth from "./components/Auth/Auth.tsx";
import Home from "./components/Home/Home.tsx";

function App() {
  return (
    <>
      <Routes>
        <Route path="/home" element={<Home />} />
        <Route path="/auth" element={<Auth />}>
          <Route path="/auth/:logRoute" element={<Auth />} />
        </Route>
        <Route
          path="*"
          element={<h1>This will be the 404 page component for Home</h1>}
        />
      </Routes>
    </>
  );
}

export default App;
