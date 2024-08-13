import { FC } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Home from "./pages/Home";
import Layout from "./components/Layout";
import Permissions_1 from "./pages/Permissions_1";
import Permissions_2 from "./pages/Permissions_2";
import Permissions from "./pages/Permissions";
import Permissions_4 from "./pages/Permissions_4";
import Permissions_5 from "./pages/Permissions_5";
import Permissions_6 from "./pages/Permissions_6";

const App: FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          {/* <Route path="/token-management" element={<TokenManagement />} /> */}
          <Route
            // path="/token-management/permissions"
            path="permissions_1"
            element={<Permissions_1 />}
          />
          <Route
            // path="/token-management/Permissions_2"
            path="Permissions_2"
            element={<Permissions_2 />}
          />
          <Route
            // path="/token-management/Permissions_addr_shorten"
            path="Permissions"
            element={<Permissions />}
          />
          <Route
            // path="/token-management/Permissions_addr_shorten"
            path="Permissions_4"
            element={<Permissions_4 />}
          />
          <Route
            // path="/token-management/Permissions_addr_shorten"
            path="Permissions_5"
            element={<Permissions_5 />}
          />
          <Route
            // path="/token-management/Permissions_addr_shorten"
            path="Permissions_6"
            element={<Permissions_6 />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
