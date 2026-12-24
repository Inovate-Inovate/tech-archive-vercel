import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import "./index.css";
import LoginPage from "./pages/login";
import RegisterPage from "./pages/register";
import CreatePasswordPage from "./pages/createPassword";
import FeedPage from "./pages/feed";
import CreatePostPage from "./pages/createPost";
import ComponentTest from "./pages/componentTest";
import ResetPasswordPage from "./pages/resetPassword";
import PostPage from "./pages/post";
import ProfilePage from "./pages/userProfile";
import SavedPostsPage from "./pages/savedPosts";
import ProtectedRoute from "./components/ProtectedRoute";
import AdminRoute from "./components/admin/AdminRoute";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminOverview from "./pages/admin/AdminOverview";
import AdminPosts from "./pages/admin/AdminPosts";
import AdminTags from "./pages/admin/AdminTags";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/create-password" element={<CreatePasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/feed" element={<ProtectedRoute><FeedPage /></ProtectedRoute>} />
        <Route path="/saved" element={<ProtectedRoute><SavedPostsPage /></ProtectedRoute>} />
        <Route path="/post/:id" element={<ProtectedRoute><PostPage /></ProtectedRoute>} />
        <Route path="/create-post" element={<ProtectedRoute><CreatePostPage /></ProtectedRoute>} />
        <Route path="/profile/:username" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="posts" element={<AdminPosts />} />
          <Route path="tags" element={<AdminTags />} />
        </Route>
        <Route path="/component-test" element={<ComponentTest />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
