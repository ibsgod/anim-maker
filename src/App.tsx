import DrawingCanvas from "./components/DrawingCanvas";
import Toolbar from "./components/Toolbar";
import Timeline from "./components/Timeline";
import PlaybackControls from "./components/PlaybackControls";
import AIPanel from "./components/AIPanel";
import ExportBar from "./components/ExportBar";
import {
  startNewProject,
  useProjectPersistence,
} from "./lib/useProjectPersistence";

export default function App() {
  const ready = useProjectPersistence();

  async function handleNew() {
    if (
      window.confirm(
        "Start a new animation? This clears the current saved project.",
      )
    ) {
      await startNewProject();
    }
  }

  if (!ready) {
    return <div className="app loading-screen">Loading project…</div>;
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>AI Animation Studio</h1>
        <div className="header-actions">
          <button className="btn" onClick={handleNew} title="New animation">
            New
          </button>
          <ExportBar />
        </div>
      </header>

      <div className="app-body">
        <aside className="left-rail">
          <Toolbar />
        </aside>

        <main className="stage-area">
          <DrawingCanvas />
          <PlaybackControls />
        </main>

        <aside className="right-rail">
          <AIPanel />
        </aside>
      </div>

      <footer className="app-footer">
        <Timeline />
      </footer>
    </div>
  );
}
