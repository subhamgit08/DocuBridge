import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from "react-router-dom";

import { Layout } from "./components/Layout";
import { AuthProvider } from "./lib/auth";
import { CredentialsProvider } from "./lib/credentials";
import { ApiKeys } from "./pages/ApiKeys";
import { Docs } from "./pages/Docs";
import { Extract } from "./pages/Extract";
import { Generate } from "./pages/Generate";
import { Login } from "./pages/Login";
import { Overview } from "./pages/Overview";

export default function App() {
  return (
    <BrowserRouter>
      <CredentialsProvider>
        <AuthProvider>
          <Layout>
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/login" element={<Login />} />
              <Route path="/keys" element={<ApiKeys />} />
              <Route path="/generate" element={<Generate />} />
              <Route path="/extract" element={<Extract />} />
              <Route path="/docs" element={<Docs />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </AuthProvider>
      </CredentialsProvider>
    </BrowserRouter>
  );
}
