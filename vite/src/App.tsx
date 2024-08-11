import { FC } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Layout from "./components/Layout";
import Permissions from "./pages/Permissions";
import Permissions_addr_shorten from "./pages/Permissions_addr_shorten";

const App: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          {/* <Route path="/token-management" element={<TokenManagement />} /> */}
          <Route
            // path="/token-management/permissions"
            path="permissions"
            element={<Permissions />}
          />
          <Route
            // path="/token-management/Permissions_addr_shorten"
            path="Permissions_addr_shorten"
            element={<Permissions_addr_shorten />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
