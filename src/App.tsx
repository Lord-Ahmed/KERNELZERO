import { useGameLoop } from './hooks/useGameLoop';
import { AppShell } from './components/AppShell';

export function App() {
  useGameLoop();
  return <AppShell />;
}

export default App;
