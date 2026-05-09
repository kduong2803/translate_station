import { createBrowserRouter } from "react-router";
import { LandingPage } from "./pages/LandingPage";
import { UploadPage } from "./pages/UploadPage";
import { PreviewPage } from "./pages/PreviewPage";
import { PaymentPage } from "./pages/PaymentPage";
import { StatusPage } from "./pages/StatusPage";
import { AdminPage } from "./pages/AdminPage";
import { RootLayout } from "./components/RootLayout";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: RootLayout,
    children: [
      { index: true, Component: LandingPage },
      { path: "upload", Component: UploadPage },
      { path: "preview/:draftId", Component: PreviewPage },
      { path: "payment/:jobId", Component: PaymentPage },
      { path: "status/:jobId", Component: StatusPage },
      { path: "admin", Component: AdminPage },
    ],
  },
]);
