import { lazy, Suspense } from "react";
import { Home } from "./pages/Home";
import { workshopExperiences } from "./experiences";
import { RouterProvider, useRouter } from "./router";
import { getSite, applySiteChrome } from "./site";

// Runs once, synchronously, before React renders anything below — see the
// comment on applySiteChrome for why this can't be a useEffect here.
applySiteChrome();

const Meridian = lazy(() =>
  import("./pages/Meridian").then((module) => ({ default: module.Meridian })),
);
const Library = lazy(() =>
  import("./pages/Library").then((module) => ({ default: module.Library })),
);
const EbookDelivery = lazy(() =>
  import("./pages/EbookDelivery").then((module) => ({ default: module.EbookDelivery })),
);
const PossibilitySessions = lazy(() =>
  import("./pages/PossibilitySessions").then((module) => ({ default: module.PossibilitySessions })),
);
const LilEgo = lazy(() =>
  import("./pages/LilEgo").then((module) => ({ default: module.LilEgo })),
);
const WorkshopExperience = lazy(() =>
  import("./pages/WorkshopExperience").then((module) => ({ default: module.WorkshopExperience })),
);

function LabRoutes() {
  const { path } = useRouter();
  if (path === "/library/delivery" || path === "/library/delivery/") return <EbookDelivery />;
  if (path === "/library" || path === "/library/") return <Library />;
  if (path === "/sessions" || path === "/sessions/") return <PossibilitySessions />;
  if (path === "/lil-ego" || path === "/lil-ego/") return <LilEgo />;
  const experience = workshopExperiences.find((item) => path === item.path || path === `${item.path}/`);
  if (experience) return <WorkshopExperience experience={experience} />;
  return <Home />;
}

function Routes() {
  const site = getSite();
  if (site === "meridian") return <Meridian />;
  return <LabRoutes />;
}

function App() {
  return (
    <RouterProvider>
      <Suspense fallback={<p role="status">Loading…</p>}>
        <Routes />
      </Suspense>
    </RouterProvider>
  );
}

export default App;
